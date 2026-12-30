import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'

const cases=['coastal','coastalTurn','coastalDiscarded'].flatMap(familyCases)
const sources=['uab2109','uab2205','ueb2109','ueb2205','urb2109','urb2205','xrb2308','xsb2109','xsb2205']
const probe=cases[1]
const {job}=generate(probe)

test('T478 resolves both approaches for each stationary anti-navy weapon',()=>{
  assert.equal(new Set(cases.map(r=>r.id)).size,36)
  for(const [i,input] of cases.entries()){
    const result=generate(input)
    const {actors,probe,enemy,start,cap,health,ground}=result.job
    assert.deepEqual(generate(result.job),result)
    assert.equal(probe,!!(i%2))
    assert.equal(actors.length,1)
    const [a]=actors
    const fixed=sources.filter(s=>s!=='xrb2308')
    assert.equal(a.id,i>=32?'xrb2308':fixed[Math.floor(i%16/2)])
    assert.deepEqual([a.x+a.dx,a.z+a.dz,enemy,cap],[104,192,'uab0103',200])
    assert.deepEqual([a.x,a.heading,start,ground.order],i<16||i===32||i===33?[80,90,8,10]:[136,35,19,37])
    assert.deepEqual(health,[21,50,100,150,198])
    assert.deepEqual(ground.slots,[6,13,33,54])
    assert(a.mounts[0].muzzles.every(m=>m.route.length>1))
    assert.equal(a.mounts.length,a.id==='xsb2205'?2:1)
    assert.equal(result.script.includes("mark('runtime'"),probe)
    assert.equal(result.script.includes('GetCurrentTargetPos'),probe)
    assert(result.script.includes('IssueAttack({row.actor},row.enemy)'))
  }
})

test('T478 rejects mismatched order times, bearings, actors and bindings',()=>{
  for(const change of [{start:9},{field:'flat'},{actors:[]},{id:'fire-coast-west-uab2109-p'},
    {actors:[{...probe.actors[0],heading:0}]}])assert.throws(()=>generate({...probe,...change}))
  for(const change of [{ground:{...job.ground,order:11}},{coastal:false},
    {actors:[{...job.actors[0],route:[0]}]}])assert.throws(()=>generate({...job,...change}))
})

// Exercise the ordinary parser independently of the optional launch observer.
test('T478 validates both live layers before the health samples can pass',()=>{
  const {job}=generate(cases[0]),a=job.actors[0]
  const q=Math.fround(Math.SQRT1_2)
  const rows=[]
  const emit=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  emit(5,'spawn',1,job.power,1,24,16,124,1,0,0,0,1,2200)
  emit(5,'spawn',2,a.id,1,a.x,12,a.z,q,0,q,0,1,800)
  emit(5,'layer',2,'Water')
  emit(8,'spawn',3,job.enemy,2,104,12,192,1,0,0,0,1,3700)
  emit(8,'layer',3,'Water')
  emit(10,'attack',2,3)
  for(const t of job.health)emit(t,'health',2,3,t<50?3700:3520,false,false)
  emit(199,'end')
  assert.equal(compareEvents(job,rows,rows).different,0)
  for(const i of [2,4]){
    const bad=structuredClone(rows)
    bad[i].marker=bad[i].marker.replace('Water','Seabed')
    assert.throws(()=>compareEvents(job,bad,bad))
  }
  const changed=structuredClone(rows)
  changed[7].marker=changed[7].marker.replace('3520','3700')
  const events=compareEvents(job,rows,changed)
  assert.equal(events.different,1)
  assert.equal(events.first.tick,50)
})

test('T480 targets only the same-army replacement and retains the six-exit order',()=>{
  const inputs=familyCases('coastalDeploy')
  assert.equal(inputs.length,4)
  for(const r of inputs){
    const result=generate(r)
    assert.deepEqual(generate(result.job),result)
    const {actors:[a],entry}=result.job
    assert.equal(entry,'xrb2308')
    assert.equal(a.id,'xrb2309')
    assert.deepEqual(a.mounts[0].muzzles.map(m=>m.route),[6,7,10,11,9,8].map(n=>[0,1,5,n]))
    const s=result.script
    assert(s.includes("row.actor=place('xrb2308'"))
    assert(s.includes("assert(not row.actor,'ambiguous deployment')"))
    assert(s.indexOf('GetListOfUnits(categories.ALLUNITS')<s.indexOf("mark('handoff'"))
    assert(s.indexOf("mark('handoff'")<s.indexOf('IssueAttack'))
    assert.equal(s.includes("mark('weapon-layer'"),r.probe)
  }
  const {job}=generate(inputs[0])
  const q=Math.fround(Math.SQRT1_2)
  const rows=[]
  const emit=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  emit(5,'spawn',1,job.power,1,24,16,124,1,0,0,0,1,2200)
  emit(5,'spawn',2,job.entry,1,80,12,192,q,0,q,0,1,800)
  emit(5,'layer',2,'Water')
  emit(6,'handoff',2,8,'xrb2309',1,80,11.5,192,'Sub',800)
  emit(8,'spawn',9,job.enemy,2,104,12,192,1,0,0,0,1,3700)
  emit(8,'layer',9,'Water')
  emit(10,'layer',8,'Sub')
  emit(10,'attack',8,9)
  for(const t of job.health)emit(t,'health',8,9,t<50?3700:3520,false,false)
  emit(199,'end')
  assert.equal(compareEvents(job,rows,rows).different,0)
  for(const [i,k,value] of [[3,2,'2'],[3,3,'xrb2308'],[3,4,'2'],[3,5,'81'],[3,8,'Air'],[7,1,'2']]){
    const invalid=structuredClone(rows)
    invalid[i].marker=invalid[i].marker.split('|').with(k,value).join('|')
    assert.throws(()=>compareEvents(job,invalid,invalid))
  }
})
