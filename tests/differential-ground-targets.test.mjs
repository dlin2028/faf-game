import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate,table} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {activation} from '../tools/differential/report.mjs'

const choices=['groundPilot','groundReverse'].flatMap(familyCases)
const attack=choices.find(r=>r.id==='fire-ground-uab1104-east-p')
const {job}=generate(attack)

test('T433 covers both bearings for seven target leads and five controls',()=>{
  assert.equal(new Set(choices.map(r=>r.id)).size,16)
  const totals=new Map()
  for(const [i,options] of choices.entries()){
    const result=generate(options)
    assert.deepEqual(generate(result.job),result)
    const {ground,actors,enemy,probe}=result.job
    const reverse=i>=8
    assert.equal(probe,!!(i%2))
    assert.equal(ground.model,'/units/'+enemy+'/'+enemy+'_lod0.scm')
    assert.deepEqual([ground.order,actors[0].heading,actors[0].dx],reverse?[43,135,-9]:[23,0,9])
    assert.deepEqual(ground.route,[...new Set(ground.route)].sort((a,b)=>a-b))
    assert.equal(ground.route[0],0)
    assert(result.script.includes('IssueAttack({row.actor},row.enemy)'))
    assert.equal(result.script.includes('GetCurrentTargetPos'),probe)
    for(const slot of ground.slots){
      const k=enemy+'/'+slot
      assert(ground.route.includes(slot))
      totals.set(k,(totals.get(k)??0)+1)
    }
  }
  assert.equal(totals.size,12)
  assert([...totals.values()].every(n=>n===4))
  assert.deepEqual(job.ground.route,[0,1,8])
  const id='fire-ground-xrb3301-east-p'
  assert.deepEqual(generate(choices.find(o=>o.id===id)).job.ground.slots,[4,5])
})

test('T433 rejects a changed approach, selector set or command clock',()=>{
  for(const change of [
    {actors:[]},{start:19},{id:'fire-ground-foo-east-p'},{probe:false},{field:'slope'},
    {actors:[{...attack.actors[0],dx:-9}]}
  ])assert.throws(()=>generate({...attack,...change}))
  for(const change of [{order:22},{route:[0,8]},{enemy:'uab0101'}])
    assert.throws(()=>generate({...job,ground:{...job.ground,...change}}))
})

// Synthetic markers only. All observations are made against the same shot.
function markers(){
  const rows=[]
  const emit=(t,...data)=>rows.push({tick:String(t),marker:data.join('|')})
  const actor=job.actors[0]
  function sample(t,id,phase,serial,route){
    emit(t,'pose',id,phase,serial,112,16,96,1,0,0,0)
    for(const slot of route)emit(t,'point',id,phase,serial,slot,112,16,96,0,0,1)
  }
  emit(5,'spawn',1,job.power,1,24,16,124,1,0,0,0,1,2200)
  emit(5,'spawn',2,actor.id,1,112,16,96,1,0,0,0,1,500)
  emit(5,'bind',2,1,20,true)
  for(const t of [5,19])sample(t,2,'sample',0,actor.route)
  emit(20,'spawn',3,job.enemy,2,121,16,108,1,0,0,0,1,800)
  emit(21,'health',2,3,800,false,false)
  sample(21,2,'sample',0,actor.route)
  emit(23,'attack',2,3)
  emit(32,'launch',1,2,1,'string',actor.mounts[0].muzzles[0].selector,0,3)
  emit(32,'aim-pos',1,112,16,96)
  emit(32,'victim',1,3,15)
  sample(32,3,'target',1,job.ground.route)
  emit(32,'muzzle',1,112,16,96)
  sample(32,2,'before',1,actor.route)
  emit(32,'birth',1,4,112,16,96,1,0,0,0,1,0,2)
  sample(32,2,'after',1,actor.route)
  for(const t of job.health.slice(1)){
    emit(t,'health',2,3,765,false,false)
    sample(t,2,'sample',0,actor.route)
  }
  emit(199,'end')
  return rows
}

test('T433 identifies an unequal target coordinate independently of projectile birth',()=>{
  const rows=markers(),copy=structuredClone(rows)
  const changed=copy.find(r=>r.marker.startsWith('point|3|target|1|8|'))
  changed.marker=changed.marker.replace('|16|','|17|')
  const events=compareEvents(job,rows,copy)
  assert.equal(events.different,1)
  const {tick,stage,field,id,entity,slot,input}=events.first
  assert.deepEqual([tick,stage,field,id,entity,slot,input.serial,input.phase],[32,'point','y','uab1104','3',8,1,'target'])
  assert.equal(events.points['uab1104/8'].different,1)
  assert.equal(events.byStage.birth.different,0)
  assert.deepEqual(events.shots[0].aimPosition,['112','16','96'])
  assert.deepEqual(events.shots[0].aimSlots,[8])
  assert.equal(events.ground.reference.slots[8],1)
  assert.equal(events.ground.candidate.offSlots,1)
  assert(activation({job,events}).some(r=>r.id==='uab1104'&&r.mechanic==='attachment'&&r.state==='different'))
})

test('T433 reports unavailable weapon positions separately from absent launches',()=>{
  const rows=markers()
  rows.find(r=>r.marker.startsWith('aim-pos|')).marker='aim-pos|1|-|-|-'
  const result=compareEvents(job,rows,rows)
  assert.equal(result.shots[0].aimPosition,null)
  assert.equal(result.different,0)
  const cut=rows.filter(r=>!r.marker.startsWith('attack|'))
  assert.throws(()=>compareEvents(job,cut,cut))
})

const fixture=name=>table(new URL('../spec/reference/fixtures/T433/'+name+'.tsv',import.meta.url))

test('T433 links each shot to the measured world target and its actual projectile',()=>{
  const pins=new Set()
  for(const wing of ['east','west']){
    const runs=fixture(wing+'-native'),shots=fixture(wing+'-shot-aim')
    const stages=fixture(wing+'-target-stages')
    assert.equal(runs.length,8)
    assert.equal(shots.length,wing==='east'?86:76)
    for(const r of runs){
      const task=generate(choices.find(o=>o.id===r.id)).job
      assert.equal(task.digest,r.scriptSHA256)
      assert.deepEqual([+r.writerStates,+r.changedStates,+r.changedChecks,+r.reports,+r.wrong],[201,0,0,5,0])
      assert.match(r.nativeSHA256,/^[0-9a-f]{64}$/)
      pins.add(r.nativeSHA256)
      if(!task.probe)continue
      const requests=shots.filter(v=>v.id===r.id)
      const chosen={uab0101:18,uab1104:8,ueb2401:wing==='east'?7:6,xrb3301:4}[task.enemy]
      assert(requests.length>0)
      for(const [i,s]of requests.entries()){
        assert.deepEqual([+s.serial,+s.uniqueNamedTarget,+s.matchingRouteSlots],[i+1,1,chosen])
        assert.equal(s.victim,s.aimTarget)
        assert(stages.some(p=>p.id===s.id&&+p.slot===chosen&&+p.firstScriptTick<=+s.scriptTick&&p.observedXYZ===s.aimXYZ))
        const muzzle=task.actors[0].mounts[0].muzzles.find(m=>m.selector===s.selector)
        assert.equal(+s.matchingBeforeSlots,muzzle.route.at(-1))
        assert.match(s.birthXYZ_WXYZ,/^[0-9a-f]{8}( [0-9a-f]{8}){6}$/)
      }
    }
  }
  assert.equal(pins.size,16)
})

test('T433 compares the model-only control and checks both firing directions',()=>{
  const rows=fixture('sim-97')
  const initial=rows.filter(r=>r.layer==='-')
  assert.equal(initial.length,16)
  assert.deepEqual(['live','states','checks','ordered'].map(k=>initial.reduce((n,r)=>n+ +r[k],0)),[4,1096,34,2599])
  for(const options of choices){
    const group=rows.filter(r=>r.job===options.id)
    const {enemy}=generate(options).job
    const east=options.id.includes('-east-')
    assert.equal(group.length,east?6:2)
    for(const r of group){
      const restored=enemy==='uab0101'||r.layer==='ground'||r.layer===enemy
      assert.equal(+r.live,+restored)
      if(restored)assert.deepEqual([+r.states,+r.checks,+r.ordered,+r.native],[0,0,0,0])
      assert.equal(r.strict,'0')
    }
  }
})
