import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation} from '../tools/differential/report.mjs'

const cases=familyCases('plantLocks')
const [plain,probe]=cases.map(generate)
const {job}=probe
const slots=[0,10,3,2,5,8,27,29,26,28,33,31]
const xyz=[112.51084899902344,18.012359619140625,110.48657989501953]
const clock=[2.3999998569488525,1,4.3333334922790527,0.55384612083435059]
const lower=Buffer.from('4190194f','hex').readFloatBE()
const absent=['-','-','-']

test('T594 retains the funded setup, holds position and issues a single entity attack per shooter',()=>{
  assert.deepEqual(cases.map(c=>[c.id,c.seed,c.field,c.probe]),[
    ['plant-594-locks-a',594,'flat',false],['plant-594-locks-p',594,'flat',true]
  ])
  assert.deepEqual([plain.job.digest,job.digest],[
    '48c30a3180c00d7491cd7ebe51e9f911e36cf11c8f26132be94a52c1e142e96d',
    '63f4b4f5ef43ebcf6fcfa57f734cbebbc05da6c494e93316df4a707f83f024ce'
  ])
  assert.equal(job.cap,700)
  assert.deepEqual(job.targets,slots)
  assert.deepEqual(job.controls.map(c=>c.slot),[...slots,1])
  assert.deepEqual(job.formation,[100.5,102.5].flatMap(z=>Array.from({length:9},(_,i)=>[104.5+2*i,16,z])))
  const funded=generate(familyCases('plantFunded')[0]).job
  for(const key of ['helpers','obstacle','site','grant','unit','build','assist'])
    assert.deepEqual(job[key],funded[key])
  for(const {script} of [plain,probe]){
    assert.doesNotMatch(script,/IssueMove|Random|SetTarget/)
    assert.equal(script.match(/IssueAttack\(\{u\},actor\)/g).length,1)
  }
  assert.doesNotMatch(plain.script,/GetCurrentTarget|AnimationManipulator|CreateProjectileForWeapon/)
  assert.match(probe.script,/bind\(u,actor\)\s+mark\('attack'/)
  assert.throws(()=>generate({...cases[1],seed:448}))
})

// A synthetic construction and a single launch use the measured T594 target
// and clock at 656. Other points are distinct placeholders, including parent 1.
function trial({instrument=true,complete=632}={}){
  const rows=[]
  const at=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  const snapshot=(t,source,n)=>{
    at(t,'snapshot',9,source,n?1:0,n,112.5,16,112.5,1,0,0,0)
    at(t,'clock',9,...(t===656?clock:['-','-','-','-']))
    for(const slot of [...slots,1]){
      const pos=slot===33?xyz:[slot,17,5]
      at(t,'point',9,slot,...pos,0,0,1)
    }
  }
  for(const [i,[x,z]] of job.helpers.entries())at(5,'spawn',i+1,'url0301',112.5+x,16,112.5+z)
  for(let t=10;t<=698;t++){
    if(t%10===0)at(t,'supply',1,100000,0,0,1000000,0,0)
    if(t===10)at(t,'build',1,'url0402',true,true)
    if(t===12)for(let i=2;i<=8;i++)at(t,'guard',i,1)
    if(t===13)at(t,'walker',9,'url0402',112.5,16,112.5)
    if(t<13)continue
    const done=t>=complete
    at(t,'progress',9,112.5,16,112.5,t<600?0.5:1,!done)
    if(t===600)at(t,'obstacle',10,'uel0101',111.1,16,114.5,0)
    if(t===complete)for(const [i,pos] of job.formation.entries()){
      at(t,'shooter',101+i,'uel0201',...pos)
      if(instrument)at(t,'bind',101+i,1,'MainGun',true)
      at(t,'attack',101+i,9)
    }
    if(done&&instrument){
      snapshot(t,0,0)
      for(let shooter=101;shooter<=118;shooter++){
        const selected=shooter===101?xyz:shooter===102?[10,17,5]:absent
        at(t,'lock',shooter,1,0,shooter<103?9:-1,...selected)
      }
    }
    if(t>=600)at(t,'census',9,1)
    if(done&&instrument&&t===656){
      snapshot(t,101,1)
      at(t,'lock',101,1,1,9,...xyz)
      at(t,'birth',101,1,1,201,110,16,103,1,0,0,0,0,0,0,...xyz)
    }
  }
  at(699,'end')
  return rows
}

const rows=trial()
const find=(prefix,t=656)=>rows.findIndex(r=>r.tick===String(t)&&r.marker.startsWith(prefix))
const change=(prefix,replace,t)=> {
  const i=find(prefix,t)
  assert(i>=0,prefix)
  const marker=replace(rows[i].marker)
  assert.notEqual(marker,rows[i].marker)
  return rows.with(i,{tick:rows[i].tick,marker})
}
const lowerY=marker=>marker.replace(String(xyz[1]),String(lower))

test('T594 distinguishes a stalled build, neutral polls, launch and projectile targets',()=>{
  const ordinary=trial({instrument:false})
  assert.equal(commonDifference(job,ordinary,rows),null)
  const plainEvents=compareEvents(plain.job,ordinary,ordinary)
  assert.equal(plainEvents.plant.reference.locks.shooters,18)
  assert.equal(plainEvents.plant.reference.locks.polls,0)
  const events=compareEvents(job,rows,rows)
  const facts=events.plant.reference.locks
  assert.deepEqual([facts.complete,facts.bound,facts.polls,facts.shots,facts.births,facts.clocks],[632,18,67,1,1,2])
  assert.deepEqual(facts.poll,{10:67,33:67,missing:1072})
  assert.deepEqual(facts.launch,{33:1})
  assert.deepEqual(facts.projectile,{33:1})
  assert.deepEqual(facts.first['launch/33'].clock,clock)
  assert.deepEqual(activation({job,events}),[])
  assert(activation({job,events},true).some(x=>x.mechanic==='weapons'))
  const stalled=trial({complete:Infinity})
  const none=compareEvents(job,stalled,stalled)
  assert.equal(none.plant.reference.locks.complete,null)
  assert(!activation({job,events:none},true).some(x=>['weapons','targeting','movement'].includes(x.mechanic)))
})

test('T594 one binary32 step exposes the first consumer, ordinate and contributing path',()=>{
  assert.equal(Buffer.from('41901950','hex').readFloatBE(),xyz[1])
  for(const [prefix,key,field] of [
    ['point|9|33|','poll','y'],['lock|101|1|0|','poll','y'],
    ['lock|101|1|1|','launch','y'],['birth|101|','projectile','targetY']
  ]){
    const events=compareEvents(job,rows,change(prefix,lowerY))
    const d=events.first
    assert.deepEqual([d.tick,d.stage,d.field,d.selector,d.path],[656,prefix.split('|')[0],field,'Exhaust05',[0,33]])
    assert.equal(events.plant.candidate.locks[key].unmatched,1)
  }
  const shifted=change('lock|102|1|0|',m=>m.replace('|10|17|5','|1|17|5'))
  const events=compareEvents(job,rows,shifted)
  assert.deepEqual(events.first.path,[0,1,10])
  assert.equal(events.plant.candidate.locks.poll.unmatched,1)
})

test('T594 keeps ambiguous matches, body, zero, unknown identity and absent returns separate',()=>{
  const edits=[
    ['point|9|31|',m=>m.replace('31|17|5',xyz.join('|')),'ambiguous'],
    ['lock|101|1|0|',m=>m.replace(xyz.join('|'),'112.5|16|112.5'),'body'],
    ['lock|101|1|0|',m=>m.replace(xyz.join('|'),'0|0|0'),'zero'],
    ['lock|101|1|0|',m=>m.replace('|9|','|-1|'),'unconfirmed'],
  ]
  for(const [prefix,edit,reason] of edits){
    const facts=compareEvents(job,rows,change(prefix,edit)).plant.candidate.locks
    assert.equal(facts.poll[reason],1)
    assert.equal(facts.poll[33],66)
  }
  const empty=change('birth|101|',()=> 'empty|101|1|1')
  const facts=compareEvents(job,rows,empty).plant.candidate.locks
  assert.deepEqual([facts.shots,facts.empty,facts.births],[1,1,0])
})

test('T594 rejects forged owners, partial poses, missing or reordered snapshots and incorrect shot linkage',()=>{
  const mutations=[
    ['shooter|101|','104.5','104.25',632],['bind|101|','MainGun','Other',632],
    ['attack|101|','|9','|8',632],['snapshot|9|','|9|','|8|'],
    ['point|9|33|','|33|','|32|'],['clock|9|','|1|','|-|'],
    ['point|9|1|','|17|','|NaN|'],['lock|101|1|0|',String(xyz[0]),'-'],
    ['lock|101|1|1|','|101|','|102|'],['birth|101|','|201|','|101|'],
    ['birth|101|','|1|1|','|1|2|'],['birth|101|',String(xyz[1]),'Infinity']
  ]
  const i=find('snapshot|9|0|'),j=find('point|9|33|')
  const invalid=[rows.toSpliced(i,33),rows.toSpliced(i,0,...rows.slice(i,i+33)),
    rows.toSpliced(j,2,rows[j+1],rows[j]),rows.toSpliced(find('birth|101|'),1)]
  for(const [prefix,before,after,t] of mutations)invalid.push(change(prefix,m=>m.replace(before,after),t))
  for(const bad of invalid)assert.throws(()=>compareEvents(job,bad,rows),{code:'ERR_ASSERTION'})
  assert.throws(()=>compareEvents(plain.job,rows,rows))
})
