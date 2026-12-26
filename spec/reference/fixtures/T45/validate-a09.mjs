import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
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
function values(name,keys,expected){
  assert.deepEqual(read(import.meta.dirname,'a09-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)
}

const pin='07ed87e57a09a7f0f2dd8a46e07f5960d08294c505987f21c86b731a54b69a5e'
const manifest='db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56'
const field=read(fixtures,'../../atlas/catalog').find(r=>r[0]==='A09')
assert.deepEqual([field[2],field[5]],['lacuna_basin','8'])
assert.equal(rows('T02/registry').length,5334)
values('trial','case field players seed focus live_states live_checks reports missing_reports same_beat_reports reader_tail failed server_warnings server_slider_errors',[
  ['A09',field[2],field[5],4165,-1,13276,266,266,0,8,2,false,98,1],
])
const roles=['reader','observer','t16-plain']
values('playback','case role recording_sha256 manifest_sha256 registry states checks game_end mismatches model_reads slider_errors warnings',
  roles.map(role=>['A09',role,pin,manifest,5334,13278,266,13275,0,1,1,99]))
values('warnings','role selector discarded preferences location other startup total',[
  ['server',1,70,1,3,23,0,98],
  ...roles.map(role=>[role,1,70,1,3,24,0,99]),
])
values('observed','case rows errors invalid ordinary_misses',[['A09',2654804,1,0,1179]])
const unit='uel0205',model='/units/uel0205/uel0205_lod0.scm',selector='Turret_Recoil_Right',test='final1'
const owners=rows('T06/actors').filter(r=>r.model===model)
assert.deepEqual(owners.map(r=>[r.unit,r.test]),[[unit,test]])
values('requests','case unit reported model api arg rule kind selector status calls control',[
  ['A09',unit,'-',model,'cfunc_CreateSliderL',2,'actor','string',selector,'error',1,test],
])
const control=rows('T06/runs').find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const limit=rows('../model-limits').find(r=>r.vpath===model)
assert.equal(limit.provider,'units.scd')
assert.equal(limit.bone_count,'10')
const index='4'
assert(+index>=0&&+index<+limit.bone_count)
const prior=readdirSync(fixtures).filter(n=>/^T\d\d$/.test(n)&&+n.slice(1)<45).flatMap(n=>
  readdirSync(join(fixtures,n)).filter(f=>f.endsWith('model-queries.tsv')).map(f=>n+'/'+f.slice(0,-4)))
for(const name of ['T35/model-queries','T41/model-queries','T42/c11-model-queries'])assert(prior.includes(name))
for(const name of prior){
  const calls=rows(name).filter(r=>r.model===model&&r.kind==='string')
  assert(!calls.some(r=>r.selector===selector||r.index===index),name)
}
values('model-queries','model api arg rule kind selector index status tests',[
  [model,'cfunc_EntityIsValidBoneL',2,'test','string',selector,index,'hit',test],
])
values('targets','test unit model order selector index prior',[[test,unit,model,1,selector,index,'-']])
values('counts','test unit model count',[[test,unit,model,1]])
values('runs','test units slots states checks first_state_difference first_check_difference',[[test,1,1,61,2,5,50]])
const arms=[]
for(const provider of ['sim-19','reference']){
  const ref=provider==='reference'
  for(const observer of [false,true]){
    arms.push([test,provider,observer,control.replay_sha256,5334,61,2,2,1,ref?7:8,ref?0:1,'False',observer?ref:'-'])
  }
}
values('controls','test provider observer recording_sha256 registry states checks reports model_reads warnings mismatches ended validity',arms)
console.log('T45 A09 verified the fresh recording, anonymous slider attribution and both final1 controls.')
