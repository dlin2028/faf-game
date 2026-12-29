import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { inspectFire } from '../tools/differential/fire-observations.mjs'
import { summarizeIndirect } from '../tools/differential/indirect-report.mjs'
import { runtimeMounts } from '../tools/differential/fire.mjs'

const all=familyCases('indirect')
const lab=table(new URL('../spec/reference/fixtures/T338/actors.tsv',import.meta.url))
const ids=lab.filter(r=>r.reason==='indirect').map(r=>r.id)

test('T418 includes each deferred indirect attacker once per observation mode',()=>{
  assert.deepEqual(all,['indirectPilot','indirectA','indirectB'].flatMap(familyCases))
  const jobs=all.map(generate)
  assert.equal(jobs.length,48)
  assert.deepEqual(jobs.filter(({job})=>job.probe).map(({job})=>job.actors[0].id).sort(),ids)
  assert.equal(hash('sha256',JSON.stringify(jobs.map(({job})=>[job.id,job.digest]))),
    'b94a1ed4b774476396db658c4990361b80aa16b07352223ae367f924deb875b3')
  for(const [i,{job,script}] of jobs.entries()){
    assert.equal(job.probe,i%2===1)
    assert.deepEqual(generate(job),{job,script})
    assert.equal(runtimeMounts(job.id),true)
    assert.equal(job.support.length,4)
    assert.equal(job.actors.length,1)
    assert.equal(script.includes('GetWeaponCount()'),job.probe)
    const actor=job.actors[0]
    const {x,z,dx,dz,mounts}=actor
    assert.deepEqual([x+dx,z+dz],[44,100])
    const radius=Math.hypot(dx,dz),commander=Math.hypot(x-224,z-32)
    assert.equal(mounts.length,1)
    for(const {min,max,muzzles} of mounts){
      assert(radius>=min && radius<=max)
      assert(commander<min || commander>max)
      assert(muzzles.length && muzzles.every(m=>m.route.length))
    }
    if(job.probe){
      const common=({id,probe,digest,...other})=>other
      assert.deepEqual(common(job),common(jobs[i-1].job))
    }
  }
})

test('Indirect firing bounds cannot leak into another family or a shifted trial',()=>{
  const {job}=generate(all[6])
  assert.equal(job.actors[0].id,'uab2302')
  for(const change of [{id:'fire-1-a'},{start:job.start+1},{probe:true},
    {actors:[{...job.actors[0],z:99}]},{actors:job.actors.concat(job.actors)}])
    assert.throws(()=>generate({...job,...change}))
})

test('An ordinary indirect observation requires every support spawn even when no launch occurs',()=>{
  const {job}=generate(all[0])
  const [actor]=job.actors,theta=actor.heading*Math.PI/360
  const rows=[]
  const mark=(tick,...data)=>rows.push({tick:String(tick),marker:data.join('|')})
  const spawn=(t,entity,id,army,x,z,angle,state)=>
    mark(t,'spawn',entity,id,army,x,16,z,Math.fround(Math.cos(angle)),0,Math.fround(Math.sin(angle)),0,state,100)
  spawn(5,1,job.power,1,24,124,0,1)
  for(const [i,s] of job.support.entries())spawn(5,i+2,s.id,1,s.x,s.z,0,1)
  spawn(5,6,actor.id,1,actor.x,actor.z,theta,2)
  spawn(job.start,7,job.enemy,2,44,100,0,1)
  for(const tick of job.health)mark(tick,'health',6,7,100,false,false)
  mark(job.cap-1,'end')
  const result=inspectFire(job,rows)
  assert.equal(result.owners.size,7)
  assert.equal(result.shots.length,0)
  assert.equal(result.fire[0].damaged,false)
  for(const i of [1,2,3,4])assert.throws(()=>inspectFire(job,rows.filter((_,n)=>i!==n)))
})


const rows=name=>table(new URL('../spec/reference/fixtures/T418/'+name+'.tsv',import.meta.url))
const total=(list,field)=>list.reduce((sum,r)=>sum+Number(r[field]),0)

test('The 24 sealed pairs fired at the selected target and had six opening differences',()=>{
  const jobs=rows('sim-96-jobs'),weapons=rows('sim-96-weapons'),shots=rows('sim-96-shots')
  const scripts=new Map(all.map(input=>[input.id,generate(input).job.digest]))
  assert.equal(jobs.length,48)
  for(const r of jobs){
    assert.equal(scripts.get(r.job),r.script)
    scripts.delete(r.job)
    assert.deepEqual([r.pin,+r.live,+r.state,+r.checks,+r.reports,r.missing,+r.native],
      ['dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198',1,601,13,13,'-',0])
  }
  assert.deepEqual(weapons.map(r=>r.actor).sort(),ids)
  assert.equal(total(jobs,'entries'),565876)
  assert.equal(total(jobs,'ordered'),47)
  assert.equal(total(jobs,'strict'),0)
  assert.equal(total(weapons,'points'),2586)
  assert.equal(total(weapons,'unequal'),6)
  assert.equal(shots.length,201)
  for(const unit of weapons){
    const seen=shots.filter(q=>q.actor===unit.actor)
    assert.equal(seen.length,+unit.calls)
    assert.equal(seen.length,+unit.intendedBirths)
    assert.equal(unit.firing,unit.actor==='ueb2401'?'observed':'matched')
    assert(+unit.neutral===1 && +unit.modelRead===1 && seen.length>0)
    for(const s of seen){
      assert.equal(s.target,s.intended)
      assert.equal(s.eventDifferences,'0')
      assert.equal(s.muzzleXYZ,s.pointXYZ)
      assert.equal(s.muzzleXYZ,s.birthXYZ_WXYZ_VXYZ.slice(0,26))
      assert.match(s.birthXYZ_WXYZ_VXYZ,/^[a-f0-9]{8}( [a-f0-9]{8}){9}$/)
    }
  }
  const differences=rows('sim-96-differences')
  assert(differences.every(r=>r.actor==='ueb2401' && r.referenceXYZForward!==r.candidateXYZForward))
  assert.deepEqual(differences.map(r=>[+r.tick,+r.slot]),[[50,4],[50,5],[50,10],[200,10],[300,5],[300,10]])
  const repeat=rows('open-jobs')
  assert.equal(repeat.length,20)
  const pins=new Map(jobs.map(r=>[r.job,r]))
  for(const r of repeat){
    const old=pins.get(r.job)
    for(const k of ['manifest','recording','script','pin','entries'])assert.equal(r[k],old[k])
    assert.equal(r.layer,'205fa859cea183f7a275dc6077600098173092e2d5884ab38106b3fa653a7132')
    assert.deepEqual([r.live,r.ordered,r.native],['1','1','0'])
  }
  const changed=rows('open-weapons')
  assert.equal(total(changed,'unequal'),0)
  assert.equal(total(changed,'points'),769)
  assert.deepEqual(rows('open-shots'),shots.filter(r=>changed.some(w=>w.actor===r.actor)))
})

test('In-range presence and a call alone cannot raise the firing count',()=>{
  const trials=all.slice(0,2).map(input=>{
    const {job}=generate(input)
    const {id,model}=job.actors[0]
    const hit={path:model,reads:'1'}
    const channel={live:{reference:1,rows:0},tail:{rows:0}}
    return {job,scheduled:{received:0,missing:[]},streams:{state:channel,checks:channel,views:channel,entries:channel},
      reads:{reference:[hit],candidate:[hit]},live:true,
      events:{different:0,fire:[{id,health:[],target:'7',births:0,calls:0}],shots:[],byStage:{}}}
  })
  const pair={ordinary:trials[0].job.id,probe:trials[1].job.id,sameLiveBehavior:true}
  const summarize=()=>summarizeIndirect({trials,pairs:[pair]})
  assert.equal(summarize().total.fired,0)
  const events=trials[1].events
  events.shots.push({input:{target:'7'},events:{different:0}})
  events.fire[0].calls=1
  assert.equal(summarize().total.fired,0)
  events.shots[0].birth=Array(10).fill('0')
  events.fire[0].births=1
  assert.equal(summarize().total.matched,1)
  events.shots[0].input.target='8'
  assert.equal(summarize().total.matched,0)
  events.shots[0].input.target='7'
  trials[0].reads.candidate=[]
  assert.equal(summarize().total.matched,0)
  assert.throws(()=>summarizeIndirect({trials:trials.slice(1),pairs:[pair]}))
})
