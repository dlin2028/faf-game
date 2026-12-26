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

const code='B14'
const mounts=[["/units/dra0202/dra0202_lod0.scm","a57a74008f8cf8ab639367e257f1045939fe7af5951300fbade11754fc4182a1",0,0,0],
  ["/units/dra0202/dra0202_lod1.scm","48e21b9c0a9365bf40d61b7db696f03bcf51b8332224a82e4738c01335d21a39",0,0,0],
  ["/units/drl0204/drl0204_lod0.scm","3cee38f470225d31999bf1304149052b5a849f4581499dc6cad3c1ad3001ccd0",0,0,0],
  ["/units/uaa0204/uaa0204_lod0.scm","fd04ec05b566e07314df71561f73c3cbb788d637d9b990ed8a30fb2eda5636dd",0,0,0],
  ["/units/xsa0203/xsa0203_lod0.scm","7291ad09ed7a5ef5ba4ee6ee91604b16cbb29983907bafea44966b31ba683294",0,0,0],
  ["/units/xsa0203/xsa0203_lod1.scm","813e147c0d102e86dba87046656c91ea1543622b871cc6f8a9b0639d642990dd",0,0,0],
  ["/units/url0202/url0202_lod0.scm","e65a32c23757d00c07c61cbbf55c51172d8507b2928751f85e0753eba9c498db",0,0,0],
  ["/units/xsb3202/xsb3202_lod0.scm","86423fce03dc6790ec38d0bc87fc075c660c8a1f21b3062cfdbba3a13f4d9348",0,0,0],
  ["/units/xsb3202/xsb3202_lod1.scm","f38c2f63fa600dc08a18841ecaf8d0bb30231136dd9cabe77833cf106ed26be9",0,0,0],
  ["/units/xss0202/xss0202_lod0.scm","32bd54f6e0ee43804d41efd73fde4125ad0ecb51cb265afb32d042557510f811",0,0,0],
  ["/units/uel0205/uel0205_lod0.scm","1fe60eac9268d6236040fd1846f540f4a53409f13c61059c18c8d1b4afe5682e",1,1,1],
  ["/units/uel0205/uel0205_lod1.scm","047bef296329d16a550a558a9dcebcebaf8759846227f4d48e1d3ce2a1556d06",0,0,0],
  ["/units/xaa0202/xaa0202_lod0.scm","2e6b0b9af0a68732705d630aa1b01f6830b0f4ab67af85efc17d0b90e7b0765f",0,0,0],
  ["/units/ura0203/ura0203_lod0.scm","95f57da5d8dc6d41901d8e175f7ccc55bae7e5044e669545139f913a4013763e",0,0,0],
  ["/units/uea0304/uea0304_lod0.scm","7e42a8247011dd9d4d0279677dc764d7050864aaa3b9a9ce4ff52e6da0e81805",0,0,0],
  ["/units/xsa0204/xsa0204_lod0.scm","dca5cd576283d33824e21dc8842d1885141d32ef83aea2774fe12a3cd5a9e440",0,0,0]]
const [initial]=rows('T35/a14-playback')
const [trial]=rows('T35/a14-trial')
const [previous]=rows('T42/b14-inputs')
assert.deepEqual([initial.case,initial.recording_sha256,initial.manifest_sha256],[
  'A14','35467147210087141dfba7d9fc073c66bcb8da19fc7f0f12531ea7848bc435c9',
  '4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
])
assert.equal(previous.recording_sha256,initial.recording_sha256)
assert.equal(previous.base_sha256,initial.manifest_sha256)
assert.notEqual(previous.donor_sha256,provider)
assert.deepEqual([trial.live_states,trial.reports,initial.states,initial.checks,initial.game_end],['17924','359','17926','359','17923'])
const profile='1044ce82e222219820c0c09416374c46abcfc9df411089a1f231a02ec7bbb2ff'
values('inputs','case recording_sha256 base_sha256 donor_sha256 profile_sha256 match_sha256 overlay_files',[
  [code,initial.recording_sha256,initial.manifest_sha256,provider,profile,match,16],
])
values('mounts','model donor_sha256 overlay_reads observer_reads plain_reads',mounts)
const roles=['overlay','observer','plain']
const intervals=[]
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',initial.states]]){
    intervals.push([role,source,15734,6379,9355,count-15734,0,315,127,9400,44,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',15734,0,'-',0,0,315,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside left_errors right_errors emitter_errors warnings',[
  ['original',5334,17926,359,17923,'True',0,'False',359,0,'-',0,'-','-',5,0,137,238],
  ...roles.map(role=>[role,5334,15734,315,15731,'True',1,'False',359,127,9400,44,15750,17900,0,1,0,200]),
])
values('warnings','role selector checksum ai_fault missing_mesh discarded preferences location other startup total',[
  ['original',142,0,1,8,69,1,4,13,0,238],
  ...roles.map(role=>[role,1,127,1,0,55,1,3,12,0,200]),
])
values('observed','case rows errors invalid ordinary_misses',[[code,2786709,1,0,1101]])
values('logged','role api selector unit calls error_order',roles.map(role=>[role,'CreateSlider','Turret_Recoil_Right','-',1,1]))
const path=model('uel0205')
const donor=mounts.find(r=>r[0]===path)
assert.equal(donor[1],rows('T45/b02-mounts').find(r=>r.model===path).donor_sha256)
assert.equal(mounts.filter(r=>r[2]>0).length,1)
const models=verifyHistory({
  'uel0205 Turret_Recoil_Left':[1,0],
  'uel0205 Turret_Muzzle_Right':[4,0],
})
const reads=[]
for(const name of models){
  const original=name!==model('ura0203')
  reads.push(['original',name,original?'sim-11':'-',original?1:0])
  for(const role of roles)reads.push([role,name,name===path?'sim-20':'-',name===path?1:0])
}
values('reads','role model source reads',reads)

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
