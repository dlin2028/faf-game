import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const a02=process.argv[3]||import.meta.dirname
const text=(name,dir=import.meta.dirname)=>readFileSync(join(dir,name+'.tsv'),'utf8').replaceAll('\r\n','\n')
function table(name,dir=import.meta.dirname){
  const [header,...lines]=text(name,dir).trimEnd().split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const fields=line.split('\t')
    assert.equal(keys.length,fields.length)
    assert(fields.every(s=>s.length>0))
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const one=list=>{assert.equal(list.length,1);return list[0]}
const sha=s=>createHash('sha256').update(s).digest('hex')
const catalog=table('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
assert.deepEqual([catalog[5].case,catalog[5].id,catalog[5].slots],['A06','juniper_fault','4'])
const past=table('T35/a06-playback',fixtures)
const prior=table('T35/a06-requests',fixtures)
const recoil=one(table('T35/model-queries',fixtures))
const left=one(table('T35/a06-model-queries',fixtures))
assert.deepEqual([recoil.index,recoil.status,left.index,left.status],['3','hit','14','hit'])
const actors=table('T06/actors',fixtures)
const registry=String(table('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const source=one(table('T06/runs',fixtures).filter(r=>r.test==='final2'))
const inputs={case:'A06',recording_sha256:'21475f097fe895fbed4fb43e8f43203f1f1fdc0dc976bda16a8200cee1224147',
  base_sha256:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  donor_sha256:'1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701',overlay_files:'5'}
for(const row of past){
  assert.equal(row.recording_sha256,inputs.recording_sha256)
  assert.equal(row.manifest_sha256,inputs.base_sha256)
}
const names=['original','overlay','observer','plain']
const published={
  "inputs": "2dc129479e62886944df25609e22fb06c452fba26f7695399ec57e13257edaf6",
  "playback": "b5e929374ed18497dc49a8e7c05b32fa0cd1b319547711c89b1b93df00c548e2",
  "intervals": "ea082b4721490a1b279b674ca3dcf6064bd37b76bf6a332bf4f299159bc32d5d",
  "warnings": "592562d6b30ba3e735f08023f20e1e695698f9adb5bd65e59d0c561bc66a9265",
  "observed": "7077568cf457133ef4b8b8e4462f84500f5763c7ad96fcbd11c8fe50cfacfbf3",
  "requests": "a65d75a2c430bc2820c48e4f800b8196eb4d751328ad50aa3e1e34a3fe40eda7",
  "reads": "1ff220d77c5eb0dc141a42de9ac2f47cfd1ef0252ab53aef68478e77b8a28c6d",
  "controls": "5869f327d9bb024fcae4174e4431442f80d916360c0d93bec440af0509933794",
  "counts": "d81594557843f634bf30b0a348f4c776649cc8b7a7daab38f006998e84cc76a8",
  "targets": "7ba121b8d9ea813abd8cd08fb09fe1124d8332e37ddbe43c4173142f49718b6c",
  "runs": "e473b7140bbc656a90274d2abcbb4ecb4384847dae88a111d471153960541762",
  "model-queries": "c834150ed85572c356afcfd5af3f433e351eacb932825ef1ca0709822f7ef006"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('a06-'+n)]))
const earlier=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32','T35']
  .flatMap(k=>table(k+'/model-queries',fixtures)).concat(...['a06','a09','a10','a11','a14'].map(k=>table('T35/'+k+'-model-queries',fixtures)))
function verify(db){
  assert.deepEqual(db.inputs,[inputs])
  assert.deepEqual(db.playback.map(r=>r.role),names)
  assert.deepEqual(db.warnings.map(r=>r.role),names)
  for(const p of db.playback) {
    const initial=p.role==='original'
    const isolated=['observer','plain'].includes(p.role)
    const w=one(db.warnings.filter(r=>r.role===p.role))
    assert.deepEqual([p.registry,p.states,p.checks,p.game_end],[registry,'14230','285','14227'])
    assert.deepEqual([p.ended,p.exit,p.crash,p.reports,p.mismatches,p.first_mismatch],['True','0','False','285','0','-'])
    assert.deepEqual([p.recoil_errors,p.emitter_errors,p.trail_left_errors,p.trail_right_errors],initial?['2','0','1','0']:['0','2','0','1'])
    assert.equal(w.startup,isolated?'1':'0')
    assert.equal(w.selector,'3')
    assert.equal(w.total,p.warnings)
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    assert.equal(+p.warnings,39+Number(w.startup))
    if(!initial)assert.deepEqual([w.ai_fault,w.discarded,w.preferences,w.location,w.other],['1','25','1','2','7'])
  }
  const intervals=[]
  for(const role of names.slice(1))for(const versus of ['server','reader','overlay']){
    if(role===versus)continue
    const server=versus==='server',overlay=versus==='overlay'
    intervals.push({role,versus,states_compared:server?'14228':'14230',states_different:overlay?'0':'24',
      first_state:overlay?'-':'9526',missing_states:'0',extra_states:server?'2':'0',checks_compared:'285',
      checks_different:'0',first_check:'-',missing_checks:'0',extra_checks:'0'})
  }
  assert.deepEqual(db.intervals,intervals)
  const obs=one(db.observed)
  assert.deepEqual(obs,{"case":"A06","rows":"2026754","errors":"3","invalid":"0","ordinary_misses":"639","recoil_hits":"2","recoil_index":"3","trail_left_hits":"1","trail_left_index":"14"})
  assert.equal(obs.recoil_index,recoil.index)
  assert.equal(obs.trail_left_index,left.index)
  assert.equal(obs.errors,'3')
  assert.equal(obs.invalid,'0')
  assert.equal(db.requests.length,2)
  const emitter=one(db.requests.filter(r=>r.api==='cfunc_CreateAttachedEmitterL'))
  const trail=one(db.requests.filter(r=>r.api==='cfunc_CreateTrailL'))
  assert.deepEqual([emitter.selector,emitter.calls,trail.selector,trail.calls],['Turret_Muzzle_Right','2','Contrail_Right','1'])
  assert.equal(trail.reported,'xaa0202')
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.model,owner.unit,owner.test],[r.model,r.unit,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.kind,r.rule,r.status],['A06','2','string','extended','error'])
    assert(prior.some(p=>p.model===r.model&&p.unit===r.unit&&p.control===r.control))
    assert(!earlier.some(p=>p.model===r.model&&p.kind==='string'&&p.selector===r.selector))
    assert.deepEqual(db.reads.filter(a=>a.model===r.model),names.map(role=>({role,model:r.model,source:role==='original'?'sim-11':'sim-16',reads:'1'})))
  }
  assert.equal(db.reads.length,8)
  const same=one(table('requests',a02).filter(r=>r.selector===emitter.selector))
  assert.deepEqual({...same,case:'A06',calls:emitter.calls},emitter)
  const shared=one(table('model-queries',a02).filter(r=>r.model===emitter.model&&r.selector===emitter.selector))
  assert.equal(shared.tests,emitter.control)
  assert.deepEqual([shared.api,shared.arg,shared.rule,shared.kind],['cfunc_EntityIsValidBoneL','2','test','string'])
  const sharedBounds=one(table('../model-limits',fixtures).filter(r=>r.vpath===emitter.model))
  assert(+shared.index<+sharedBounds.bone_count)
  assert.equal(shared.status,'hit')
  assert.equal(shared.index,'9')
  assert(/^[0-9]+$/.test(shared.index))
  const {unit,model,control:test,selector}=trail
  const q=one(db['model-queries'])
  assert.deepEqual(q,{model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index:"15",status:"hit",tests:test})
  const bounds=one(table('../model-limits',fixtures).filter(r=>r.vpath===model))
  assert.equal(bounds.provider,'units.scd')
  if(q.status==='hit'){
    assert(/^\d+$/.test(q.index)&&+q.index<+bounds.bone_count)
    assert(!earlier.some(p=>p.model===model&&p.kind==='string'&&p.index===q.index))
  }else assert.equal(q.index,'-')
  assert.deepEqual(db.counts,[{test,unit,model,count:'1'}])
  assert.deepEqual(db.targets,[{test,unit,model,order:'1',selector,index:q.index,prior:'-'}])
  assert.deepEqual(db.runs,[{"test":"final2","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}])
  assert.equal(db.controls.length,4)
  for(const provider of ['overlay','reference']){
    const plain=one(db.controls.filter(r=>r.provider===provider&&r.observer==='false'))
    const observed=one(db.controls.filter(r=>r.provider===provider&&r.observer==='true'))
    assert.deepEqual([plain.test,plain.recording_sha256,plain.registry,plain.states,plain.checks],[test,source.replay_sha256,registry,'61','2'])
    assert.deepEqual([plain.reports,plain.mismatches,plain.warnings],provider==='reference'?['2','0','8']:['2','1','9'])
    assert.deepEqual([plain.model_reads,plain.ended,plain.validity],['1','False','-'])
    const validity=String(provider==='reference'&&q.status==='hit')
    assert.deepEqual(observed,{...plain,observer:'true',validity})
  }
}
verify(data)
for(const [name,digest] of Object.entries(published))assert.equal(sha(text('a06-'+name)),digest)
const negatives=[
  d=>{d.inputs[0].donor_sha256=d.inputs[0].base_sha256},
  d=>{d.playback[2].states='14228'},
  d=>{d.playback[3].recoil_errors='2'},
  d=>{d.playback[1].reports='284'},
  d=>{d.intervals[0].states_different='0'},
  d=>{d.intervals.at(-1).first_state='9526'},
  d=>{d.observed[0].recoil_hits='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[1].calls='0'},
  d=>{d['model-queries'][0].index='9999'},
  d=>{d.targets[0].prior='0'},
  d=>{d.controls[0].mismatches='0'},
  d=>{d.controls.pop()},
  d=>{d.controls[1].validity='-'},
  d=>{d.warnings[2].startup='0'}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T41 A06 verified both callback failures, the A02 crossing, controlled trail query and',negatives.length,'negative checks.')
