import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const read=(dir,name)=>readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/).map(r=>r.split('\t'))
function rows(name){
  const [keys,...data]=read(fixtures,name)
  assert.equal(keys.length,new Set(keys).size)
  return data.map(fields=>{
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,code.toLowerCase()+'-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)
const provider='090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965'
const match='7633fc87f18545f273d26985955910df1121d1613725f3a86a042710492bdf0f'
const model=id=>'/units/'+id+'/'+id+'_lod0.scm'

function verifyHistory(counts){
  const history=new Map()
  for(const source of ['T35/a14','T42/b14','T42/c14']){
    for(const r of rows(source+'-requests')){
      const key=[r.model,r.api,r.arg,r.rule,r.kind,r.selector].join(' ')
      assert.equal(r.status,'error')
      if(!history.has(key))history.set(key,{r,prior:[],calls:[]})
      const item=history.get(key)
      item.prior.push(source.slice(0,3)+'/'+r.case)
      item.calls.push(r.calls)
    }
  }
  assert.equal(history.size,10)
  const tables=['T35/','T35/a14-','T41/','T42/a11-','T42/b11-'].map(p=>p+'model-queries')
  const previous=tables.flatMap(name=>rows(name).map(r=>({...r,table:name+'.tsv'})))
  const observations=[...history.values()].map(({r,prior,calls})=>{
    const q=previous.find(q=>q.model===r.model&&q.selector===r.selector)
    assert.equal(q.status,'hit')
    const [hits,errors]=counts[r.unit+' '+r.selector]||[0,0]
    return [r.unit,r.model,r.api,r.selector,prior.join(','),calls.join(','),q.table,q.index,hits,errors]
  })
  values('earlier','unit model api selector histories previous_errors source index hits errors',observations)
  return [...new Set(observations.map(r=>r[1]))]
}

const code='A14'
const pin='228034c068d44e282b057238eb7eece5a1756530ce33a46b099af3536598253d'
const field=read(fixtures,'../../atlas/catalog').find(r=>r[0]===code)
assert.deepEqual([field[2],field[5]],['whelk_shoals','8'])
assert.notEqual(rows('T42/c14-playback')[0].recording_sha256,pin)
assert.equal(rows('T02/registry').length,5334)
values('trial','case field players seed focus live_states live_checks reports missing_reports first_missing last_report same_beat_reports reader_tail failed server_warnings server_slider_errors',[
  [code,field[2],field[5],4165,-1,14852,298,297,1,14850,14800,8,2,true,58,1],
])
values('reports','beat server_check reader_check observed_check plain_check recorded_report',[
  [14850,'present','equal','equal','equal','absent'],
])
const roles=['reader','observer','t16-plain']
const path=model('uel0205')
const modelPin='1fe60eac9268d6236040fd1846f540f4a53409f13c61059c18c8d1b4afe5682e'
assert.equal(rows('T45/b02-mounts').find(r=>r.model===path).donor_sha256,modelPin)
values('inputs','case match_sha256 init_sha256 model_sha256',[
  [code,match,'3ef0680ee6428fcf6b6d710af368e10ee95ffadd8974d45aa3d9261f81129cba',modelPin],
])
values('playback','case role recording_sha256 manifest_sha256 registry states checks game_end mismatches model_reads slider_errors warnings exit ended crash',
  roles.map(role=>[code,role,pin,provider,5334,14854,298,14851,0,1,1,60,0,true,false]))
values('warnings','role selector discarded preferences location ai_fault other startup total',[
  ['server',1,43,1,4,1,8,0,58],
  ...roles.map(role=>[role,1,43,1,4,1,10,0,60]),
])
values('observed','case rows errors invalid ordinary_misses',[[code,2406892,1,0,1002]])
const models=verifyHistory({
  'uel0205 Turret_Recoil_Left':[1,0],
  'xsb3202 XSB3102':[6,0],
  'xss0202 Projectile01':[94,0],
  'xss0202 Right_Turret01_Muzzle02':[75,0],
  'xss0202 Left_Turret01_Muzzle02':[5,0],
  'drl0204 Turret_Muzzle_02':[4,0],
  'drl0204 Turret_Muzzle_03':[4,0],
  'uel0205 Turret_Muzzle_Right':[4,0],
})
values('reads','model reader_reads observer_reads plain_reads',models.map(p=>{
  const count=[model('url0202'),model('ura0203')].includes(p)?0:1
  return [p,count,count,count]
}))

const id='uel0205',selector='Turret_Recoil_Right',test='final1'
const owner=rows('T06/actors').filter(r=>r.model===path)
assert.deepEqual(owner.map(r=>[r.unit,r.test]),[[id,test]])
const old=rows('T45/a09-requests')
const call=[id,'-',path,'cfunc_CreateSliderL','2','actor','string',selector,'error','1',test]
assert.deepEqual(old.map(Object.values),[['A09',...call]])
values('requests','case unit reported model api arg rule kind selector status calls control',[[code,...call]])
assert.deepEqual(rows('T45/a09-model-queries').map(Object.values),[
  [path,'cfunc_EntityIsValidBoneL','2','test','string',selector,'4','hit',test],
])
const replay=rows('T06/runs').find(r=>r.test===test).replay_sha256
const controls=rows('T45/a09-controls')
assert.equal(controls.length,4)
for(const source of ['sim-19','reference'])for(const observer of ['false','true']){
  const arm=controls.find(r=>r.provider===source&&r.observer===observer)
  assert.deepEqual([arm.test,arm.recording_sha256,arm.states,arm.checks,arm.model_reads],[test,replay,'61','2','1'])
  assert.equal(arm.validity,observer==='true'?String(source==='reference'):'-')
}
values('prior','case unit model selector control source source_case index status',[
  [code,id,path,selector,test,'T45/a09-model-queries.tsv','A09',4,'hit'],
])
console.log('T48',code,'verified playback, coverage, prior calls and the shared T45 reference result.')
