import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { changesFor } from '../spec/forms/editions.mjs'
import { chain, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const f = Math.fround
const data = name => table('T491/'+name)
const scene = simulationFrames('sim-106')
const pins = [
  ...data('files'),
  {path:'/units/uea0001/uea0001_lod0.scm',bytes:87704,
    sha256:'7ddf8834f3989a650425f0568ac0f798fef225e47bf4d7520a5726175ab76565'},
  {path:'/units/ual0001/ual0001_lod0.scm',bytes:395088,
    sha256:'370ba201135772ebcec818607573c7123cce2d379d4ab6c8ccf82ff915b37b99'}
]
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

function records(edition) {
  const result = new Map()
  for (const line of changesFor(edition).trimEnd().split('\n')) {
    const record = JSON.parse(line)
    result.set(record.path,hash(line))
  }
  return result
}

test('sim-106 changes exactly the twelve files tested by T489, T491 and T494',()=>{
  const old = records('sim-105'), current = records('sim-106')
  const paths = new Set([...old.keys(),...current.keys()])
  assert.equal(pins.length,12)
  assert.deepEqual([...paths].filter(p=>old.get(p)!==current.get(p)).sort(),pins.map(r=>r.path).sort())
  for (const {path,bytes,sha256} of pins) {
    const generated = scene.bytes(path)
    assert.equal(generated.length,+bytes,path)
    assert.equal(hash(generated),sha256,path)
  }
})

test('T490 helper has a positive-zero child and T495 back socket follows the torso',()=>{
  const [root,child] = scene.rig('uea0001')
  assert.notEqual(root.rest[4],0)
  assert.deepEqual(child,{i:1,name:'Lug1',parent:0,rest:[0,0,0,1,0,0,0]})
  const body = [100,16,96,1,0,0,0]
  const slot = i => scene.evaluate('uea0001',i,body).world
  assert.deepEqual(slot(0),slot(1))
  const rig = scene.rig('ual0001')
  assert.deepEqual(chain(rig,7),[0,1,7])
  assert.equal(rig[7].name,'Back_Upgrade')
  assert(!rig.some(r=>r.parent===7))
  const {world,observed} = scene.evaluate('ual0001',7,body)
  assert.deepEqual(world,decode('42c80000 418c1891 42bf730a 3f7fffff 33800000 00000000 00000000'))
  assert.deepEqual(observed.slice(3),decode('00000000 b3ffffff 3f800000'))
})

const measured = data('probe-stages')
test('T492 checks the scaled rest pose before either production controller runs',()=>{
  const covered = data('probe-coverage')
  assert.equal(covered.length,87)
  assert.equal(measured.length,243)
  for (const [id,rows] of Object.entries(Object.groupBy(covered,r=>r.id))) {
    const rig = scene.rig(id)
    assert.deepEqual(rows.map(r=>+r.slot),rig.map((_,i)=>i))
    for (const r of rows) {
      const {parent,rest} = rig[r.slot]
      assert.equal(parent,+r.parent)
      assert.deepEqual(scaled(id,rest),decode(r.computedRest),id+' '+r.slot)
    }
  }
})

function verify(row,local,world) {
  const label = [row.id,row.tick,row.slot].join(' ')
  assert.deepEqual(local,decode(row.local),label+' local')
  assert.deepEqual(world,decode(row.computedWorld),label+' composed')
  assert.deepEqual(world.slice(0,3),decode(row.observedXYZ),label+' XYZ')
  assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(row.observedForward),label+' forward')
}

test('T492 hydro openings clamp and looping plants wrap after the fractional frame',()=>{
  for (const [id,name,rate,frames,seconds] of [
    ['uab1102','aopen',1,25,2.4],['xsb1102','aloop',.5,91,3]
  ]) {
    const clip = scene.action(id,name), rig = scene.rig(id)
    assert.deepEqual([clip.frames,clip.seconds],[frames,f(seconds)])
    const byTick = Object.groupBy(measured.filter(r=>r.id===id),r=>r.tick)
    let time = 0
    const wraps = []
    for (let tick=5;tick<=198;tick++) {
      if (tick>5) time = f(time+f(rate*.1))
      if (time>clip.seconds && name==='aloop') {
        time = f(time-clip.seconds)
        wraps.push(tick)
      }
      time = Math.min(time,clip.seconds)
      const phase = f(time*f((frames-1)/clip.seconds))
      for (const row of byTick[tick]??[]) {
        assert.equal(time,decode(row.time)[0])
        const {rest,name:binding} = rig[row.slot]
        const layers = []
        if (tick>5) {
          assert.equal(phase,decode(row.phase)[0])
          const track = clip.tracks.indexOf(binding)
          assert(track>=0)
          const change = join(interpolate(clip,track,phase),inv(rest))
          assert.deepEqual(scaled(id,change),decode(row.contribution))
          layers.push([clip,phase])
        } else {
          assert.equal(row.phase,'-')
          assert.equal(row.contribution,'-')
        }
        const {local,world} = scene.evaluate(id,+row.slot,decode(row.body),layers)
        verify(row,local,world)
      }
    }
    assert.deepEqual(wraps,name==='aloop'?[66,126,186]:[])
  }
})

test('T492 storage uses the previous final ratio, including an immediate debit before a queued grant',()=>{
  const balances = new Map()
  for (const {tick,kind,ratio} of data('balances')) balances.set(kind+tick,decode(ratio)[0])
  const limits = {
    uab1105:[0,.3], uab1106:[0,.41], xsb1105:[-.7,0], xsb1106:[-.75,0],
    ueb1105:[-.6,0], ueb1106:[-.3,0], urb1105:[0,.8], urb1106:[0,.61]
  }
  const rows = measured.filter(r=>r.time==='-')
  assert.equal(rows.length,153)
  for (const [id,bounds] of Object.entries(limits)) {
    const [empty,full] = bounds.map(f), kind = id.endsWith('5')?'ENERGY':'MASS'
    const byTick = Object.groupBy(rows.filter(r=>r.id===id),r=>r.tick)
    const rig = scene.rig(id)
    let offset = empty
    for (let tick=5;tick<=198;tick++) {
      const ratio = balances.get(kind+(tick-1))
      if (tick>5) {
        const target = f(f(empty*f(1-ratio))+f(full*ratio))
        offset = f(f(f(.9)*offset)+f(f(.1)*target))
      }
      for (const row of byTick[tick]??[]) {
        if (tick===5) assert.equal(row.consumedRatio,'-')
        else assert.equal(ratio,decode(row.consumedRatio)[0])
        const slot = rig[row.slot], local = scaled(id,slot.rest)
        const shift = rotate(id==='urb1105'?[0,offset,0]:[0,0,offset],local.slice(3))
        assert.deepEqual(shift,decode(row.contribution),id+' tick '+tick)
        for (let i=0;i<3;i++) local[i] = f(local[i]+shift[i])
        const parent = scene.evaluate(id,slot.parent,decode(row.body)).world
        verify(row,local,join(local,parent))
      }
    }
  }
})
