import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const read=(dir,name)=>readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/).map(r=>r.split('\t'))
function rows(name){
  const [keys,...data]=name.startsWith('T45/')?read(import.meta.dirname,name.slice(4)):read(fixtures,name)
  assert.equal(keys.length,new Set(keys).size)
  return data.map(fields=>{
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,'b02-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)
const [recording]=rows('T35/playback')
const [trial]=rows('T35/trial')
assert.equal(recording.case,'A02')
assert.equal(recording.recording_sha256,'72dfe5998a4eeabd02e31f66369663ba49260819d6f222b87dd9f57cc5df8852')
assert.equal(recording.manifest_sha256,'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7')
const donor='db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56'
const profile='52e29308be04403e5ba735a2af17da30b599328f61a4d8fe85aa420d2bb7d59e'
assert.equal(rows('T45/a09-playback')[0].manifest_sha256,donor)
values('inputs','case recording_sha256 base_sha256 donor_sha256 profile_sha256 overlay_files',[
  ['B02',recording.recording_sha256,recording.manifest_sha256,donor,profile,6],
])
const model=(id,lod=0)=>'/units/'+id+'/'+id+'_lod'+lod+'.scm'
const mounts=[
  ['uel0205',0,'1fe60eac9268d6236040fd1846f540f4a53409f13c61059c18c8d1b4afe5682e',1],
  ['uel0205',1,'047bef296329d16a550a558a9dcebcebaf8759846227f4d48e1d3ce2a1556d06',0],
  ['xaa0202',0,'2e6b0b9af0a68732705d630aa1b01f6830b0f4ab67af85efc17d0b90e7b0765f',1],
  ['ueb2304',0,'c47cebf0a98058ca1b89e3844ee10e90aa4609adc5cf9c6f10cece91a6a9dd3c',1],
  ['xsb2104',0,'7b10ff30b0e55ac690281558da15c3512cd0aa90b754710864d520b7b28563b1',0],
  ['ues0202',0,'64f779a024057a614926257d343cf93176634803b15d15916e49452cfc1a68c0',0],
]
values('mounts','model donor_sha256 overlay_reads observer_reads plain_reads',
  mounts.map(([id,lod,digest,count])=>[model(id,lod),digest,count,count,count]))
assert.deepEqual([trial.live_states,trial.reports,recording.states,recording.checks,recording.game_end],['15612','313','15614','313','15611'])
const roles=['overlay','observer','plain']
const intervals=[]
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',recording.states]]){
    intervals.push([role,source,15190,5897,9293,count-15190,0,304,118,9300,9,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',15190,0,'-',0,0,304,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside left_errors right_errors emitter_errors trail_errors warnings',[
  ['original',5334,15614,313,15611,'True',0,'False',313,0,'-',0,'-','-',2,0,0,0,100],
  ...roles.map(role=>[role,5334,15190,304,15187,'True',1,'False',313,118,9300,9,15200,15600,0,2,1,2,218]),
])
values('warnings','role selector checksum ai_fault discarded preferences location other startup total',[
  ['original',2,0,0,61,1,3,33,0,100],
  ...roles.map(role=>[role,5,118,0,64,1,3,27,0,218]),
])
values('observed','case rows errors invalid ordinary_misses',[['B02',2882211,5,0,1121]])
const requests=[],reuse=[],access=[]
const measured=[
  ['T45/a09-','A09','uel0205','Turret_Recoil_Right','4',2,'CreateSlider','sim-19'],
  ['T35/a14-','A14','url0202','Turret_Muzzle02','6',1,'CreateAttachedEmitter','sim-11'],
  ['T42/c11-','C11','uea0304','Contrail_Left','8',2,'CreateTrail','sim-18'],
]
function lookup(source,id,selector,index,negative){
  const path=model(id)
  const [owner,...rest]=rows('T06/actors').filter(r=>r.model===path)
  const test=owner.test
  assert.deepEqual([owner.unit,rest.length],[id,0])
  const query=rows(source+'model-queries').find(q=>q.model===path&&q.selector===selector)
  assert.deepEqual(Object.values(query),[path,'cfunc_EntityIsValidBoneL','2','test','string',selector,index,'hit',test])
  const target=rows(source+'targets').find(r=>r.model===path&&r.selector===selector)
  assert.deepEqual([target.test,target.unit,target.index,target.prior],[test,id,index,'-'])
  const pin=rows('T06/runs').find(r=>r.test===test).replay_sha256
  const arms=rows(source+'controls').filter(r=>r.test===test)
  assert.equal(arms.length,4)
  for(const provider of [negative,'reference'])for(const observer of ['false','true']){
    const arm=arms.find(r=>r.provider===provider&&r.observer===observer)
    assert.deepEqual([arm.recording_sha256,arm.states,arm.checks],[pin,'61','2'])
    assert(+arm.model_reads>0)
    assert.equal(arm.validity,observer==='true'?String(provider==='reference'):'-')
  }
  return test
}
for(const [source,original,id,selector,index,calls,api,negative] of measured){
  const test=lookup(source,id,selector,index,negative)
  const old=rows(source+'requests').find(r=>r.model===model(id)&&r.selector===selector)
  const slider=api==='CreateSlider'
  const key=[id,slider?'-':id,model(id),'cfunc_'+api+'L','2',slider?'actor':'extended','string',selector,'error']
  assert.deepEqual(Object.values(old).slice(0,10),[original,...key])
  requests.push(['B02',...key,calls,test])
  reuse.push(['B02',id,model(id),selector,test,source+'model-queries.tsv',original,index,'hit'])
  access.push(['original',model(id),slider?'sim-11':'-',slider?1:0])
  for(const role of roles)access.push([role,model(id),slider?'sim-19':'sim-11',1])
}
values('reads','role model source reads',access)
values('requests','case unit reported model api arg rule kind selector status calls control',requests)
values('prior','case unit model selector control source source_case index status',reuse)
values('logged','role api selector unit calls error_order',roles.flatMap(role=>[
  [role,'CreateSlider','Turret_Recoil_Right','-',2,'1,2'],
  [role,'CreateAttachedEmitter','Turret_Muzzle02','-',1,'3'],
  [role,'CreateTrail','Contrail_Left','uea0304',2,'4,5'],
]))
const earlier=[]
for(const [source,name,index,hits,errors,negative] of [
  ['T35/','Turret_Recoil_Left','3',2,0,'sim-11'],
  ['T41/','Turret_Muzzle_Right','9',8,0,'overlay'],
  ['T45/a09-','Turret_Recoil_Right','4',0,2,'sim-19'],
]){
  lookup(source,'uel0205',name,index,negative)
  earlier.push([source.split('/')[0],'uel0205',model('uel0205'),name,source+'model-queries.tsv',index,hits,errors])
}
values('earlier','suite unit model selector source index hits errors',earlier)
console.log('T45 B02 verified the sim-19 overlay, all five failed calls and the earlier controls.')
