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
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,'b11-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)

const [base]=rows('T35/a11-playback')
const [trial]=rows('T35/a11-trial')
assert.equal(base.case,'A11')
assert.equal(base.recording_sha256,'0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4')
assert.equal(base.manifest_sha256,'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7')
const donor='7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f'
values('inputs','case recording_sha256 base_sha256 donor_sha256 overlay_files',[['B11',base.recording_sha256,base.manifest_sha256,donor,10]])
assert.deepEqual([trial.live_states,trial.reports,base.states,base.checks,base.game_end],['16560','332','16562','332','16559'])
const roles=['overlay','observer','plain']
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside old_emitter_errors old_trail_errors emitter_errors trail_errors mesh_warnings warnings',[
  ['original',5334,16562,332,16559,'True',0,'False',332,0,'-',0,'-','-',1,4,0,0,160,270],
  ...roles.map(role=>[role,5334,16318,327,16315,'True',1,'False',332,27,15000,5,16350,16550,0,0,1,1,161,290]),
])
const intervals=[]
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',base.states]]){
    intervals.push([role,source,16318,1366,14952,count-16318,0,327,27,15000,5,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',16318,0,'-',0,0,327,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)
values('observed','case rows errors invalid ordinary_misses',[['B11',2793913,2,0,998]])
const path=unit=>'/units/'+unit+'/'+unit+'_lod0.scm'
const test='final3'
const trail='dra0202',emitter='drl0204'
const pairs=[[trail,'B04','CreateTrail'],[emitter,'Turret_Muzzle_03','CreateAttachedEmitter']]
const reads=[],hits=[]
const prior=rows('T35/a11-requests')
for(const [unit,selector,calls,count,index] of [
  [trail,'B02',1,1,'4'],
  [emitter,'Turret_Muzzle_02',1,2,'21'],
  ['xsa0203','B01',2,2,'1'],
  ['uaa0204','Contrail_R',1,0,'3'],
]){
  const model=path(unit)
  const [owner,...rest]=rows('T06/actors').filter(r=>r.model===model)
  const old=rows('T35/a11-model-queries').find(r=>r.model===model&&r.selector===selector)
  const call=prior.find(r=>r.model===model&&r.selector===selector)
  assert.deepEqual([owner.unit,owner.test,rest.length],[unit,call.control,0])
  assert.deepEqual([old.index,old.status,old.tests],[index,'hit',call.control])
  assert.deepEqual([call.unit,call.calls,call.status],[unit,String(calls),'error'])
  if(unit===trail||unit===emitter)assert.equal(owner.test,test)
  hits.push([unit,selector,count,index])
  reads.push(['original',model,'sim-11',1],...roles.map(role=>[role,model,'sim-18',1]))
}
values('prior','unit selector hits index',hits)
values('reads','role model source reads',reads)
values('requests','case unit reported model api arg rule kind selector status calls control',pairs.map(([unit,selector,api])=>
  ['B11',unit,unit,path(unit),'cfunc_'+api+'L',2,'extended','string',selector,'error',1,test]))
values('logged','role api selector unit',roles.flatMap(role=>[
  [role,'CreateAttachedEmitter','Turret_Muzzle_03','-'],
  [role,'CreateTrail','B04',trail],
]))

const pin=rows('T06/runs').find(r=>r.test===test).replay_sha256
assert.equal(pin,'290de68ec5172e11330c92ec1ebe62072df6a635d74ebdfe12e6b195cc06df69')
const priorTests=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32','T35','T41']
const tables=[...priorTests.map(k=>k+'/model-queries'),...['a06','a09','a10','a11','a14'].map(k=>'T35/'+k+'-model-queries'),...['a06','a09','a10'].map(k=>'T41/'+k+'-model-queries')]
const named=tables.flatMap(k=>rows(k)).filter(r=>r.kind==='string')
const slots={[trail]:2,[emitter]:20}
const queries=[]
for(const [unit,selector] of pairs){
  const model=path(unit),index=slots[unit]
  const [limit,...rest]=rows('../model-limits').filter(r=>r.vpath===model)
  assert.deepEqual([rest.length,limit.provider],[0,'units.scd'])
  assert(index>=0&&index<+limit.bone_count)
  assert(!named.some(r=>r.model===model&&(r.selector===selector||r.index===String(index))))
  queries.push([model,'cfunc_EntityIsValidBoneL',2,'test','string',selector,index,'hit',test])
}
values('model-queries','model api arg rule kind selector index status tests',queries)
const targets=[...pairs].reverse()
values('counts','test unit model count',targets.map(([id])=>[test,id,path(id),1]))
values('targets','test unit model order selector index prior',targets.map(([id,name])=>[test,id,path(id),1,name,slots[id],'-']))
values('coverage','test reports first_missing beat_50_prior_advances',[[test,1,50,'-']])
values('runs','test units slots states checks first_state_difference first_check_difference',[[test,2,2,61,2,1,50]])
const controls=[],validity=[]
for(const provider of ['overlay','reference'])for(const observer of [false,true]){
  controls.push([test,provider,observer,pin,5334,61,2,7,0,'False'])
  for(const [id,selector] of pairs)validity.push([test,provider,observer,id,path(id),1,selector,observer?provider==='reference':'-'])
}
values('controls','test provider observer recording_sha256 registry states checks warnings mismatches ended',controls)
values('validity','test provider observer unit model model_reads selector validity',validity)
console.log('T42 B11 verified historical coverage, both failures, prior calls and final3 results.')
