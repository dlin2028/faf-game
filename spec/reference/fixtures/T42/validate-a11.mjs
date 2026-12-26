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
const spec=f=>table(f,fixtures)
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
    "T41/a10-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const recording='cf9fa21d7380590a5636e7970983d2608dda862ef6f56fc184b4c50f6eb487ce'
const manifest='99b1bbd5669a816656a46dd1ba9feb692f97ff1aa1f23651f4f8097a64ed7bfa'
for(const row of spec('T35/a11-playback.tsv')){
  assert.equal(row.case,'A11')
  assert.notEqual(row.recording_sha256,recording)
  assert.notEqual(row.manifest_sha256,manifest)
}
const roles=['reader','observer','t16-plain']
const published={
  "trial": "c7ce40d16e2f57cf8c6df1aab32d3ab0d33ea3e573bd17abbdd4cb1926aaaf27",
  "setup": "42be7fe35a22e1e48a4e96879e3121196f6ea9791be81af32598580363916bab",
  "playback": "6e377a73e364ca33bd785cbcd21a89070c139fce8083f5d338d22062596ddadf",
  "warnings": "5c44d142a22b8f5d9cd25d39aee115f49f18d19c28fd8ba77d01158906392e7d",
  "observed": "e3395fe1123ff61bb69909de5252852719be45d9d3470f9d4c3f556fd2f20996",
  "logged": "fc15bba20ba6f746e886c75706b31727e0fe2a9d0230ba51af2be6755af22550",
  "requests": "f957872c7c095bfb0761325bed063c006a6a95f5f9955220ec64f1b518d72096",
  "reads": "859c1599e6ac6546ab21ddebf0a3adafa84208a7d6011c17d79cdb4e6200df02",
  "prior": "f9c877230b98a2d6075ece5a9bf116c001e21e7bf0fdede1115aa79773ee7682",
  "controls": "b8fee441fdf0f88253d0f08d22a6151de6d8547c2a7ca5e00a21666f44ce4580",
  "coverage": "b36f6653ad6257547fba00a7dffd69560762bd1e072b162d3303e79836753412",
  "counts": "c0a85290812592168236909334a0a7f5c0cede1d70d09ed7b3b30afffc3a5fe4",
  "targets": "28cba238b838cf1600dde856f1397e5a037594c138e56dbd35cc69b14f8bd911",
  "runs": "d057c644a8531668cd82a6dba464c94283d0cce6c6d83eff90aeea32c16c5195",
  "model-queries": "909aa2f3c02cfc05d731c3fcb8e8b32e7a95d47b92f1f94bbcbc483b70fe6b43"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('a11-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function verify(db){
  assert.deepEqual(db.setup,[{test:'final3',provider:'sim-15',observer:'false',exit:'3',registry:'0',states:'0',checks:'0',crash:'True',included:'false'}])
  const trial=one(db.trial)
  assert.deepEqual(trial,{case:'A11',field:'albatross_cut',players:'8',seed:'4165',focus:'-1',live_states:'17644',
    live_checks:'353',reports:'353',missing_reports:'0',same_beat_reports:'6',reader_tail:'2',failed:'false',
    server_warnings:'148',server_selector_errors:'11'})
  assert.equal(Math.ceil(+trial.live_states/50),+trial.live_checks)
  assert.equal(+trial.reports+Number(trial.missing_reports),+trial.live_checks)
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
  for(const w of db.warnings){
    const server=w.role==='server',isolated=['observer','t16-plain'].includes(w.role)
    assert.deepEqual([w.selector,w.discarded,w.preferences,w.location,w.other_fault,w.other,w.startup],
      ['11','98','1','3','1',server?'34':'36',isolated?'1':'0'])
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    if(server){assert.equal(w.total,trial.server_warnings);continue}
    const p=one(db.playback.filter(r=>r.role===w.role))
    assert.deepEqual([p.case,p.recording_sha256,p.manifest_sha256,p.registry,p.checks],['A11',recording,manifest,registry,trial.live_checks])
    assert.equal(+p.states,+trial.live_states+Number(trial.reader_tail))
    assert.equal(+p.game_end,+trial.live_states-1)
    assert.deepEqual([p.mismatches,p.selector_errors,p.warnings],['0',w.selector,w.total])
  }
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"A11","rows":"3481935","errors":"11","invalid":"0","ordinary_misses":"1129"})
  assert.equal(observed.errors,trial.server_selector_errors)
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.equal(db.logged.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Turret_Muzzle02","reported":"-","calls":"8"},
    {"api":"cfunc_CreateTrailL","selector":"Contrail_Left","reported":"xaa0202","calls":"1"},
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Turret_Muzzle_02","reported":"-","calls":"1"},
    {"api":"cfunc_CreateTrailL","selector":"Exhaust_Left","reported":"ura0203","calls":"1"}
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
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['A11','2','extended','string','error'])
    assert(/^[1-9]\d*$/.test(r.calls))
    const key=fieldKey(r.model,r.selector)
    pairs.set(key,r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"A11","unit":"url0202","reported":"url0202","model":"/units/url0202/url0202_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle02","status":"error","calls":"8","control":"final3"},
    {"case":"A11","unit":"xaa0202","reported":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","status":"error","calls":"1","control":"final2"},
    {"case":"A11","unit":"drl0204","reported":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_02","status":"error","calls":"1","control":"final3"},
    {"case":"A11","unit":"ura0203","reported":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","status":"error","calls":"1","control":"final3"}
  ])
  for(const model of models){
    const expected=roles.map(role=>({role,model,source:'sim-15',reads:'1'}))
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
    prior.push({case:'A11',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.equal(prior.length,4)
  assert.equal(new Set(prior.map(r=>fieldKey(r.model,r.selector))).size,3)
  assert.deepEqual(prior.map(r=>[r.unit,r.source_case,r.index]),[
    ['url0202','A14','6'],['xaa0202','A06','14'],['drl0204','A11','21'],['drl0204','A14','21']
  ])
  assert.equal(fresh.length,1)
  assert.deepEqual([fresh[0].unit,fresh[0].selector,fresh[0].control],['ura0203','Exhaust_Left','final3'])
  assert.equal(fresh.length,db['model-queries'].length)
  assert.equal(fresh.length,db.targets.length)
  assert.deepEqual(db['model-queries'],[
    {"model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Exhaust_Left","index":"5","status":"hit","tests":"final3"}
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
    {"test":"final3","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}
  ])
  assert.deepEqual(db.coverage,[
    {"test":"final3","reports":"1","first_missing":"50","beat_50_prior_advances":"-"}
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
    for(const provider of ['sim-15','reference']){
      const both=controls.filter(r=>r.provider===provider)
      const plain=one(both.filter(r=>r.observer==='false'))
      const observed=one(both.filter(r=>r.observer==='true'))
      assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
        [source.replay_sha256,registry,run.states,run.checks,coverage.reports])
      assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
      const mismatches=provider==='sim-15'&&coverage.reports==='2'&&run.first_check_difference==='50'?'1':'0'
      assert.equal(plain.mismatches,mismatches)
      const valid=new Set(targets.map(t=>String(provider==='reference'&&t.index!=='-')))
      const validity=valid.size===1?Array.from(valid)[0]:'mixed'
      assert.deepEqual(observed,{...plain,observer:'true',validity})
    }
  }
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('a11-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.setup[0].included='true'},
  d=>{d.trial[0].reports='352'},
  d=>{d.trial[0].focus='1'},
  d=>{d.playback[2].states='17644'},
  d=>{d.playback[1].recording_sha256=manifest},
  d=>{d.playback[1].mismatches='1'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[1].calls='0'},
  d=>{d.prior[0].source='T35/unknown.tsv'},
  d=>{d.prior.pop()},
  d=>{d.prior[3].index='20'},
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
console.log('T42 A11 verified',one(data.observed).errors,'errors,',new Set(data.prior.map(r=>fieldKey(r.model,r.selector))).size,'prior pairs,',data.targets.length,'new lookup and',negatives.length,'negative checks.')
