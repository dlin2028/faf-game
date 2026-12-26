import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'

const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const read=(directory,name)=>readFileSync(join(directory,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/).map(r=>r.split('\t'))
function rows(name,dir=fixtures){
  const [keys,...data]=read(dir,name)
  assert.equal(keys.length,new Set(keys).size)
  return data.map(fields=>{
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const values=(name,keys,expected)=>assert.deepEqual(read(import.meta.dirname,'d09-'+name),[keys.split(' '),...expected.map(r=>r.map(String))],name)
const history=name=>rows('T50/matches/'+name).filter(r=>r.case==='A09')
const prior=name=>history(name).find(r=>r.scope==='overlay')
const [base]=rows('T35/a09-playback')
const [trial]=rows('T35/a09-trial')
const recording='23742d65b71e26d56654b2561a0091b5bf06917fc738534b3abf5aa012e779ea'
const original='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const donor='019ae12b137f6ee5ee38a309c392af83f75181fdf01e348b0898cdc694908800'
const profile='345dd6cd4af4c2fdd9dec0afdd91bca0690dd1e304885e533ba4231c68bce98d'
const match='71edcc754bc3a6b118f2b80157bf8fec343fad93059e36ac601f77b21f6a20a5'
assert.deepEqual(rows('T50/matches/builds').map(Object.values),[
  ['original','sim-11',original],['replacement','sim-25',donor],['fresh','sim-25',donor],
])
assert.deepEqual([base.recording_sha256,base.manifest_sha256],[recording,original])
assert.deepEqual([trial.live_states,trial.reports,base.states,base.checks,base.game_end],['13536','271','13538','271','13535'])
values('inputs','case recording_sha256 base_sha256 donor_sha256 profile_sha256 overlay_files',[['D09',recording,original,donor,profile,6]])
values('commands','case match_sha256 bytes records set_source advances verify_checksum orders last_advance end_game',[
  ['D09',match,104552,13808,1,13536,271,0,true,false],
])
const conditions=history('history')
assert.deepEqual(conditions.map(Object.values),[
  ['A09','overlay',recording,'1','36','13535','13307','5334','13310','267'],
  ['A09','all',recording,'1','238','13535','13347','5334','13350','267'],
])
assert.deepEqual(history('history-warnings').map(r=>r.selector),['1','0'])
const [fresh]=history('fresh')
assert.deepEqual([fresh.match_sha256,fresh.verdict,fresh.reports,fresh.covered],[match,'pass','267','267'])
assert.notEqual(fresh.replay_sha256,recording)
assert.deepEqual(history('fresh-warnings').map(r=>r.selector),['0','0'])
assert.deepEqual(Object.values(prior('notices')),['A09','overlay','-','-'])

const roles=['overlay','observer','plain']
const intervals=[]
const baseline=history('differences').filter(r=>r.scope==='overlay')
for(const role of roles){
  for(const [source,count] of [['server',trial.live_states],['reader',base.states]]){
    const state=baseline.find(r=>r.baseline===source&&r.lane==='state')
    const checks=baseline.find(r=>r.baseline===source&&r.lane==='digests')
    assert.deepEqual([state.actual,state.different,state.first,state.missing,state.intervals],['13310','1777','11533',String(count-13310),'11533-13309'])
    assert.deepEqual([checks.actual,checks.different,checks.first,checks.missing,checks.intervals],['267','36','11550','4','11550-13300'])
    intervals.push([role,source,13310,1777,11533,count-13310,0,267,36,11550,4,0])
  }
  if(role!=='overlay')intervals.push([role,'overlay',13310,0,'-',0,0,267,0,'-',0,0])
}
values('intervals','role versus states_compared states_different first_state missing_states extra_states checks_compared checks_different first_check missing_checks extra_checks',intervals)

const expectedReads=history('reads').filter(r=>r.scope==='overlay')
const digests=[
  '600cef55bb1f1dc5ef16cd2787d33132598e4c6cb5d556765396c8be7a266dfa',
  'd7edef317ef932cbda45317f8b0bdb59c4bca7995f8971fb41ed9841d85a6e35',
  '2e6b0b9af0a68732705d630aa1b01f6830b0f4ab67af85efc17d0b90e7b0765f',
  '35bf1435deaee7e350c829fdb26308c285737f5fa1e0fe1ddd3116e3464b7b16',
  '7b10ff30b0e55ac690281558da15c3512cd0aa90b754710864d520b7b28563b1',
  '64f779a024057a614926257d343cf93176634803b15d15916e49452cfc1a68c0',
]
assert.deepEqual(rows('T50/matches/mounts').map(r=>[r.model,r.new_sha256,r.read_count]),
  expectedReads.map(({model,operations},i)=>[model,digests[i],operations]))
assert.deepEqual(expectedReads.map(r=>+r.operations),[0,0,3,1,0,0])
values('mounts','model donor_sha256 overlay_reads observer_reads plain_reads',
  expectedReads.map(({model,operations},i)=>[model,digests[i],operations,operations,operations]))

const sequence=rows('d09-order',import.meta.dirname)
assert.deepEqual(Object.keys(sequence[0]),['ordinal','original',...roles])
assert.equal(sequence.length,76)
for(const [i,r] of sequence.entries()){
  assert.equal(+r.ordinal,i+1)
  assert.equal(r.observer,r.overlay)
  assert.equal(r.plain,r.overlay)
  assert.equal(r.original==='-',i>=44)
}
const fingerprint=role=>createHash('sha256').update(sequence.map(r=>r[role]).filter(s=>s!=='-').join('\n')).digest('hex')
assert.equal(fingerprint('original'),'b34fe60890b642f55fa2068479015e5b27b92d3e52f44eb7020dd623fd6c119e')
assert.equal(fingerprint('overlay'),'67bab3c1f0a1c5a02342c20285287042c0e9dc3abce20045a605bc6a894aa273')
values('normalization','role warnings profile_fields opaque_fields differences',roles.map(role=>[role,76,1,5,0]))
assert.deepEqual(Object.values(prior('history-warnings')),['A09','overlay','76','1','0','1','36','0','3','21','0','14'])
values('warnings','role selector checksum ai_fault discarded preferences location other startup total',[
  ['original',4,0,0,19,1,3,17,0,44],
  ...roles.map(role=>[role,1,36,0,21,1,3,14,0,76]),
])
values('playback','role registry states checks game_end ended exit crash reports mismatches first_mismatch outside first_outside last_outside old_emitter_errors old_trail_errors emitter_errors warnings',[
  ['original',5334,13538,271,13535,'True',0,'False',271,0,'-',0,'-','-',1,3,0,44],
  ...roles.map(role=>[role,5334,13310,267,13307,'True',1,'False',271,36,11550,4,13350,13500,0,0,1,76]),
])
values('observed','case rows errors invalid ordinary_misses',[['D09',2847842,1,0,1155]])
const name=id=>'/units/'+id+'/'+id+'_lod0.scm'
const unit='ueb2304', model=name(unit), selector='Turret_Muzzle_Left03', test='final1'
const actor=rows('T06/actors').filter(r=>r.model===model)
assert.deepEqual(actor.map(r=>[r.unit,r.test]),[[unit,test]])
values('requests','case unit reported model api arg rule kind selector status calls control',[
  ['D09',unit,unit,model,'cfunc_CreateAttachedEmitterL',2,'extended','string',selector,'error',1,test],
])
values('logged','role api selector unit calls error_order',roles.map(role=>[role,'CreateAttachedEmitter',selector,'-',1,1]))
const reads=[]
for(const [id,n,provider,count] of [[unit,1,'sim-25',1],['xaa0202',3,'sim-25',3],['uaa0204',0,'sim-11',1],['uel0205',0,'-',0]]){
  reads.push(['original',name(id),n?'sim-11':'-',n])
  for(const role of roles)reads.push([role,name(id),provider,count])
  const mounted=expectedReads.filter(r=>r.model===name(id))
  assert.deepEqual(mounted.map(r=>+r.operations),provider==='sim-11'?[]:[count])
}
values('reads','role model source reads',reads)
const calls=[]
for(const old of ['T35/a09','T41/a09','T45/b09','T45/a09','T50/c09']){
  for(const r of rows(old+'-requests')){
    const tables=['T35/a09','T35/a06','T41/a09','T41/a06','T45/a09','T45/b09','T35/a11','T50/c09']
    const table=tables.find(t=>rows(t+'-model-queries').some(q=>q.model===r.model&&q.selector===r.selector))
    const query=rows(table+'-model-queries').find(q=>q.model===r.model&&q.selector===r.selector)
    assert.equal(query.status,'hit')
    const hits={ueb2304:2,xaa0202:3,uaa0204:0,uel0205:0}[r.unit]
    assert(Number.isInteger(hits))
    calls.push([old.slice(0,3)+'/'+r.case,r.unit,r.model,r.api,r.selector,table+'-model-queries.tsv',query.index,hits,0])
  }
}
assert.equal(calls.length,8)
values('earlier','history unit model api selector source index hits errors',calls)
const control=rows('T06/runs').find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const limit=rows('../model-limits').find(r=>r.vpath===model)
assert.equal(limit.provider,'units.scd')
assert.equal(limit.bone_count,'10')
const index='5'
assert(+index>=0&&+index<+limit.bone_count)
const earlier=readdirSync(fixtures).filter(k=>/^T\d\d$/.test(k)&&+k.slice(1)<53)
  .flatMap(k=>readdirSync(join(fixtures,k)).filter(f=>f.endsWith('model-queries.tsv')).map(f=>k+'/'+f.slice(0,-4)))
for(const table of ['T35/a09-model-queries','T41/a09-model-queries','T45/b09-model-queries','T48/a11-model-queries','T50/c09-model-queries'])assert(earlier.includes(table))
for(const table of earlier){
  const named=rows(table).filter(r=>r.model===model&&r.kind==='string')
  assert(!named.some(r=>r.selector===selector||r.index===index),table)
}
values('model-queries','model api arg rule kind selector index status tests',[
  [model,'cfunc_EntityIsValidBoneL',2,'test','string',selector,index,'hit',test],
])
values('targets','test unit model order selector index prior',[[test,unit,model,1,selector,index,'-']])
values('counts','test unit model count',[[test,unit,model,1]])
values('coverage','test reports first_missing beat_50_prior_advances',[[test,2,'-',64]])
values('runs','test units slots states checks first_state_difference first_check_difference',[[test,1,1,61,2,5,50]])
const arms=[]
for(const provider of ['overlay','reference'])for(const observer of [false,true]){
  const ref=provider==='reference'
  arms.push([test,provider,observer,control.replay_sha256,5334,61,2,2,1,ref?7:8,ref?0:1,'False',ref?0:1,observer?ref:'-'])
}
values('controls','test provider observer recording_sha256 registry states checks reports model_reads warnings mismatches ended exit validity',arms)
assert.deepEqual(read(fixtures,'T50/c09-controls'),read(import.meta.dirname,'d09-controls'))
console.log('T53 D09 verified the six-path override, ordered warnings, single emitter error and final1 controls.')
