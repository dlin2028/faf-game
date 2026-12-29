import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { contactMotion } from '../generators/model/contact-actions.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { productionInputs } from '../generators/model/production-controls.mjs'
import { clip, interpolate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before = simulationFrames('sim-93')
const current = simulationFrames('sim-94')
const load = (name,root)=>root ? table(name) : inventory(name)
const plans = productionInputs(load)
const actions = new Map(inventory('actions').map(a=>[a.group,a]))
const signed = (action,name)=>{
  const track = action.tracks.indexOf(name)
  assert(track>=0,name)
  const bytes = Buffer.alloc(action.frames*28)
  for(let i=0;i<action.frames;i++)
    action.key(track,i).forEach((v,k)=>bytes.writeFloatLE(v,28*i+k*4))
  return hash('sha256',bytes)
}

test('T388 changes only the 80 measured files and adds two missing clocks',()=>{
  const delta = table('T388/generated')
  const {anchors,bindings,additions} = plans
  const controlled = new Set([...anchors.map(r=>'/units/'+r.id+'/'+r.id+'_lod0.scm'),...bindings.map(r=>r.clip)])
  assert.equal(delta.length,80)
  assert.deepEqual(new Set(delta.map(r=>r.file)),controlled)
  assert.equal(additions.size,2)
  for(const {file,bytes,sha256} of delta) {
    const body = current.bytes(file)
    assert.equal(body.length,+bytes)
    assert.equal(hash('sha256',body),sha256,file)
    const prior = before.bytes(file)
    if (additions.has(file)) assert.equal(prior,null)
    else assert(!body.equals(prior),file)
  }
  const missing = table('T385/missing')
  const reads = table('T388/reads')
  assert.deepEqual(new Set(missing.map(r=>r.clip)),additions)
  assert.equal(reads.length,110)
  for(const {group,id,clip:path,referenceReads} of missing) {
    const found = reads.filter(r=>r.group===group)
    assert.deepEqual(found.map(r=>r.job),referenceReads.split(','))
    assert(found.every(r=>r.reads==='2'&&r.priorReads==='0'&&r.clip===path))
    const timing = table('T388/animation-timing').find(r=>r.vpath===path)
    const n = +timing.frame_count, seconds = +timing.duration_seconds
    assert.equal(actions.get(group).id,id)
    assert.equal(n,+actions.get(group).frames)
    assert.equal(seconds,decode(actions.get(group).secondsBits)[0])
    const motion = contactMotion(path,n,seconds,'sim-94')
    assert(writeSCA(n,seconds,motion).equals(current.bytes(path)))
    assert.throws(()=>contactMotion(path,n-1,seconds,'sim-94'),/clock/)
    assert.throws(()=>contactMotion(path,n,seconds/2,'sim-94'),/clock/)
  }
  assert.deepEqual(current.rig('urb3202'),before.rig('urb3202'))
})

test('T388 preserves unedited slots and applies the measured parents before motion',()=>{
  const models = Map.groupBy(plans.anchors,r=>r.id)
  assert.equal(models.size,38)
  assert.equal(plans.anchors.length,316)
  for(const [id,rows] of models) {
    const selected = new Set(rows.map(r=>+r.slot))
    assert.equal(selected.size,rows.length)
    const actual = current.rig(id), old = before.rig(id)
    assert.equal(actual.length,old.length)
    for(const [i,point] of actual.entries()) {
      if(!selected.has(i)) assert.deepEqual(point,old[i],id+' '+i)
      else {
        const source = controls[id][i]
        assert.equal(point.parent,+source.parent,id+' '+i)
        assert.deepEqual(point.rest,decode(source.XYZ_WXYZ),id+' '+i)
      }
    }
  }
})

test('T388 signed action channels resolve at the measured numeric slots',()=>{
  const mixed = table('T388/mixed')
  assert.equal(mixed.length,141)
  assert.equal(mixed.filter(r=>r.comparison==='exact').length,132)
  const byClip = Map.groupBy(plans.bindings,r=>r.clip)
  assert.equal(byClip.size,42)
  assert.equal(plans.bindings.length,377)
  let paired = 0, undisclosed = 0
  for(const [path,bindings] of byClip) {
    const group = plans.sources.get(path)
    const points = current.rig(actions.get(group).id)
    const body = current.bytes(path), digest = hash('sha256',body)
    const old = plans.additions.has(path) ? null : clip(before.bytes(path))
    const action = clip(body)
    const edits = new Set(), ordered = new Set(old?.tracks)
    const observed = mixed.filter(r=>r.group===group)
    for(const {slot,name,sha256} of bindings) {
      const resolved = points[+slot].name
      if(observed.length) {
        assert(observed.some(r=>r.slot===slot && r.pin===digest && r.comparison==='exact'),path+' '+slot)
        paired++
      }
      if(resolved==='-') {
        assert(observed.length)
        undisclosed++
      } else assert.equal(resolved,name,path+' '+slot)
      assert.equal(signed(action,name),sha256,path+' '+name)
      assert(!edits.has(name))
      edits.add(name)
      ordered.add(name)
    }
    assert.deepEqual(action.tracks,[...ordered],path)
    for(const name of old?.tracks??[])
      if(!edits.has(name)) assert.equal(signed(action,name),signed(old,name),path+' '+name)
  }
  assert.equal(paired,76)
  assert.equal(undisclosed,59)
})

test('T386 reproduces both providers at held activation endpoints, including signed zero',()=>{
  const observations = table('T386/orbs')
  assert.equal(observations.length,16)
  for(const r of observations) {
    const provider = r.provider==='reference' ? current : before
    const point = provider.rig(r.id)[+r.slot]
    const c = clip(provider.bytes(actions.get(r.group).clip))
    const track = c.tracks.indexOf(point.name)
    const rest = scaled(r.id,point.rest)
    // T388 keeps existing bindings in place and appends the newly
    // observed root. The source track index is local to each provider.
    const source = table('T386/controls').find(v=>v.group===r.group && v.slot===r.slot)
    assert.equal(point.name,source.selector)
    if(provider===before) assert.equal(track,+r.track)
    else {
      assert.equal(r.track,source.refTrack)
      assert.equal(track,+r.slot===0 ? 1 : 0)
    }
    assert.deepEqual(rest,decode(r.scaledRestXYZ_WXYZ))
    if(track>=0) assert.deepEqual(interpolate(c,track,+r.phase),decode(r.sampledKeyXYZ_WXYZ))
    else assert.equal(r.sampledKeyXYZ_WXYZ,'-')
    const {local} = provider.evaluate(r.id,+r.slot,[0,0,0,1,0,0,0],[[c,+r.phase]])
    assert.deepEqual(local,decode(r.localXYZ_WXYZ),r.id+' '+r.provider+' '+r.slot)
  }
})

test('T385 keeps displayed rate, paused work and the observed fractional clock separate',()=>{
  const clocks = table('T385/clocks')
  assert.equal(clocks.length,1912)
  assert.equal(clocks.filter(r=>r.paused==='true').length,375)
  for(const r of clocks) {
    const action = actions.get(r.group)
    assert.equal(r.durationBits,action.secondsBits)
    assert.equal(decode(r.sampleTime30Bits)[0],Math.fround(decode(r.timeBits)[0]*30))
  }
  const sample = tick=>clocks.find(r=>r.job==='industry-flat-1-p'&&r.group==='50'&&+r.tick===tick)
  const held = sample(35), resumed = sample(46)
  assert.equal(held.paused,'true')
  assert.equal(resumed.paused,'false')
  assert.equal(held.workBits,held.fractionBits)
  assert.equal(held.fractionBits,resumed.fractionBits)
  assert.equal(resumed.rateBits,'00000000')
  assert(decode(resumed.workBits)[0]>decode(held.workBits)[0])
})

test('T388 rejects altered ownership, parent, source and missing samples',()=>{
  const alter = (key,edit)=>()=>productionInputs((name,root)=>{
    const rows = load(name,root)
    return name===key ? edit(rows) : rows
  })
  const first = delta=>([r,...rows])=>[{...r,...delta},...rows]
  assert.throws(alter('T388/inputs',first({parent:'991'})),/contact/)
  assert.throws(alter('T388/inputs',first({group:'65'})),/binding/)
  assert.throws(alter('T388/reads',first({reads:'0'})),/read/)
  assert.throws(alter('T388/reads',rows=>rows.filter(r=>r.group!=='232')),/binding/)
  assert.throws(alter('T388/values',rows=>rows.slice(1)),/Incomplete/)
  assert.throws(alter('T388/models',first({file:'T385/../controls'})),/source/)
})
