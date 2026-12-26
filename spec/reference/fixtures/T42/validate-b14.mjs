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
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,'b14-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)

const [base]=rows('T35/a14-playback')
const [trial]=rows('T35/a14-trial')
assert.equal(base.case,'A14')
assert.equal(base.recording_sha256,'35467147210087141dfba7d9fc073c66bcb8da19fc7f0f12531ea7848bc435c9')
assert.equal(base.manifest_sha256,'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7')
const donor='7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f'
values('inputs','case recording_sha256 base_sha256 donor_sha256 overlay_files',[['B14',base.recording_sha256,base.manifest_sha256,donor,10]])
assert.deepEqual([trial.live_states,trial.reports,base.states,base.checks,base.game_end],['17924','359','17926','359','17923'])
const roles=['overlay','observer','plain']
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside old_emitter_errors slider_errors emitter_errors trail_errors mesh_warnings ai_warnings warnings',[
  ['original',5334,17926,359,17923,'True',0,'False',359,0,'-',0,'-','-',137,5,0,0,8,1,238],
  ...roles.map(role=>[role,5334,17758,356,17755,'True',1,'False',359,63,14650,3,17800,17900,0,5,1,1,5,1,168]),
])
const intervals=[]
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',base.states]]){
    intervals.push([role,source,17758,3116,14642,count-17758,0,356,63,14650,3,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',17758,0,'-',0,0,356,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)
values('observed','case rows errors invalid ordinary_misses',[['B14',3425405,7,0,1224]])
const model=id=>'/units/'+id+'/'+id+'_lod0.scm'
const prior=rows('T35/a14-requests')
assert.equal(prior.length,7)
const early=[0,783,522,291,172,160,2]
values('prior','unit selector hits errors reference_index',prior.map((r,i)=>{
  const table=r.unit==='uel0205'?'T35/model-queries':'T35/a14-model-queries'
  const found=rows(table).filter(q=>q.model===model(r.unit)&&q.selector===r.selector)
  assert.equal(found.length,1)
  assert.equal(found[0].status,'hit')
  return [r.unit,r.selector,early[i],i===0?5:0,found[0].index]
}))
const expectedReads=[]
for(const unit of ['uel0205','ura0203','drl0204','xsb3202','xss0202','url0202']){
  const original=unit!=='ura0203'
  const provider=['uel0205','ura0203'].includes(unit)?'sim-11':'sim-18'
  expectedReads.push(['original',model(unit),original?'sim-11':'-',original?1:0])
  for(const role of roles)expectedReads.push([role,model(unit),provider,1])
}
values('reads','role model source reads',expectedReads)
values('logged','role api selector unit calls',roles.flatMap(role=>[
  [role,'CreateSlider','Turret_Recoil_Left','-',5],
  [role,'CreateAttachedEmitter','Turret_Muzzle_03','-',1],
  [role,'CreateTrail','Exhaust_Left','ura0203',1],
]))

const requests=[]
for(const [source,unit,selector,index,calls,api,negative] of [
  ['T35/','uel0205','Turret_Recoil_Left','3',5,'CreateSlider','sim-11'],
  ['T42/a11-','ura0203','Exhaust_Left','5',1,'CreateTrail','sim-15'],
  ['T42/b11-','drl0204','Turret_Muzzle_03','20',1,'CreateAttachedEmitter','overlay'],
]){
  const path=model(unit)
  const [owner,...others]=rows('T06/actors').filter(r=>r.model===path)
  const test=owner.test
  assert.deepEqual([owner.unit,others.length],[unit,0])
  const old=rows(source+'requests').find(r=>r.model===path&&r.selector===selector)
  const slider=api==='CreateSlider'
  const key=[unit,slider?'-':unit,path,'cfunc_'+api+'L','2',slider?'actor':'extended','string',selector,'error']
  assert.deepEqual(Object.values(old).slice(1,10),key)
  assert.equal(old.control,test)
  requests.push(['B14',...key,calls,test])
  const query=rows(source+'model-queries').find(r=>r.model===path&&r.selector===selector)
  assert.deepEqual(Object.values(query),[path,'cfunc_EntityIsValidBoneL','2','test','string',selector,index,'hit',test])
  const pin=rows('T06/runs').find(r=>r.test===test).replay_sha256
  const controls=rows(source+'controls')
  const lookups=negative==='overlay'?rows(source+'validity').filter(r=>r.model===path&&r.selector===selector):controls
  assert.equal(controls.length,4)
  assert.equal(lookups.length,4)
  for(const provider of [negative,'reference'])for(const observer of ['false','true']){
    const arm=r=>r.provider===provider&&r.observer===observer
    const result=controls.find(arm),lookup=lookups.find(arm)
    assert.deepEqual([result.test,result.recording_sha256,result.states,result.checks],[test,pin,'61','2'])
    assert.equal(lookup.model_reads,'1')
    assert.equal(lookup.validity,observer==='true'?String(provider==='reference'):'-')
  }
}
values('requests','case unit reported model api arg rule kind selector status calls control',requests)
console.log('T42 B14 verified the overlay, seven errors, prior hits and all three existing controls.')
