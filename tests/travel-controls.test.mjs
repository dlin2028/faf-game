import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { contactMotion, movementAction } from '../generators/model/contact-actions.mjs'
import { waterPath } from '../generators/model/crossings.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { compile } from '../spec/inventory/catalog.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip, join, rotate } from '../spec/v2/evaluate.mjs'
import { simulationFrames, scaled } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const last = simulationFrames('sim-91')
const current = simulationFrames('sim-92')
const fold = current.action('xel0209','afold')
const f = Math.fround

function digest(c, track) {
  assert(track>=0)
  const rows = Buffer.alloc(28*c.frames)
  for (let i=0;i<c.frames;i++)
    c.key(track,i).forEach((v,j)=>rows.writeFloatLE(v,28*i+j*4))
  return hash('sha256',rows)
}

test('T355 requires the two water reads and adds exactly one generated path',()=>{
  const old = compile(undefined,'sim-91').files
  const next = compile(undefined,'sim-92').files
  const entry = next.find(r=>r.vpath===waterPath)
  assert.deepEqual(next.filter(r=>r!==entry),old)
  assert.deepEqual(entry.loads,['T355/crossings-beach-a','T355/crossings-beach-p'])
  assert.equal(entry.role,'load')
  assert.equal(last.bytes(waterPath),null)
  assert.equal(contactMotion(waterPath,51,fold.seconds,'sim-91'),undefined)
  assert.throws(()=>contactMotion(waterPath,50,fold.seconds,'sim-92'),/water clock/)
  assert.throws(()=>contactMotion(waterPath,51,1.66,'sim-92'),/water clock/)
  const motion = contactMotion(waterPath,51,fold.seconds,'sim-92')
  const bytes = writeSCA(51,fold.seconds,motion)
  assert.deepEqual(bytes,current.bytes(waterPath))
  checkSca(entry,bytes,'sim-92')
  assert.equal(fold.seconds,decode('3fd55555')[0])
  const inputs = table('T355/inputs')
  assert.deepEqual(inputs.map(r=>+r.slot),[0,3,4,11,12])
  assert.deepEqual(fold.tracks,inputs.map(r=>r.selector))
  for (const [i,r] of inputs.entries()) {
    const p = current.rig('xel0209')[+r.slot]
    assert.deepEqual([p.name,p.parent,p.rest],[r.selector,+r.parent,decode(r.restXYZ_WXYZ)])
    assert.equal(digest(fold,i),r.refSha256)
  }
})

test('T355 evaluates the active last zero, reverse travel and held endpoint at the consumer',()=>{
  const bodies = new Map(), phases = new Map()
  let seconds = 0
  for (const row of table('T355/timeline')) {
    const n = +row.state
    assert.equal(n+1,+row.scriptSample)
    bodies.set(n,decode(row.observedBodyXYZ_WXYZ))
    if (n<74 || n>257) {
      assert.equal(row.predictedRate_seconds_phase,'-')
      continue
    }
    const rate = n<=240?1:-1
    seconds = Math.min(fold.seconds,Math.max(0,f(seconds+f(rate*f(.1)))))
    const phase = f(seconds*f((fold.frames-1)/fold.seconds))
    assert.deepEqual([rate,seconds,phase],decode(row.predictedRate_seconds_phase))
    phases.set(n,phase)
  }
  assert.equal(bodies.size,359)
  assert.equal(phases.size,184)
  const stages = table('T355/stages')
  assert.equal(stages.length,440)
  for (const row of stages) {
    const state = +row.state
    const point = current.rig('xel0209')[+row.slot]
    assert.deepEqual(scaled('xel0209',point.rest),decode(row.scaledRestXYZ_WXYZ))
    const control = decode(row.observedAfterControlsXYZ_WXYZ)
    assert.deepEqual(control,decode(row.calculatedAfterMotionXYZ_WXYZ))
    assert.deepEqual(join(control,decode(row.parentXYZ_WXYZ)),decode(row.composedWorldXYZ_WXYZ))
    if (state>=74 && state<=257) assert.equal(decode(row.phase)[0],phases.get(state))
  }
  const routes = table('T355/world')
  assert.equal(routes.length,1795)
  const changed = new Set()
  for (const row of routes) {
    const n = +row.state, slot = +row.slot
    const body = bodies.get(n)
    const layers = phases.has(n)?[[fold,phases.get(n)]]:[]
    const {local,world,observed} = current.evaluate('xel0209',slot,body,layers)
    assert.deepEqual(local,decode(row.calculatedLocalXYZ_WXYZ))
    assert.deepEqual(world,decode(row.calculatedWorldXYZ_WXYZ))
    assert.deepEqual(observed.slice(3),decode(row.calculatedForwardXYZ))
    const prior = current.evaluate('xel0209',slot,body).observed
    if (observed.some((v,i)=>v!==prior[i])) changed.add(row.scriptSample+'/'+slot)
  }
  assert.equal(changed.size,920)
  for(const slot of [0,3,4,11,12]) {
    assert(changed.has('258/'+slot))
    assert(!changed.has('259/'+slot))
  }
})

test('T356 replaces or extends the measured travel tracks in numeric order',()=>{
  let changed = 0, moved = 0
  for (const prefix of ['','b-','c-']) {
    const rows = key=>table('T356/'+prefix+key)
    for (const r of rows('anchors')) {
      const bone = current.rig(r.id)[+r.slot]
      const before = last.rig(r.id)[+r.slot]
      assert.deepEqual([bone.name,bone.parent,bone.rest],[r.candidateSelector,+r.parent,decode(r.restXYZ_WXYZ)])
      assert.deepEqual([before.name,before.parent,before.rest],[r.candidateSelector,+r.candidateParent,decode(r.candidateXYZ_WXYZ)])
      moved++
    }
    for (const [path,bindings] of Map.groupBy(rows('inputs'),r=>r.clip)) {
      const a = clip(last.bytes(path)), b = clip(current.bytes(path))
      const targets = new Map(bindings.map(r=>[r.selector,r.refSha256]))
      const appended = bindings.filter(r=>!a.tracks.includes(r.selector)).sort((u,v)=>+u.slot-+v.slot)
      assert.equal(a.frames,b.frames)
      assert.equal(a.seconds,b.seconds)
      assert.deepEqual(b.tracks,[...a.tracks,...appended.map(r=>r.selector)])
      for (const [i,name] of b.tracks.entries()) {
        if (targets.has(name)) changed++
        assert.equal(digest(b,i),targets.get(name)??digest(a,i),path+' '+name)
      }
    }
  }
  assert.deepEqual([changed,moved],[76,14])
})

test('T356 signed XSL0001 controls reject a changed sign and a shifted binding',()=>{
  const path = '/units/xsl0001/xsl0001_awalk.sca'
  const entry = compile(undefined,'sim-92').files.find(r=>r.vpath===path)
  const bytes = current.bytes(path)
  checkSca(entry,bytes,'sim-92')
  assert.throws(()=>checkSca(entry,bytes,'sim-91'),/rotation sign/)
  const a = clip(bytes), altered = Buffer.from(bytes)
  const track = a.tracks.indexOf('Right_Foot')
  const start = altered.readUInt32LE(28)+36+28*track+12
  for(let j=0;j<4;j++)altered[start+4*j+3]^=128
  assert.throws(()=>checkSca(entry,altered,'sim-92'),/signed rotation channel mismatch/)
  const prior = clip(last.bytes(path))
  const tracks = prior.tracks.map(name=>({name}))
  tracks.unshift({name:'invalid'})
  assert.throws(()=>movementAction({path,frames:prior.frames,duration:prior.seconds,motion:tracks},'sim-92'),/binding|transfer/)
})

test('T356 reverse XRL0403 first reaches the second left foot, preserving positive duration',()=>{
  const clock = table('T356/clocks').find(t=>t.id==='xrl0403' && t.state==='15' && t.arm==='reference')
  const phase = decode(clock.rate_seconds_phase)[2]
  assert.equal(phase,decode('43ae75c1')[0])
  const rows = table('T356/first').filter(t=>t.id==='xrl0403')
  for(const [arm,provider] of [['reference',current],['sim91',last]]) {
    const samples = rows.filter(t=>t.arm===arm)
    assert.equal(samples.length,4)
    const body = decode(clock.bodyXYZ_WXYZ)
    const walk = provider.action('xrl0403','awalk01')
    const stages = table('T356/stages').filter(r=>r.arm===arm && r.id==='xrl0403' && r.state==='15')
    assert.equal(stages.length,13)
    const poses = new Map([[-1,body]])
    let adjusted = 0
    for (const r of stages) {
      const {local} = provider.evaluate(r.id,+r.slot,body,[[walk,phase]])
      assert.deepEqual(local,decode(r.calculatedAfterMotionXYZ_WXYZ))
      const parent = poses.get(+r.parent)
      assert.deepEqual(parent,decode(r.parentXYZ_WXYZ))
      // The live foot controller rotates both upper and lower segments after motion.
      if (r.observedAfterControlsXYZ_WXYZ!==r.calculatedAfterMotionXYZ_WXYZ) adjusted++
      const pose = join(decode(r.observedAfterControlsXYZ_WXYZ),parent)
      assert.deepEqual(pose,decode(r.composedWorldXYZ_WXYZ))
      assert.deepEqual(rotate([0,0,1],pose.slice(3)),decode(r.forwardXYZ))
      poses.set(+r.slot,pose)
    }
    assert.equal(adjusted,8)
    assert.deepEqual(samples.filter(r=>r.observed==='1').map(r=>+r.slot),
      arm==='reference'?[12,3,6]:[9,12,3,6])
    for(const r of samples) {
      const world = poses.get(+r.slot)
      assert.deepEqual(world.slice(0,3),decode(r.pointXYZ))
      const y = f(world[1]-decode(r.priorBodyXYZ_WXYZ)[1])
      assert.equal(y,decode(r.localXYZ)[1])
      assert.equal(+(y<f(.1)),+r.below)
    }
  }
})

test('T356 held UEL0309 opening follows wheel motion at fractional phases',()=>{
  const id = 'uel0309'
  const wheels = current.action(id,'awheels'), open = current.action(id,'aopen')
  const phases = Map.groupBy(table('T356/b-steps'),r=>r.state+'/'+r.slot)
  const stages = table('T356/b-stages')
  let observed = 0, reversed = 0
  assert.equal(stages.length,154)
  for(const r of stages) {
    const rows = phases.get(r.state+'/'+r.slot)
    const local = scaled(id,current.rig(id)[+r.slot].rest)
    let value = local
    const recipe = []
    for(const [i,q] of rows.entries()) {
      assert.equal(+q.order,i)
      assert.equal(q.group==='168'?i===rows.length-1:q.group==='169' && i===0,true)
      const c = q.group==='169'?wheels:open
      const phase = decode(q.phase)[0]
      if (c===open) assert.equal(phase,0)
      recipe.push([c,phase])
      value = current.evaluate(id,+r.slot,decode(r.parentXYZ_WXYZ),recipe).local
      assert.deepEqual(value,decode(q.calculatedLocalXYZ_WXYZ))
      observed++
    }
    assert.deepEqual(value,decode(r.calculatedAfterMotionXYZ_WXYZ))
    assert.deepEqual(value,decode(r.observedAfterControlsXYZ_WXYZ))
    const parent = decode(r.parentXYZ_WXYZ)
    assert.deepEqual(join(value,parent),decode(r.composedWorldXYZ_WXYZ))
    if (recipe.length>1 && current.evaluate(id,+r.slot,parent,recipe.reverse()).local.some((v,i)=>v!==value[i])) reversed++
  }
  assert.equal(observed,196)
  assert(reversed>0)
})

test('T359 a later read identifies a shared file without attributing it to either alias',()=>{
  const frozen = audit(last.bytes,{readScope:'T254'})
  const prev = audit(last.bytes)
  const next = audit(current.bytes)
  assert.throws(()=>audit(current.bytes,{readScope:'unverified'}),/scope/)
  assert.equal(frozen.actions.read,273)
  assert.deepEqual(frozen.actions.missing,[])
  assert.deepEqual(prev.actions.readTiming,{retained:77,exact:253,missing:3})
  assert(prev.actions.missing.includes(waterPath))
  assert.equal(next.actions.read,333)
  assert.deepEqual(next.actions.readTiming,{retained:77,exact:254,missing:2})
  assert.deepEqual(next.actions.missing,[
    '/units/uab3202/uab3202_aopen.sca','/units/xsb3102/xsb3102_aupgrade.sca'
  ])
  assert.deepEqual(next.actions.channels,{exact:6143,none:2942,omitted:3058,different:850,extra:19})
  assert.equal(next.causes.length,680)
  const shared = next.records.filter(r=>r.path===next.actions.missing[0])
  assert.deepEqual(shared.map(r=>r.group),['67','389'])
  for (const r of shared) {
    assert.equal(r.read,'-')
    assert.equal(r.pathRead,'T289/S51')
  }
  const fresh = next.records.find(r=>r.path===waterPath)
  assert.equal(fresh.read,'T348/crossings-beach-a')
  assert.equal(fresh.counts.exact,5)
  let changed = 0
  for(const [group,old] of prev.channelByGroup) {
    const after = next.channelByGroup.get(group)
    old.forEach((v,i)=>{
      if (v===after[i]) return
      assert(!['exact','none'].includes(v))
      assert.equal(after[i],'exact')
      changed++
    })
  }
  assert.equal(changed,123)
})
