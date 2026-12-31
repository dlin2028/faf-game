import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { chain, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const files=table('T523/files').filter(r=>r.layer==='b-all')
const actions={427:'adeath01',428:'adeath02',429:'adeath03'}
const id='xsl0304'
const prior=simulationFrames('sim-111')
const current=simulationFrames('sim-112')
const sha=bytes=>hash('sha256',bytes)

function track(action,name) {
  const k=action.tracks.indexOf(name)
  if(k<0)return '-'
  const bytes=Buffer.alloc(28*action.frames)
  for(let j=0;j<action.frames;j++)
    action.key(k,j).forEach((x,i)=>bytes.writeFloatLE(x,28*j+4*i))
  return sha(bytes)
}

test('T524 changes only three observed XSL0304 deaths and keeps the held fold',()=>{
  const old=edition('sim-111'),now=edition('sim-112')
  assert.equal(now.meshes===old.meshes,true)
  const others=clips=>clips.trimEnd().split('\n').filter(l=>!files.some(r=>r.path===JSON.parse(l).path))
  assert.deepEqual(others(now.clips),others(old.clips))
  const changes=files.map(({path,bytes,sha256})=>({path:'content'+path,bytes,sha256}))
  assert.deepEqual(table('../../reproduction/sim-112-changes'),changes)
  const inputs=table('T523/inputs')
  const bindings=Map.groupBy(table('T523/bindings'),r=>r.group)
  assert.equal(inputs.length,23)
  for(const r of files){
    assert.equal(r.path.split('/')[2],id)
    const name=actions[r.group],before=prior.action(id,name),after=current.action(id,name)
    assert.equal(sha(current.bytes(r.path)),r.sha256)
    assert.deepEqual([after.seconds,after.frames],[before.seconds,before.frames])
    const rows=bindings.get(r.group)
    const added=rows.filter(b=>b.priorIndex==='-1').sort((a,b)=>a.slot-b.slot)
    assert.deepEqual(after.tracks,[...before.tracks,...added.map(b=>b.selector)])
    for(const b of rows){
      const control=current.rig(id)[+b.slot]
      assert.deepEqual([control.name,control.parent],[b.selector,+b.parent])
      assert.equal(before.tracks.indexOf(b.selector),+b.priorIndex)
      assert.equal(track(before,b.selector),b.priorSHA256)
      assert.equal(track(after,b.selector),b.requiredSHA256)
    }
    for(const name of before.tracks){
      const change=inputs.find(v=>v.clip===r.path&&v.selector===name)
      if(!change)assert.equal(track(after,name),track(before,name))
    }
  }
})

const pitch = decode('00000000 00000000 00000000 3f7ffe1e bbf84c64 00000000 00000000')
const f = Math.fround

function phase(row, which, action) {
  const words = row[which+'Phase']
  if (words === '-') return
  const [seconds,,duration] = decode(row[which+'TimeRateDuration'])
  assert.equal(duration, action.seconds)
  const result = f(seconds * f((action.frames - 1) / duration))
  assert.deepEqual([result], decode(words))
  return result
}

function composition(provider, row) {
  const tick = +row.tick, slot = +row.slot
  const lift = tick >= 33 && tick <= 40
  if (row.inputBodyTick !== undefined) assert.equal(+row.inputBodyTick, lift ? tick-1 : tick)
  let world = decode(lift ? row.previousBodyXYZ_WXYZ : row.bodyXYZ_WXYZ)
  const layers = [['Fold','afold'],['Death',actions[row.deathGroup]]].map(([stage,name]) => {
    const action = provider.action(id, name)
    const kind = stage.toLowerCase()
    return { stage, kind, action, at:phase(row,kind,action) }
  })
  const rig = provider.rig(id)
  for (const index of chain(rig,slot)) {
    const {name,parent,rest} = rig[index]
    let local = scaled(id,rest)
    const check = index === slot && provider === current
    if (check) {
      assert.equal(parent, +row.parent)
      assert.deepEqual(world, decode(row.inputParentWorld))
      assert.deepEqual(local, decode(row.scaledRest))
    }
    for (const {stage,kind,action,at} of layers) {
      const track = action.tracks.indexOf(name)
      if (at !== undefined && track !== -1) {
        const key = interpolate(action,track,at)
        const delta = scaled(id,join(key,inv(rest)))
        if (check) {
          assert.deepEqual(key,decode(row[kind+'Key']))
          assert.deepEqual(delta,decode(row['scaled'+stage+'Delta']))
        }
        local = join(delta,local)
      } else if (check) {
        assert.equal(row[kind+'Key'],'-')
        assert.equal(row['scaled'+stage+'Delta'],'-')
      }
      if (check) assert.deepEqual(local,decode(row['after'+stage]))
    }
    if (index === 9 && tick >= 6) {
      if (check) assert.deepEqual(pitch,decode(row.pitchDelta))
      local = join(pitch,local)
    } else if (check) assert.equal(row.pitchDelta,'-')
    if (check) assert.deepEqual(local,decode(row.afterPitch))
    world = join(local,world)
  }
  if (provider === current) assert.deepEqual(world,decode(row.calculatedWorldXYZ_WXYZ))
  return [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
}

test('T524 uses the previous body only during lift and removes the fold before sinking',()=>{
  const reference = file => table('T523/'+file).filter(row=>row.side==='reference')
  const early = reference('early-stages')
  const timers = reference('consumer-stages')
  assert.deepEqual([early.length,timers.length],[432,56])
  const changes = new Map()
  for (const row of [...early,...timers]) {
    const measured = decode(row.measuredXYZ+' '+row.measuredForward)
    assert.deepEqual(composition(current,row),measured)
    const before = composition(prior,row)
    if (!before.every((x,k)=>Object.is(x,measured[k]))) {
      changes.set(row.tick, (changes.get(row.tick) ?? 0) + 1)
    }
    if (+row.tick >= 256) assert.equal(row.foldPhase,'-')
  }
  assert.equal(Math.min(...changes.keys()),265)
})

test('T524 authenticates the four signed crossings on the inherited rear leg path',()=>{
  const {path}=files.find(r=>r.group==='428')
  const action=current.action(id,actions[428])
  const bytes=current.bytes(path)
  const entry={vpath:path,version:bytes.readUInt32LE(4),frame_count:action.frames,duration_seconds:action.seconds}
  checkSca(entry,bytes,'sim-112')
  assert.throws(()=>checkSca(entry,bytes,'sim-111'),/rotation sign at byte/)
  const start=bytes.readUInt32LE(28),stride=8+28*action.tracks.length
  const index=action.tracks.indexOf('Back_Right_Leg_B02')
  assert.equal(index,6)
  const crossings=[]
  for(let j=1;j<action.frames;j++){
    const a=action.key(index,j-1),b=action.key(index,j)
    const dot=a.slice(3).reduce((sum,x,k)=>sum+x*b[k+3],0)
    if(dot<0)crossings.push(j)
  }
  assert.deepEqual(crossings,[15,24,26,32])
  for(const frame of [0,...crossings,action.frames-1]){
    const changed=Buffer.from(bytes)
    changed[start+36+28*index+frame*stride]^=1
    assert.throws(()=>checkSca(entry,changed,'sim-112'),/signed rotation channel mismatch/)
  }
})
