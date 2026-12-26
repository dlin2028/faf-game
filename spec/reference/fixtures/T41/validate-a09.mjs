import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const a06=process.argv[3]||import.meta.dirname
const read=(dir,name)=>readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/).map(r=>r.split('\t'))
function rows(name,dir=fixtures){
  const [keys,...data]=read(dir,name)
  assert.equal(keys.length,new Set(keys).size)
  return data.map(fields=>{
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,'a09-'+name),[keys.split(' '),...expected.map(r=>r.map(String))])
const [base]=rows('T35/a09-playback')
const [trial]=rows('T35/a09-trial')
assert.equal(base.case,'A09')
assert.equal(base.recording_sha256,'23742d65b71e26d56654b2561a0091b5bf06917fc738534b3abf5aa012e779ea')
assert.equal(base.manifest_sha256,'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7')
const donor='1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701'
values('inputs','case recording_sha256 base_sha256 donor_sha256 overlay_files',[[base.case,base.recording_sha256,base.manifest_sha256,donor,5]])
assert.deepEqual([trial.live_states,trial.reports,base.states,base.checks,base.game_end],['13536','271','13538','271','13535'])
const roles=['overlay','observer','plain']
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside old_emitter_errors old_trail_errors emitter_errors trail_errors warnings',[
  ['original',5334,13538,271,13535,'True',0,'False',271,0,'-',0,'-','-',1,3,0,0,44],
  ...roles.map(role=>[role,5334,13286,266,13283,'True',1,'False',271,35,11550,5,13300,13500,0,0,1,2,75]),
])
const intervals=[]
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',base.states]]){
    intervals.push([role,source,13286,1753,11533,count-13286,0,266,35,11550,5,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',13286,0,'-',0,0,266,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)
values('observed','case rows errors invalid ordinary_misses',[[base.case,2826036,3,0,1146]])
const unit='ueb2304',model='/units/ueb2304/ueb2304_lod0.scm',test='final1'
const selector='Turret_Muzzle_Right01',other='/units/xaa0202/xaa0202_lod0.scm'
const prior=rows('T35/a09-requests')
const reads=[],hits=[]
for(const [path,id,control,origin,name,index,count] of [
  [model,unit,test,'a09','Turret_Muzzle_Left01','6',1],
  [other,'xaa0202','final2','a06','Contrail_Left','14',3],
]){
  const [owner,...rest]=rows('T06/actors').filter(r=>r.model===path)
  assert.deepEqual([owner.unit,owner.test,rest.length],[id,control,0])
  const old=rows('T35/'+origin+'-model-queries').find(r=>r.model===path&&r.selector===name)
  assert.deepEqual([old.index,old.status,old.tests],[index,'hit',control])
  const call=prior.find(r=>r.model===path&&r.selector===name)
  assert.deepEqual([call.unit,call.calls,call.status],[id,String(count),'error'])
  hits.push([id,name,2,index])
  reads.push(['original',path,'sim-11',count],...roles.map(role=>[role,path,'sim-16',count]))
}
values('reads','role model source reads',reads)
values('prior','unit selector hits index',hits)
const trial06=rows('a06-inputs',a06)[0]
assert.deepEqual([trial06.case,trial06.base_sha256,trial06.donor_sha256,trial06.overlay_files],['A06',base.manifest_sha256,donor,'5'])
const trail=rows('a06-requests',a06).find(r=>r.model===other)
assert.deepEqual(Object.values(trail),['A06','xaa0202','xaa0202',other,'cfunc_CreateTrailL','2','extended','string','Contrail_Right','error','1','final2'])
values('requests','case unit reported model api arg rule kind selector status calls control',[
  [base.case,unit,unit,model,'cfunc_CreateAttachedEmitterL',2,'extended','string',selector,'error',1,test],
  [base.case,...Object.values(trail).slice(1,10),2,trail.control],
])
const query=(path,name,slot,control)=>[path,'cfunc_EntityIsValidBoneL','2','test','string',name,slot,'hit',control]
assert.deepEqual(rows('a06-model-queries',a06).map(Object.values),[query(other,trail.selector,'15','final2')])
const control=rows('T06/runs').find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const limit=rows('../model-limits').find(r=>r.vpath===model)
assert.equal(limit.provider,'units.scd')
assert.equal(limit.bone_count,'10')
const priorTests=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32','T35']
const tables=[...priorTests.map(k=>k+'/model-queries'),...['a06','a09','a10','a11'].map(k=>'T35/'+k+'-model-queries')]
const index='9'
assert(+index>=0&&+index<+limit.bone_count)
for(const table of tables){
  const named=rows(table).filter(r=>r.model===model&&r.kind==='string')
  assert(!named.some(r=>r.selector===selector||r.index===index),'prior query or slot collision')
}
values('model-queries','model api arg rule kind selector index status tests',[query(model,selector,index,test)])
values('targets','test unit model order selector index prior',[[test,unit,model,1,selector,index,'-']])
values('counts','test unit model count',[[test,unit,model,1]])
values('runs','test units slots states checks first_state_difference first_check_difference',[[test,1,1,61,2,5,50]])
const arms=[]
for(const provider of ['overlay','reference']){
  const ref=provider==='reference'
  for(const observer of [false,true]){
    arms.push([test,provider,observer,control.replay_sha256,5334,61,2,2,1,ref?7:8,ref?0:1,'False',observer?ref:'-'])
  }
}
values('controls','test provider observer recording_sha256 registry states checks reports model_reads warnings mismatches ended validity',arms)
console.log('T41 A09 verified the overlay interval, three failures, the final1 result and the shared A06 trail request.')
