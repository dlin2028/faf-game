import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { movementAction } from '../generators/model/contact-actions.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before = simulationFrames('sim-91')
const next = simulationFrames('sim-92')
const inputs = table('T349/inputs')
const walks = new Map(table('T349/loads').filter(r=>r.path.endsWith('.sca'))
  .map(r=>[r.id,clip(next.bytes(r.path))]))
const observed = name=>table('T349/'+name).filter(r=>r.arm==='reference')
const f = Math.fround

function digest(c,name) {
  const track = c.tracks.indexOf(name)
  assert(track>=0,name)
  const data = Buffer.alloc(28*c.frames)
  for (let i=0;i<c.frames;i++)
    c.key(track,i).forEach((v,k)=>data.writeFloatLE(v,i*28+k*4))
  return hash('sha256',data)
}

function record(path,c) {
  return {path,frames:c.frames,duration:c.seconds,motion:c.tracks.map((name,i)=>({
    name,sample:t=>c.key(i,Math.round(t*(c.frames-1)))
  }))}
}

test('T349 changes 40 walk bindings and appends two feet after the existing tracks',()=>{
  assert.equal(inputs.length,42)
  assert.equal(walks.size,4)
  for (const [path,rows] of Map.groupBy(inputs,r=>r.clip)) {
    const id = path.split('/')[2]
    const old = clip(before.bytes(path)), current = walks.get(id)
    assert.deepEqual(next.rig(id),before.rig(id))
    assert.equal(current.frames,old.frames)
    assert.equal(current.seconds,old.seconds)
    const labels = id==='xsl0401' ? [...old.tracks,'Right_Foot','Left_Foot'] : old.tracks
    assert.deepEqual(current.tracks,labels)
    const source = record(path,old)
    const updated = movementAction(source,'sim-92')
    assert(writeSCA(updated.frames,updated.duration,updated.motion).equals(next.bytes(path)))
    for (const {slot,parent,selector,restXYZ_WXYZ,refSha256} of rows) {
      const point = next.rig(id)[slot]
      assert.equal(point.name,selector)
      assert.equal(point.parent,+parent)
      assert.deepEqual(point.rest,decode(restXYZ_WXYZ))
      assert.equal(digest(current,selector),refSha256)
      if (old.tracks.includes(selector)) assert.notEqual(digest(old,selector),refSha256)
    }
    for (const label of old.tracks)
      if (!rows.some(r=>r.selector===label)) assert.equal(digest(old,label),digest(current,label))
  }
  for (const point of next.rig('url0402').slice(38,44))
    assert(!walks.get('url0402').tracks.includes(point.name))
})

test('T349 detects a changed key, clock and binding and leaves sim-91 intact',()=>{
  const {clip:path,selector,refSha256} = inputs[0]
  const current = clip(next.bytes(path))
  const old = record(path,clip(before.bytes(path)))
  const retained = movementAction(old,'sim-91')
  assert(writeSCA(retained.frames,retained.duration,retained.motion).equals(before.bytes(path)))
  assert.throws(()=>movementAction({...old,duration:1},'sim-92'),/playback/)
  assert.throws(()=>movementAction({...old,motion:old.motion.filter(t=>t.name!==selector)},'sim-92'),/binding/)
  const changed = Buffer.from(next.bytes(path))
  const first = changed.readUInt32LE(28)+36+28*current.tracks.indexOf(selector)
  changed[first+15]^=128
  assert.notEqual(digest(clip(changed),selector),refSha256)
})

test('T349 XEL0209 keeps its other controls and composes both dry shore routes',()=>{
  const id = 'xel0209',rig = next.rig(id)
  const anchors = table('T349/anchors')
  assert.equal(anchors.length,4)
  for (const [slot,point] of rig.entries()) {
    const r = anchors.find(a=>+a.slot===slot)
    assert.equal(point.name,before.rig(id)[slot].name)
    if (!r) assert.deepEqual(point,before.rig(id)[slot])
    else {
      assert.equal(point.parent,+r.parent)
      assert.deepEqual(point.rest,decode(r.restXYZ_WXYZ))
    }
  }
  const readings = observed('shore')
  assert.equal(readings.length,35)
  for (const r of readings) {
    const body = decode(readings.find(p=>p.scriptSample===r.scriptSample && p.slot==='0').parentXYZ_WXYZ)
    const {local,world} = next.evaluate(id,+r.slot,body)
    assert.deepEqual(local,decode(r.scaledRestXYZ_WXYZ))
    assert.deepEqual(world,decode(r.calculatedWorldXYZ_WXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ))
  }
})

test('T349 uses signed phase travel and evaluates parent-local motion before live foot controls',()=>{
  const clocks = table('T349/phase')
  assert.equal(clocks.length,1830)
  for (const rows of Map.groupBy(clocks,r=>r.test+'/'+r.id).values()) {
    const c = walks.get(rows[0].id), period = c.frames-1
    let previous = 0
    for (const r of rows) {
      assert.equal(+r.state+1,+r.scriptSample)
      if (r.rate_seconds_phase==='-') continue
      const [,seconds,phase] = decode(r.rate_seconds_phase)
      assert.equal(phase,f(seconds*f(period/c.seconds)))
      const step = f(phase-previous)
      assert.equal(f(step-period*Math.round(step/period)),decode(r.signedPhaseStep)[0])
      previous = phase
    }
  }
  const first = clocks.find(r=>r.id==='url0402' && r.state==='15')
  assert(decode(first.rate_seconds_phase)[0]>0 && decode(first.signedPhaseStep)[0]<0)
  for (const [file,count] of [['stages',1120],['slope-stages',560]]) {
    const rows = observed(file)
    assert.equal(rows.length,count)
    const world = new Map()
    for (const r of rows) {
      const {id,slot,state} = r
      const {name,parent,rest} = next.rig(id)[slot]
      const label = [file,id,state,slot].join('/')
      assert.equal(parent,+r.parent,label)
      const c = walks.get(id), track = c.tracks.indexOf(name)
      const anchor = scaled(id,rest)
      assert.deepEqual(anchor,decode(r.scaledRestXYZ_WXYZ),label)
      let local = anchor
      if (r.phase!=='-' && track>=0) {
        const key = interpolate(c,track,decode(r.phase)[0])
        const delta = scaled(id,join(key,inv(rest)))
        assert.deepEqual(key,decode(r.keyXYZ_WXYZ),label)
        assert.deepEqual(delta,decode(r.deltaXYZ_WXYZ),label)
        local = join(delta,anchor)
      } else assert.equal(r.keyXYZ_WXYZ,'-',label)
      assert.deepEqual(local,decode(r.calculatedAfterMotionXYZ_WXYZ),label)
      // The final pose is composed from screened post-control locals.
      const base = parent===-1 ? decode(r.parentXYZ_WXYZ) : world.get(parent)
      assert.deepEqual(base,decode(r.parentXYZ_WXYZ),label)
      const point = join(decode(r.observedAfterControlsXYZ_WXYZ),base)
      world.set(+slot,point)
      assert.deepEqual(point,decode(r.composedWorldXYZ_WXYZ),label)
      assert.deepEqual(rotate([0,0,1],point.slice(3)),decode(r.forwardXYZ),label)
    }
  }
})

test('T349 active contacts use the preceding body frame at the tick of the callback',()=>{
  const contacts = observed('contacts')
  assert.equal(contacts.filter(r=>r.test==='watch-flat').length,227)
  assert.equal(contacts.filter(r=>r.test==='watch-slope').length,222)
  assert.equal(contacts[0].selector,'Left_Exhaust')
  assert.equal(contacts[0].tick,'15')
  for (const r of contacts) {
    assert.equal(next.rig(r.id)[r.slot].name,r.selector)
    const [x,y,z,w,qx,qy,qz] = decode(r.priorBodyXYZ_WXYZ)
    const relative = decode(r.nextObservedWorldXYZ).map((v,i)=>f(v-[x,y,z][i]))
    const contact = rotate(relative,[w,-qx,-qy,-qz])
    assert.deepEqual(contact,decode(r.observedLocalXYZ))
    assert(contact[1]<f(.1))
  }
})
