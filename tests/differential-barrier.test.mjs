import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { barrierReport } from '../tools/differential/barrier-report.mjs'

const pairs=familyCases('barrier')
const jobs=pairs.map(o=>generate(o).job)

test('T384 assigns every shield an isolated receiver lane in each of four conditions',()=>{
  const roster=table(new URL('../spec/reference/fixtures/T306/capabilities.tsv',import.meta.url))
  assert.equal(roster.length,675)
  const ids=roster.filter(r=>r.shield!=='-').map(r=>r.id).sort()
  assert.equal(ids.length,22)
  for(const enabled of [true,false])for(const probe of [true,false]){
    const chosen=jobs.filter(j=>j.enabled===enabled && j.probe===probe)
    assert.equal(chosen.length,8)
    assert.deepEqual(chosen.flatMap(j=>j.lanes.map(l=>l.id)).sort(),ids)
  }
  const parts=['Pilot','Land','Air','Sea','Civil'].flatMap(s=>familyCases('barrier'+s))
  assert.deepEqual(parts,pairs)
  assert.deepEqual(jobs[0].weapon.route,[0,3,7,12,14,19])
  assert.equal(jobs.at(-1).lanes[0].binding,'static')
  for(const job of jobs){
    const radius=Math.max(...job.weapon.mounts.map(m=>m.max))
    for(const l of job.lanes){
      assert(l.x-l.from>l.size/2)
      assert(l.x-l.from<=radius)
      assert(job.lanes.every(b=>b===l||Math.abs(b.x-l.from)>radius))
    }
  }
  assert.equal(sha256(jobs.map(j=>j.digest).join('\n')),'4385418c9a9f03fc80eddd0d87a35e3d726c2927d2f4389bfa02da925d23e5b0')
  assert.throws(()=>generate({...pairs[0],batch:'unknown'}))
  assert.throws(()=>generate({...pairs[0],field:'beach'}))
  assert.throws(()=>generate({...pairs[0],enabled:1}))
})

test('The XES0205 survival control changes only the fire stop and preserves the initial 22-ID report',()=>{
  const original=familyCases('barrierSea').map(generate)
  const controls=familyCases('barrierSeaRecovery').map(generate)
  assert.equal(controls.length,4)
  for(const [i,{job,script}] of controls.entries()){
    assert.equal(job.hold,76)
    assert.equal(script,original[i].script.replace('elseif t==91 and r.actor','elseif t==76 and r.actor'))
  }
  assert.equal(sha256(controls.map(o=>o.job.digest).join('\n')),'133e1411218b18bee696677dcbafde24dcf9152cc575bfff53d496216b17c83a')
  const trial=({job})=>({job,candidate:'pin',overlay:null,live:true,strict:false,scheduled:{missing:[]},events:{different:0}})
  const r=barrierReport([{trials:[trial(original[0]),trial(controls[0])],pairs:[]}])
  assert.deepEqual([r.summary.plannedIds,r.summary.jobs,r.seaRecovery.summary.plannedIds,r.seaRecovery.summary.jobs],[22,1,1,1])
  assert.throws(()=>generate({...pairs[0],recovery:true}))
})

test('Screened receiver histories keep lethal sea fire, delayed civil contact and the lighter volley distinct',()=>{
  const rows=table(new URL('../spec/reference/fixtures/T384/receivers.tsv',import.meta.url))
  const base=rows.filter(r=>r.batch!=='recovery')
  assert.deepEqual(base.map(r=>r.id),jobs.filter(j=>j.enabled&&j.probe).flatMap(j=>j.lanes.map(l=>l.id)))
  assert(base.every(r=>+r.onBirths>0 && +r.offBirths>0 && +r.onChargeLoss>0 &&
    +r.offHullLoss>0 && r.hullActive==='false'))
  assert.equal(base.filter(r=>r.shieldCallback!=='-').length,18)
  assert.equal(base.filter(r=>r.unitAbsorption!=='-').length,4)
  assert.equal(base.filter(r=>r.returnAfterRestore==='232').length,21)
  assert.equal(base.find(r=>r.hullBit==='true').id,'xac2101')
  assert.deepEqual(rows.filter(r=>r.id==='xes0205').map(r=>[+r.offBirths,r.gone,r.returnAfterRestore]),
    [[6,'116','-'],[2,'-','232']])
})

test('The screened static failure identifies a projectile even though all scheduled checks match',()=>{
  const screened=file=>table(new URL('../spec/reference/fixtures/T384/'+file+'.tsv',import.meta.url))
  const pilot=screened('pilot')
  assert.deepEqual(pilot.map(r=>r.script),jobs.slice(0,8).map(j=>j.digest))
  assert(pilot.every(r=>r.differentChecks==='0'&&r.missing==='0'))
  assert.deepEqual(pilot.map(r=>+r.differentStates),[0,0,0,0,9,9,30,30])
  const shot=screened('first-shot')
  const ref=shot.filter(r=>r.provider==='reference'),candidate=shot.filter(r=>r.provider==='candidate')
  assert.deepEqual(ref.slice(1,-1).map(r=>+r.slot),[0,1,2,5])
  const position=r=>[r.x,r.y,r.z]
  assert.equal(ref[2].x,candidate[2].x)
  assert.notEqual(ref[2].i,candidate[2].i)
  for(const rows of [ref,candidate])assert.deepEqual(position(rows.at(-2)),position(rows.at(-1)))
  assert.notDeepEqual(position(ref.at(-1)),position(candidate.at(-1)))
  const entity=ref.at(-1).entity
  assert(pilot.slice(4).every(r=>r.firstLive==='64' && +entity===parseInt(r.firstEntry,16)))
  const line=({x,y,z,w,qx,qy,qz,vx,vy,vz})=>['birth',5,4,entity,x,y,z,w,qx,qy,qz,vx,vy,vz].join('|')
  const trial={job:jobs[5],candidate:'test',overlay:null,first:{tick:64},scheduled:{missing:[]},
    streams:{state:{live:{rows:9}},checks:{live:{rows:0}},entries:{live:{rows:9,first:{tick:64,entity:'10000004'}}}},
    events:{byStage:{birth:{first:{tick:64,reference:line(ref.at(-1)),candidate:line(candidate.at(-1))}}},
      barrier:{lanes:[{id:'ueb4301',reference:{actor:'5',entity:'1048580',shots:[
        {t:64,index:1,entity,selector:'Turret_Muzzle',target:'1048580'}]}}]}}}
  const failure=()=>barrierReport([{pairs:[],trials:[trial]}]).failures[0]
  assert.equal(failure().projectile.receiver,'ueb4301')
  trial.streams.entries.live.first.entity='10000003'
  assert.equal(failure().projectile,undefined)
})

// One synthetic lane isolates callback and health attribution from other actors.
function exercise({probe=true,enabled=true,side='hull',blocked=false,returnTicks=200,target=10,source=2,hit=80}={}){
  const job={...jobs[0],lanes:jobs[0].lanes.slice(0,1),enabled,probe}
  const rows=[]
  const mark=(t,...v)=>rows.push({tick:String(t),marker:v.join('|')})
  const pose=(t,id,path)=>{
    mark(t,'pose',id,0,16,96,1,0,0,0)
    for(const s of path)mark(t,'point',id,s,0,16,96,0,0,1)
  }
  mark(5,'grant',1000000)
  mark(5,blocked?'blocked':'spawn',blocked?-1:10,'uel0303',2,44,16,96)
  if(probe&&!blocked)mark(5,'slots',10,1)
  for(let t=5;t<=398;t++){
    if(!blocked&&(t===30||t===180))mark(t,'toggle',10,t===180||enabled)
    if(t===60){
      mark(t,'spawn',1,'urb3101',1,128,16,112)
      mark(t,'spawn',2,'ual0301',1,15,16,96)
      if(probe){
        mark(t,'weapons',2,1)
        mark(t,'mount',2,1,true)
      }
    }
    if(t===92)mark(t,'hold',2)
    if(!blocked){
      if(probe&&t===67){
        mark(t,'launch',2,1,1,'Arm_Left_Muzzle',target)
        pose(t,2,job.weapon.route)
        mark(t,'birth',2,1,44,0,16,96,1,0,0,0,0,0,0)
      }
      if(probe&&t===hit-1)mark(t,'impact',10,side,source,300)
      const on=enabled||t<30||(t>=232&&t<232+returnTicks)
      const hp=!enabled&&t>=hit?2100:2400
      const charge=enabled&&t>=hit&&t<hit+40?400:700
      mark(t,'status',10,hp,charge,on,enabled||t<30||t>=180,1)
      if(probe&&t===5){
        mark(t,'hook',10,'hull',true)
        mark(t,'hook',10,'shield',true)
      }
      if(probe&&([5,30,59,60,hit,179,180,181,398].includes(t)||enabled&&t===hit+40||
        !enabled&&(t===232||t===232+returnTicks))){
        pose(t,10,[0])
        if(t===5)mark(t,'unavailable',10,'unreadable')
        else mark(t,'dome',10,44,16.6,96,1,0,0,0)
      }
    }
    mark(t,'bank',1000000,20,2.5,2.5)
  }
  mark(399,'end')
  const check=()=>compareEvents(job,rows,rows).barrier.lanes[0].reference
  return {job,rows,check}
}

test('A targeted birth, active damage loss and bound callback distinguish both interception paths',()=>{
  const {job,rows,check}=exercise()
  const result=check()
  assert.deepEqual([result.targetedBirths,result.chargeLoss,result.absorbed,result.intercepted,result.rising],
    [1,80,80,null,120])
  assert.equal(result.unavailable.unreadable,1)
  assert.equal(commonDifference(job,exercise({probe:false}).rows,rows),null)
  const dome=exercise({side:'shield'}).check()
  assert.deepEqual([dome.intercepted,dome.absorbed],[80,null])
  for(const setting of [{source:8},{target:8}]){
    const miss=exercise(setting).check()
    assert.deepEqual([miss.chargeLoss,miss.intercepted,miss.absorbed],[80,null,null])
  }
})

test('A bit setting or a one-tick response cannot prove sustained recovery',()=>{
  const disabled=exercise({enabled:false}).check()
  assert.deepEqual([disabled.disabled,disabled.hullLoss,disabled.chargeLoss,disabled.restored],[30,80,null,232])
  const brief=exercise({enabled:false,returnTicks:1}).check()
  assert.equal(brief.result,'incomplete-return')
  assert.equal(brief.restored,null)
  const {job,rows}=exercise({blocked:true})
  const events=compareEvents(job,rows,rows)
  assert.equal(events.barrier.lanes[0].reference.result,'blocked')
  assert(activation({job,events}).every(a=>a.state==='unobserved'))
})

test('Shots still in flight after the restore command can hit an inactive shield receiver',()=>{
  const powered=exercise({hit:185,side:'shield'}).check()
  assert.deepEqual([powered.intercepted,powered.rising],[185,225])
  const off=exercise({enabled:false,hit:200}).check()
  assert.deepEqual([off.hullLoss,off.hullActive,off.hullBit,off.restored],[200,false,true,232])
})

test('Wrong markers reject a reference, and keep candidate differences at the exact observation',()=>{
  const {job,rows}=exercise()
  const edit=(tick,before,after)=>{
    const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(before))
    assert(i>=0)
    return rows.with(i,{...rows[i],marker:rows[i].marker.replace(before,after)})
  }
  for(const bad of [edit(30,'toggle|10|true','toggle|10|false'),edit(67,'birth|2|1','birth|2|2'),
    edit(67,'point|2|19|','point|2|18|'),edit(5,'pose|10|0','pose|10|NaN')]){
    assert.throws(()=>compareEvents(job,bad,bad))
    assert(compareEvents(job,rows,bad).barrier.invalid)
  }
  const delta=compareEvents(job,rows,edit(67,'point|2|19|0|16','point|2|19|0|16.5')).first
  assert.deepEqual([delta.tick,delta.id,delta.slot,delta.field,delta.input.receiver],[67,'ual0301',19,'y','uel0303'])
})

test('Contrasts require neutral complete pairs and keep live failures independent of activation',()=>{
  const trials=jobs.slice(0,4).map(job=>{
    const reference=exercise(job).check()
    const lanes=job.lanes.map(({id})=>({id,reference,candidate:reference,common:{different:0}}))
    return {job,candidate:'pin',overlay:null,live:!job.enabled,strict:false,scheduled:{missing:[]},
      events:{different:0,barrier:{lanes}}}
  })
  const pairs=[0,2].map(i=>({ordinary:jobs[i].id,probe:jobs[i+1].id,sameLiveBehavior:true,confirmedDivergence:i===0}))
  const input={trials,pairs}
  const {summary}=barrierReport([input])
  assert.deepEqual(summary.reference,{witnessed:4,untested:18})
  assert.equal(summary.live,2)
  assert.deepEqual(summary.confirmed,['barrier-personal-on-a'])
  const partial=barrierReport([{trials:trials.slice(1),pairs:[]}])
  assert.equal(partial.summary.reference['incomplete-pair'],4)
  assert.throws(()=>barrierReport([input,input]))
  trials[1].scheduled.missing.push(50)
  assert.equal(barrierReport([input]).summary.reference['missing-reports'],4)
  pairs[0].sameLiveBehavior=false
  assert.equal(barrierReport([input]).summary.reference['observer-effect'],4)
  trials[2].candidate='other'
  assert.throws(()=>barrierReport([input]),/mixed providers/)
})
