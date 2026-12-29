import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, compose, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const old=simulationFrames('sim-90')
const {bytes,rig,action}=simulationFrames('sim-91')
const held=inventory('held-motion')
const f=Math.fround

function channel(c,label) {
  const i=c.tracks.indexOf(label)
  assert(i>=0,label)
  const data=Buffer.alloc(c.frames*28)
  for (let j=0;j<c.frames;j++) c.key(i,j).forEach((x,k)=>data.writeFloatLE(x,j*28+k*4))
  return hash('sha256',data)
}

test('sim-91 holds the selected controls on the measured slots without changing a sibling clock',()=>{
  const paths=Map.groupBy(held,r=>r.clip)
  const rows=inventory('channels')
  const actions=new Map(inventory('actions').map(a=>[a.clip,a]))
  const older=Map.groupBy(inventory('movement-motion'),r=>r.clip)
  const access=['movement','held','injury','fire'].flatMap(t=>inventory(t+'-access'))
  assert.equal(held.length,300)
  assert.equal(paths.size,68)
  assert.equal(new Set(held.map(r=>r.sha256)).size,291)
  assert.equal(inventory('held-values').length,289)
  assert.equal(new Set(held.map(r=>r.clip+'@'+r.slot)).size,300)
  for (const [path,added] of paths) {
    const prev=clip(old.bytes(path)),next=clip(bytes(path))
    const group=actions.get(path).group
    const id=path.split('/')[2]
    assert(actions.get(path).read_in!=='-' || access.some(r=>r.clip===path && +r.reads>0 && group===r.group),path)
    assert.equal(next.frames,prev.frames)
    assert.equal(next.seconds,prev.seconds)
    const existing=group==='406'?older.get(path):[]
    const labels=new Set(existing.map(r=>r.name))
    const combined=[...existing,...added].sort((a,b)=>+a.slot-+b.slot)
    const ordered=prev.tracks.filter(name=>!labels.has(name) && !(group==='80' && name==='Lug9'))
    for(const r of combined) if(!ordered.includes(r.name)) ordered.push(r.name)
    assert.deepEqual(next.tracks,ordered,path)
    for (const {slot,name,sha256} of added) {
      const control=rows.find(r=>r.group===group && r.slot===slot)
      assert.equal(control.refSha256,sha256,path+' '+slot)
      if(id!=='uab1301')assert.equal(rig(id)[slot].name,name,path+' '+slot)
      assert.equal(channel(next,name),sha256)
    }
    for(const label of prev.tracks) {
      if(group==='80' && label==='Lug9')continue
      if(added.some(r=>r.name===label))continue
      assert.equal(channel(next,label),channel(prev,label),path+' '+label)
    }
  }
})

test('sim-91 does not bind the absent UAL0106 fold control and preserves the two retained death actions',()=>{
  assert(old.action('ual0106','afold01').tracks.includes('Lug9'))
  assert(!action('ual0106','afold01').tracks.includes('Lug9'))
  const retained=inventory('injury-retained')
  assert.equal(retained.length,2)
  for(const r of retained) {
    assert.equal(model(old.bytes(r.model))[r.slot].name,r.before)
    assert.equal(model(bytes(r.model))[r.slot].name,r.name)
    assert.equal(old.bytes(r.clip),null)
    assert.equal(bytes(r.clip),null)
    assert.equal(inventory('channels').find(c=>c.group===r.group && c.slot===r.slot).refSha256,r.channelSha256)
  }
})

test('T334 held anchors keep all off-path siblings at their preceding parent and rest',()=>{
  const anchors=inventory('held-anchors')
  assert.equal(anchors.length,109)
  for (const [id,changes] of Map.groupBy(anchors,r=>r.id)) {
    const expected=old.rig(id),current=rig(id)
    assert.equal(current.length,expected.length)
    for (const [slot,point] of current.entries()) {
      const change=changes.find(r=>+r.slot===slot)
      const source=change?controls[change.key][slot]:null
      assert.equal(point.name,change?.name==='Light'?'Light':expected[slot].name,id+' '+slot)
      assert.equal(point.parent,source?+source.parent:expected[slot].parent,id+' '+slot)
      assert.deepEqual(point.rest,source?decode(source.XYZ_WXYZ):expected[slot].rest,id+' '+slot)
    }
  }
})

test('sim-91 rejects a changed signed control even when the model and clock agree',()=>{
  const witnessed=new Set()
  for(const [vpath,rows] of Map.groupBy(held,r=>r.clip)) {
    const b=bytes(vpath),c=clip(b)
    const item={vpath,version:5,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(item,b,'sim-91')
    for(const {name} of rows) {
      const track=c.tracks.indexOf(name)
      for(let i=1;i<c.frames;i++) {
        const prior=c.key(track,i-1).slice(3),q=c.key(track,i).slice(3)
        if(q.reduce((sum,x,n)=>sum+x*prior[n],0)>=0) continue
        const bad=Buffer.from(b)
        bad[b.readUInt32LE(28)+36+28*track+(8+28*c.tracks.length)*i]^=1
        assert.throws(()=>checkSca(item,bad,'sim-91'),/signed rotation channel mismatch/)
        witnessed.add(vpath+'#'+name)
        break
      }
    }
  }
  assert(witnessed.size>0)
})

function sampled(id,c,slot,phase) {
  const {name,rest}=rig(id)[slot]
  const anchor=scaled(id,rest)
  if(phase===null) return {anchor,local:anchor}
  const track=c.tracks.indexOf(name)
  assert(track>=0,id+' '+name)
  const key=interpolate(c,track,phase)
  const delta=join(key,inv(rest))
  const local=join(scaled(id,delta),anchor)
  return {track,anchor,key,delta,local}
}

function normalize(world) {
  const q=world.slice(3)
  const squared=q.reduce((n,v)=>f(n+f(v*v)),0)
  const inverse=f(1/f(Math.sqrt(squared)))
  return [...world.slice(0,3),...q.map(v=>f(v*inverse))]
}

test('T341 reproduces both attached weapons on the first sinking advance and the preceding rest',()=>{
  const id='urs0302',sink=action(id,'asink03')
  const poses=table('T341/attachments').filter(r=>r.variant==='reference')
  const rows=table('T341/stages').filter(r=>r.variant==='reference')
  assert.equal(rows.length,12)
  assert.equal(poses.length,4)
  for(const r of poses){
    const chain=rows.filter(t=>t.beat===r.beat && t.attachment===r.attachment)
    assert.deepEqual(chain.map(t=>+t.slot),r.slot==='29'?[0,5,29]:[0,2,28])
    let world=decode(chain[0].body)
    for(const t of chain) {
      const phase=r.beat==='25118'?null:decode(t.rate_seconds_phase)[2]
      const {anchor,local}=sampled(id,sink,+t.slot,phase)
      assert.deepEqual(anchor,decode(t.scaledRest))
      assert.deepEqual(local,decode(t.sampled))
      const driven=t.extra==='-'?local:join(decode(t.extra),local)
      assert.deepEqual(driven,decode(t.savedLocal))
      world=join(driven,world)
      assert.deepEqual(world,decode(t.composedWorld))
    }
    const normalized=normalize(world)
    assert.deepEqual(normalized,decode(r.saved))
    assert.deepEqual(rotate([0,0,1],normalized.slice(3)),decode(r.forward))
  }
})

test('T341 locates the first floor crossing without quantizing the action clock',()=>{
  const id='urs0302',sink=action(id,'asink03')
  const rows=table('T341/floor').filter(r=>r.variant==='reference')
  const [rate,,fps]=decode(rows[1].rate_seconds_fps_phase)
  const body=decode(rows[1].body)
  const floor=decode(rows[1].testY_floor)[1]
  assert.equal(fps,f((sink.frames-1)/sink.seconds))
  let seconds=0,crossing=null
  for(let step=0;step<=145;step++){
    if(step)seconds=f(seconds+f(f(.1)*rate))
    const phase=step?f(seconds*fps):null
    const {local}=sampled(id,sink,0,phase)
    const world=join(local,body)
    const testY=f(world[1]-f(.2))
    if(testY<floor && crossing===null)crossing=25118+step
    const trace=rows.find(t=>+t.advance===step)
    if(!trace) continue
    assert.deepEqual(local,decode(trace.local))
    if(step<=1)assert.deepEqual(local,decode(trace.savedLocal))
    else assert.equal(trace.savedLocal,'-')
    assert.deepEqual(world,decode(trace.world))
    assert.deepEqual([testY,floor],decode(trace.testY_floor))
  }
  assert.equal(crossing,25263)
})

test('T345 UEL0401 applies held controls before aim through the first right riot-gun launch',()=>{
  const id='uel0401',start=action(id,'aactivate')
  assert.equal(start.frames,432)
  const stages=table('T345/stages').filter(t=>t.arm==='reference')
  const poses=table('T345/poses').filter(t=>t.arm==='reference')
  const controls=table('T345/aim').filter(t=>t.arm==='reference')
  assert.equal(stages.length,12)
  for(const t of stages) {
    const {key,delta,local}=sampled(id,start,+t.slot,0)
    assert.deepEqual(key,decode(t.keyXYZ_WXYZ))
    assert.deepEqual(scaled(id,delta),decode(t.deltaXYZ_WXYZ))
    assert.deepEqual(local,decode(t.calculatedAfterMotionXYZ_WXYZ))
    const aim=controls.find(r=>r.state===(t.moment==='previous'?'27':t.state))
    const rotation=t.slot==='8'?aim.currentHeadingWXYZ:t.slot==='35'?aim.currentPitchWXYZ:null
    const driven=rotation?[...local.slice(0,3),...compose(decode(rotation),local.slice(3))]:local
    assert.deepEqual(driven,decode(t.observedAfterControlsXYZ_WXYZ))
    const pose=poses.find(p=>p.state===t.state && p.moment===t.moment && p.slot===t.slot)
    const world=join(driven,decode(pose.parentXYZ_WXYZ))
    assert.deepEqual(world,decode(pose.composedWorldXYZ_WXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(pose.forwardXYZ))
  }
  const shot=table('T345/shots').find(t=>t.arm==='reference')
  const flight=table('T345/flight').find(t=>t.arm==='reference')
  const launch=poses.find(p=>p.state==='27' && p.slot==='72')
  assert.equal(launch.composedWorldXYZ_WXYZ,shot.observedBirthXYZ_WXYZ)
  assert.equal(shot.observedBirthXYZ_WXYZ,flight.previousXYZ_WXYZ)
  assert.deepEqual(decode(launch.forwardXYZ).map(v=>f(60*v)),decode(flight.velocityXYZ))
  assert.notEqual(table('T345/shots').find(t=>t.arm==='sim90').observedBirthXYZ_WXYZ,shot.observedBirthXYZ_WXYZ)
})

test('T345 active XRL0403 fractional phases drive 17 off-axis weapon slots under the retained model',()=>{
  const id='xrl0403',walk=action(id,'awalk01')
  const stages=table('T345/xrl-stages').filter(t=>t.arm==='reference')
  const clocks=table('T345/xrl-clocks').filter(t=>t.arm==='reference')
  assert.deepEqual(walk.tracks,old.action(id,'awalk01').tracks)
  assert.equal(stages.length,36)
  for(const t of stages) {
    const phase=decode(clocks.find(r=>r.state===t.state).rate_seconds_phase)[2]
    assert(!Number.isInteger(phase))
    const {local,key}=sampled(id,walk,+t.slot,phase)
    assert.deepEqual(key,decode(t.interpolatedKeyXYZ_WXYZ))
    assert.deepEqual(local,decode(t.observedAfterControlsXYZ_WXYZ))
    const world=join(local,decode(t.parentXYZ_WXYZ))
    assert.deepEqual(world,decode(t.composedWorldXYZ_WXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(t.forwardXYZ))
  }
})
