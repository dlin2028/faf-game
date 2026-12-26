import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const raw=(name,dir=import.meta.dirname)=>readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n')
const digest=text=>createHash('sha256').update(text).digest('hex')
function table(file,dir=import.meta.dirname){
  const [header,...lines]=raw(file,dir).trimEnd().split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(s=>{
    const fields=s.split('\t')
    assert.equal(fields.length,keys.length)
    assert(fields.every(v=>v.length>0))
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const b11=process.argv[3]
const spec=f=>f.startsWith('T42/b11-')&&b11?table(f.slice(4),b11):table(f,fixtures)
const one=rows=>{assert.equal(rows.length,1);return rows[0]}
const catalog=spec('../../atlas/catalog.tsv')
assert.equal(catalog.length,54)
assert.deepEqual([catalog[10].case,catalog[10].id,catalog[10].slots],['A11','albatross_cut','8'])
const actors=spec('T06/actors.tsv')
const sources=spec('T06/runs.tsv')
const bounds=spec('../model-limits.tsv')
const registry=String(spec('T02/registry.tsv').length)
assert.equal(registry,'5334')
const history=[
    "T01/model-queries.tsv",
    "T02/model-queries.tsv",
    "T03/model-queries.tsv",
    "T04/model-queries.tsv",
    "T06/model-queries.tsv",
    "T07/model-queries.tsv",
    "T14/model-queries.tsv",
    "T15/model-queries.tsv",
    "T16/model-queries.tsv",
    "T23/model-queries.tsv",
    "T26/model-queries.tsv",
    "T32/model-queries.tsv",
    "T35/model-queries.tsv",
    "T41/model-queries.tsv",
    "T35/a06-model-queries.tsv",
    "T35/a09-model-queries.tsv",
    "T35/a10-model-queries.tsv",
    "T35/a11-model-queries.tsv",
    "T35/a14-model-queries.tsv",
    "T41/a06-model-queries.tsv",
    "T41/a09-model-queries.tsv",
    "T41/a10-model-queries.tsv",
    "T42/a11-model-queries.tsv",
    "T42/b11-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const recording='a0f7990bc621d0f2fd34893e2871be78e5b30beb3216b8eb1705460cede6b09a'
const manifest='7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f'
for(const row of spec('T35/a11-playback.tsv').concat(spec('T42/a11-playback.tsv'))){
  assert.equal(row.case,'A11')
  assert.notEqual(row.recording_sha256,recording)
  assert.notEqual(row.manifest_sha256,manifest)
}
const roles=['reader','observer','t16-plain']
const published={
  "trial": "29fc85a26181e2fc2d8c5e3c0e6ef15f0a5181bc66d00686ceca27fba8fa617d",
  "playback": "5ec1d3a589db5d3f8f31364605249fc32606e90c0253b42114f71297fb9edfa3",
  "warnings": "880b2b5505fe032eb4826684aed98f563081ab529d614ea546e053b968346172",
  "observed": "07e438f9991d0b8ce60f2ec6783d5a846f6f2cdd29d9c06d42c71a8a721b1c55",
  "logged": "01fb8f467d2536fa8d8a7f53235b20e95d54cad966be62e73f4172a0e19be8a7",
  "requests": "bc981b9ae88d627f6389153fca79ce3a1c509321ee5b3a8f742c2183fc43262e",
  "reads": "3216ae27f1fc9f581031220bf7814bcfd45cc24aad8d891e123511f36a95093f",
  "prior": "9dbbe972d29cb8fb477b99c67570194b5a2af1d6ddae4c7695ee3def6d2c7c02",
  "controls": "738c98168a5f9f8d3bc84e999f4f9135c9846340b3e47c935340609a42bcb93e",
  "coverage": "9b88e0ed6225d74c7f2014cbb78d5b21adb78098505969368a415d38dbd304ac",
  "counts": "0ccae365a3757fb74795a50eb786fc123be2c696f21481f24dcfa9560e7cb8c4",
  "targets": "fe4b852c358ae9b72b6cc7f40fd8d6592fec95188f63aa75b7f9facd35ffd16b",
  "runs": "2cdf974e1d60da7c6b9429fee9d62b1ef8def12a6808dcac1128f9b66ebe2eb7",
  "model-queries": "c51ce1d701919a44a795a9c704a3c8c4f5c860f3859d185e7d01d767fc67a851"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('c11-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function verify(db){
  const trial=one(db.trial)
  assert.deepEqual(trial,{case:'C11',field:'albatross_cut',players:'8',seed:'4165',focus:'-1',live_states:'17784',
    live_checks:'356',reports:'356',missing_reports:'0',same_beat_reports:'2',reader_tail:'2',failed:'false',
    server_warnings:'166',server_selector_errors:'18'})
  assert.equal(Math.ceil(+trial.live_states/50),+trial.live_checks)
  assert.equal(+trial.reports+Number(trial.missing_reports),+trial.live_checks)
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
  for(const w of db.warnings){
    const server=w.role==='server',isolated=['observer','t16-plain'].includes(w.role)
    assert.deepEqual([w.selector,w.discarded,w.preferences,w.location,w.ai_fault,w.other,w.startup],
      ['18','96','1','4','10',server?'37':'39',isolated?'1':'0'])
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    if(server){assert.equal(w.total,trial.server_warnings);continue}
    const p=one(db.playback.filter(r=>r.role===w.role))
    assert.deepEqual([p.case,p.recording_sha256,p.manifest_sha256,p.registry,p.checks],['C11',recording,manifest,registry,trial.live_checks])
    assert.equal(+p.states,+trial.live_states+Number(trial.reader_tail))
    assert.equal(+p.game_end,+trial.live_states-1)
    assert.deepEqual([p.mismatches,p.selector_errors,p.warnings],['0',w.selector,w.total])
  }
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"C11","rows":"3641600","errors":"18","invalid":"0","ordinary_misses":"1109"})
  assert.equal(observed.errors,trial.server_selector_errors)
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.equal(db.logged.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Turret_Muzzle_03","reported":"-","calls":"4"},
    {"api":"cfunc_CreateTrailL","selector":"Contrail_L","reported":"xsa0204","calls":"1"},
    {"api":"cfunc_CreateTrailL","selector":"Contrail_Right","reported":"xaa0202","calls":"2"},
    {"api":"cfunc_CreateTrailL","selector":"B04","reported":"dra0202","calls":"1"},
    {"api":"cfunc_CreateTrailL","selector":"Exhaust_Left","reported":"ura0203","calls":"1"},
    {"api":"cfunc_CreateTrailL","selector":"Contrail_Left","reported":"uea0304","calls":"9"}
  ])
  for(const warning of db.logged){
    const matching=db.requests.filter(r=>r.api===warning.api&&r.selector===warning.selector)
    assert.equal(matching.reduce((n,r)=>n+Number(r.calls),0),+warning.calls)
    if(warning.reported!=='-')assert(matching.every(r=>r.reported===warning.reported))
  }
  const pairs=new Map()
  const models=new Set()
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['C11','2','extended','string','error'])
    assert(/^[1-9]\d*$/.test(r.calls))
    const key=fieldKey(r.model,r.selector)
    pairs.set(key,r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"C11","unit":"drl0204","reported":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_03","status":"error","calls":"4","control":"final3"},
    {"case":"C11","unit":"xsa0204","reported":"xsa0204","model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_L","status":"error","calls":"1","control":"final4"},
    {"case":"C11","unit":"xaa0202","reported":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Right","status":"error","calls":"2","control":"final2"},
    {"case":"C11","unit":"dra0202","reported":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B04","status":"error","calls":"1","control":"final3"},
    {"case":"C11","unit":"ura0203","reported":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","status":"error","calls":"1","control":"final3"},
    {"case":"C11","unit":"uea0304","reported":"uea0304","model":"/units/uea0304/uea0304_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","status":"error","calls":"9","control":"final1"}
  ])
  for(const model of models){
    const expected=roles.map(role=>({role,model,source:'sim-18',reads:'1'}))
    assert.deepEqual(db.reads.filter(r=>r.model===model),expected)
  }
  assert.equal(db.reads.length,models.size*roles.length)
  const prior=[],fresh=[]
  for(const r of pairs.values()){
    const {unit,model,selector,control}=r
    const matches=earlier.filter(({q})=>q.model===model&&q.kind==='string'&&q.selector===selector)
    if(!matches.length){fresh.push(r);continue}
    for(const {file,q} of matches){
    assert.deepEqual(q,matches[0].q)
    const source=one(spec(file.replace('model-queries','requests')).filter(t=>t.model===model&&t.selector===selector))
    assert.deepEqual([source.unit,source.api,source.arg,source.rule,source.kind,source.control],
      [unit,r.api,r.arg,r.rule,r.kind,control])
    assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',control])
    assert.equal(q.index==='-',q.status==='miss')
    prior.push({case:'C11',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.deepEqual(prior.map(r=>[r.unit,r.source,r.index]),[
    ['drl0204','T42/b11-model-queries.tsv','20'],
    ['xaa0202','T41/a06-model-queries.tsv','15'],
    ['dra0202','T42/b11-model-queries.tsv','2'],
    ['ura0203','T42/a11-model-queries.tsv','5']
  ])
  assert.deepEqual(fresh.map(r=>[r.unit,r.selector,r.control]),[
    ['xsa0204','Contrail_L','final4'],['uea0304','Contrail_Left','final1']
  ])
  assert.equal(fresh.length,db['model-queries'].length)
  assert.equal(fresh.length,db.targets.length)
  assert.deepEqual(db['model-queries'],[
    {"model":"/units/uea0304/uea0304_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Contrail_Left","index":"8","status":"hit","tests":"final1"},
    {"model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Contrail_L","index":"1","status":"hit","tests":"final4"}
  ])
  for(const r of fresh){
    const {unit,model,selector,control:test}=r
    const q=one(db['model-queries'].filter(t=>t.model===model&&t.selector===selector))
    const target=one(db.targets.filter(t=>t.model===model&&t.selector===selector))
    assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',test])
    assert.deepEqual([target.unit,target.test,target.index,target.prior],[unit,test,q.index,'-'])
    const limits=one(bounds.filter(b=>b.vpath===model))
    assert.equal(limits.provider,'units.scd')
    if(q.status==='hit'){
      assert(/^\d+$/.test(q.index)&&+q.index<+limits.bone_count)
      assert(!earlier.some(({q:p})=>p.model===model&&p.kind==='string'&&p.index===q.index))
    }else assert.deepEqual([q.status,q.index],['miss','-'])
  }
  const tests=new Set(fresh.map(r=>r.control))
  assert.equal(db.controls.length,4*tests.size)
  assert.equal(db.runs.length,tests.size)
  assert.equal(db.coverage.length,tests.size)
  assert.deepEqual(db.runs,[
    {"test":"final1","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"},
    {"test":"final4","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}
  ])
  assert.deepEqual(db.coverage,[
    {"test":"final1","reports":"2","first_missing":"-","beat_50_prior_advances":"64"},
    {"test":"final4","reports":"2","first_missing":"-","beat_50_prior_advances":"64"}
  ])
  assert.equal(db.counts.length,new Set(fresh.map(r=>r.unit)).size)
  for(const test of tests){
    const source=one(sources.filter(r=>r.test===test))
    const run=one(db.runs.filter(r=>r.test===test))
    const coverage=one(db.coverage.filter(r=>r.test===test))
    const controls=db.controls.filter(r=>r.test===test)
    const counts=db.counts.filter(r=>r.test===test)
    const targets=db.targets.filter(r=>r.test===test)
    assert.deepEqual([run.states,run.checks,+run.units,+run.slots],['61','2',counts.length,targets.length])
    assert.deepEqual([coverage.reports,coverage.first_missing],test==='final3'?['1','50']:['2','-'])
    for(const actor of counts){
      const seq=targets.filter(t=>t.unit===actor.unit&&t.model===actor.model).map(t=>+t.order)
      assert.deepEqual(seq,Array.from({length:+actor.count},(_,i)=>i+1))
    }
    for(const provider of ['sim-18','reference']){
      const both=controls.filter(r=>r.provider===provider)
      const plain=one(both.filter(r=>r.observer==='false'))
      const observed=one(both.filter(r=>r.observer==='true'))
      assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
        [source.replay_sha256,registry,run.states,run.checks,coverage.reports])
      assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
      const mismatches=provider==='sim-18'&&coverage.reports==='2'&&run.first_check_difference==='50'?'1':'0'
      assert.equal(plain.mismatches,mismatches)
      const valid=new Set(targets.map(t=>String(provider==='reference'&&t.index!=='-')))
      const validity=valid.size===1?Array.from(valid)[0]:'mixed'
      assert.deepEqual(observed,{...plain,observer:'true',validity})
    }
  }
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('c11-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.trial[0].reports='355'},
  d=>{d.trial[0].focus='1'},
  d=>{d.playback[2].states='17784'},
  d=>{d.playback[1].recording_sha256=manifest},
  d=>{d.playback[1].mismatches='1'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].ai_fault='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[1].calls='0'},
  d=>{d.prior[0].source='T35/unknown.tsv'},
  d=>{d.prior.pop()},
  d=>{d.prior[0].index='9999'},
  d=>{d['model-queries'].push(d.prior[0])},
  d=>{d['model-queries'][0].index='9999'},
  d=>{d.targets[0].prior='0'},
  d=>{d.coverage[0].reports='0'},
  d=>{d.controls.pop()},
  d=>{d.controls[1].validity='-'}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T42 C11 verified',one(data.observed).errors,'errors,',new Set(data.prior.map(r=>fieldKey(r.model,r.selector))).size,'prior pairs,',data.targets.length,'new lookups and',negatives.length,'negative checks.')
