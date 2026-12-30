import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { rearTurretSummary } from '../tools/differential/rear-turret-observations.mjs'

const family=familyCases('rearTurret')
const cases=family.map(generate)
const [,,ordinary,{job}]=cases
const jsonHash=value=>sha256(JSON.stringify(value,null,2)+'\n')

test('T463 reproduces all nine screened case files, including the two header boundaries',()=>{
  assert.equal(jsonHash(family),'af96fbf9cd929017dfc213ae6fe418d30c3135abe11c9184a479a93e10d74293')
  assert.deepEqual(cases.map(r=>jsonHash(r.job)),[
    '4b5cc04062ed967344cd4568326a58e76792aa953c3278f9bd1f63e900a4c5a9',
    'b06b1760c015aeccedf69f64d12851e399d9d7e9c8351e951c33d0806884a836',
    '061048d9c56da381a29bd4eb4cb1f3e0cc6fd54261af69c5e75d469a392f945e',
    '9e77b0fa748723aa59ea80b490332c779da04fc5714c04f248568924a8d47425'
  ])
  for(const {job,script} of cases){
    assert.equal(sha256(script),job.digest)
    assert.equal(script.includes('CreateProjectileForWeapon'),job.probe)
    assert.equal(script.includes('0,0.0052359639666974545,0,0.9999862909317017'),job.yaw===0.6)
    assert.deepEqual([job.group,job.weapon,job.route],[192,2,[0,5,17,25,57]])
  }
  for(const change of [{id:'other'},{yaw:0},{unit:'ura0107'},{field:'slope'},{probe:false}])
    assert.throws(()=>generate({...family[3],...change}))
})

// Preserve the screened tick schedule and the three differing Z columns.
// Other coordinates are parser test inputs, never replay evidence.
const changed={
  8:[108.44227600097656,108.64011383056641,108.9071044921875],
  9:[108.31156921386719,108.50940704345703,108.77639770507812],
  11:[108.0501708984375,108.26246643066406,108.52813720703125]
}
function markers(probe,sim101=false) {
  const rows=[]
  let n=0
  for(let t=5;t<=157;t++){
    const log=(...args)=>rows.push({tick:String(t),marker:args.join('|')})
    if(t===5){
      log('placed',1,2,1048577,'Air',500)
      if(probe)log('bind',1,2,59,true)
    }
    if(t===10)log('load',2,1)
    if(t===100)log('move',1,112,12,204)
    const poll=[8,15,30,70,99,115,140,157].indexOf(t)
    if(poll>=0)log('status',t>=70,t>=70,112,25,t,[500,488,428,416,416,380,328,328][poll],t>=70?'Land':'Air')
    if(!probe)continue
    const z=i=>changed[t]&&i>=2?changed[t][i-2]-(sim101?2**-17:0):108
    function sample(stage,serial){
      log('pose',stage,serial,112,25,108,1,0,0,0,Math.fround(Math.min((t-5)/10,2)),1,2,0,1,4.5,0,0)
      job.route.forEach((slot,i)=>log('point',stage,serial,slot,112,25,z(i),0,0,1))
    }
    sample('step',0)
    if(![11,14,17,20,23,26,29,103,106,109,112,118,121,124,127].includes(t))continue
    log('launch',++n,job.selector,112,25,z(4))
    log('aim',n,1048577,n<=7?'Air':'Land',112,27,121,1,0,0,0)
    sample('before',n)
    log('birth',n,268435455+n,112,25,z(4),1,0,0,0,0,0,0,112,27,121)
    sample('after',n)
  }
  rows.push({tick:'158',marker:'end'})
  return rows
}
const ref=markers(true),clean=markers(false)

test('T463 pairs 12 shared markers with 183 complete samples and two firing windows',()=>{
  assert.equal(commonDifference(ordinary.job,clean,ref),null)
  const events=compareEvents(job,ref,ref)
  assert.deepEqual([events.reference,events.byStage.point.rows,events.byStage.pose.rows],[1156,915,183])
  assert.deepEqual(Object.values(events.points).map(p=>p.rows),[183,183,183,183,183])
  const {shots,linked,births,targets}=events.rearTurret.reference
  assert.deepEqual([linked,births,targets],[15,15,15])
  assert.deepEqual([shots[0].before.phase,shots[7].before.phase,shots[7].layer],[18,60,'Land'])
  const reads=[job.clip,job.model].map(path=>({path,reads:1}))
  const probe={job,events,live:true,reads:{reference:reads,candidate:reads}}
  const baseline={...probe,job:ordinary.job,events:compareEvents(ordinary.job,clean,clean)}
  const pair={probe:job.id,sameLiveBehavior:true}
  assert.deepEqual(activation(probe),[])
  assert.equal(activation(probe,true).length,7)
  assert.equal(rearTurretSummary([probe],[])[0].active,false)
  assert.equal(rearTurretSummary([probe,baseline],[pair])[0].active,true)
  reads[0].reads=0
  assert.equal(rearTurretSummary([probe,baseline],[pair])[0].active,false)
})

test('T463 localizes the 17 rotated differences before the first birth',()=>{
  const events=compareEvents(job,ref,markers(true,true))
  assert.equal(events.different,17)
  const {first,byStage}=events
  assert.deepEqual([first.row,first.tick,first.field,first.id,first.path,first.input.phase],[25,8,'z','ura0104',[0,5,17],9])
  assert.deepEqual([byStage.point.different,byStage.launch.different,byStage.birth.different],[15,1,1])
  for(const stage of ['launch','birth']){
    const d=byStage[stage].first
    assert.deepEqual([d.tick,d.slot,d.field,d.input.serial,d.input.before.phase],[11,57,'z',1,18])
    assert(d.candidate.includes('108.52812957763672'))
  }
  assert.deepEqual(activation({job,events},true).filter(r=>r.state==='different').map(r=>r.mechanic),['attachment','weapons'])
})

test('T463 reports missing and reordered candidate events and withholds unsupported credit',()=>{
  for(const [i,action] of [[25,'swap'],[46,'selector'],[52,'ordinal'],[54,'missing'],[54,'empty']]){
    const rows=structuredClone(ref)
    if(action==='swap')[rows[i],rows[i+1]]=[rows[i+1],rows[i]]
    if(action==='selector')rows[i].marker=rows[i].marker.replace(job.selector,'Front_Down_Turret_Muzzle')
    if(action==='ordinal')rows[i].marker=rows[i].marker.replace('before|1','before|2')
    if(action==='missing')rows.splice(i,1)
    if(action==='empty')rows[i].marker='empty|1'
    const events=compareEvents(job,ref,rows)
    assert.equal(events.first.row,i+1)
    assert.equal(activation({job,events},true).find(r=>r.mechanic==='weapons').state,'unobserved')
    if(['swap','ordinal','missing'].includes(action))assert.throws(()=>compareEvents(job,rows,ref))
  }
  assert.throws(()=>compareEvents(job,ref,ref.slice(0,-1)))
})

test('T463 separates rider state from membership, motion and target health',()=>{
  const rows=structuredClone(clean)
  const row=rows.find(r=>r.tick==='70')
  row.marker=row.marker.replace('true|true','true|false')
  const events=compareEvents(ordinary.job,clean,rows)
  for(const d of [events.first,commonDifference(ordinary.job,rows,ref)])
    assert.deepEqual([d.field,d.id,d.entity],['attached','ual0303','2'])
  assert.deepEqual(activation({job:ordinary.job,events}).filter(r=>r.state==='different').map(r=>[r.id,r.mechanic]),
    [['ual0303','rider']])
})
