import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
function rows(name,dir=import.meta.dirname){
  const [header,...data]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  assert.equal(keys.length,new Set(keys).size)
  return data.map(line=>{
    const fields=line.split('\t')
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const values=(name,expected)=>assert.deepEqual(rows(name).map(Object.values),expected.map(r=>r.map(String)))
const [base]=rows('T35/playback',fixtures)
const [trial]=rows('T35/trial',fixtures)
const unit='uel0205',model='/units/uel0205/uel0205_lod0.scm',test='final1'
const selector='Turret_Muzzle_Right'
assert.equal(base.case,'A02')
assert.equal(base.recording_sha256,'72dfe5998a4eeabd02e31f66369663ba49260819d6f222b87dd9f57cc5df8852')
assert.equal(base.manifest_sha256,'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7')
const donor='1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701'
values('inputs',[[base.case,base.recording_sha256,base.manifest_sha256,donor,5]])
assert.equal(trial.live_states,'15612')
assert.equal(trial.reports,'313')
const old=rows('T35/model-queries',fixtures).find(r=>r.model===model&&r.selector==='Turret_Recoil_Left')
assert.equal(old.index,'3')
assert.equal(old.status,'hit')
const roles=['overlay','observer','plain']
values('playback',[
  ['original',5334,15614,313,15611,'True',0,'False',313,0,'-',2,0,100],
  ...roles.map(role=>[role,5334,15614,313,15611,'True',1,'False',313,1,9300,0,2,101]),
])
const intervals=[]
for(const role of roles){
  intervals.push([role,'server',15612,14,9293,0,2,313,1,9300,0,0])
  intervals.push([role,'reader',15614,14,9293,0,0,313,1,9300,0,0])
  if(role!=='overlay')intervals.push([role,'overlay',15614,0,'-',0,0,313,0,'-',0,0])
}
values('intervals',intervals)
values('reads',[['original',model,'sim-11',1],...roles.map(role=>[role,model,'sim-16',1])])
values('observed',[[base.case,2867503,2,0,1168,2,old.index]])
values('requests',[[base.case,unit,unit,model,'cfunc_CreateAttachedEmitterL',2,'extended','string',selector,'error',2,test]])
const owner=rows('T06/actors',fixtures).filter(r=>r.model===model)
assert.equal(owner.length,1)
assert.equal(owner[0].unit,unit)
assert.equal(owner[0].test,test)
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const limit=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(limit.provider,'units.scd')
assert.equal(limit.bone_count,'10')
const prior=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32','T35']
const tables=[...prior.map(k=>k+'/model-queries'),...['a06','a09','a10','a11'].map(k=>'T35/'+k+'-model-queries')]
const index='9'
assert(+index>=0&&+index<+limit.bone_count)
for(const table of tables){
  const named=rows(table,fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!named.some(r=>r.selector===selector||r.index===index),'prior query or slot collision')
}
assert.deepEqual(rows('model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:'hit',tests:test,
}])
values('targets',[[test,unit,model,1,selector,index,'-']])
values('counts',[[test,unit,model,1]])
values('runs',[[test,1,1,61,2,5,50]])
const arms=[]
for(const provider of ['overlay','reference']){
  const ref=provider==='reference'
  for(const observer of [false,true]){
    arms.push([test,provider,observer,control.replay_sha256,5334,61,2,2,1,ref?7:8,ref?0:1,'False',observer?ref:'-'])
  }
}
values('controls',arms)
console.log('T41 verified A02 overlay playback, both emitter failures, and the final1 validity result.')
