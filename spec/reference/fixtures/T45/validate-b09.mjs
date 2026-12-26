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
assert.deepEqual([catalog[8].case,catalog[8].id,catalog[8].slots],['A09','lacuna_basin','8'])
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
    "T42/b11-model-queries.tsv",
    "T42/c11-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const input={
  case:'B09',
  recording_sha256:'23742d65b71e26d56654b2561a0091b5bf06917fc738534b3abf5aa012e779ea',
  base_sha256:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  donor_sha256:'db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56',
  overlay_files:'6'
}
for(const r of spec('T35/a09-playback.tsv')){
  assert.deepEqual([r.case,r.recording_sha256,r.manifest_sha256],['A09',input.recording_sha256,input.base_sha256])
}
const oldInput=one(spec('T41/a09-inputs.tsv'))
assert.equal(oldInput.recording_sha256,input.recording_sha256)
assert.equal(oldInput.base_sha256,input.base_sha256)
assert.notEqual(oldInput.donor_sha256,input.donor_sha256)
const roles=['original','overlay','observer','plain']
const published={
  "inputs": "1bd7debb8055546d19d3685e94ebe123ad57bb6bfa28d4d975aa1221e2e8c08b",
  "intervals": "9b7724e00bb748cc02d66b6282542b54f8b528894b1d066010ef91fa5ca091cd",
  "earlier": "00b565afd9d769d8550de359a7daaaf70dd2c3d4c5d38c4de25a7c538b62fd36",
  "playback": "6298d87aebd15ce88650bf5d3678f330c188867d5d66948800425a2ffba53daa",
  "warnings": "09790ee12c523503e11b07b043242007771cda130a1c13f55cd43e459c8a3e41",
  "observed": "73e40dfb116f798cfaeaa68531e5356d2e2e22f5112950975b572a68a4223ec0",
  "logged": "e9f997285c9714ff890f4647b92bd4451cbef1a57f03a44c70412325baf9e31a",
  "requests": "934097381bfbf4997bd1857838996f1411ade3879db44a0957e1a6c44de8501e",
  "reads": "a47d52eaf8f22a840a9917d2b50796753ad2bb825e44b028714965db7a4967b1",
  "prior": "fe1d19155d07e2d285f9a08fbcf95f274d07d319a51b553c92e2e77c5f3a4264",
  "controls": "748f12147d24155b839209194a9f2beac5412b2bacfbceaed52c73a2f98f24f4",
  "coverage": "3eddb834132cb43923b54427e5e4392c3a49027e251102a74ec940feb0b6e234",
  "counts": "ad3878b8df904b4dbd8f643d294ac1f93971a9ec539bc21ea5d3679496e9e9cc",
  "targets": "7c696e76cebf35cac3786f49cccbdeb3abdcbbba25102c53243ee274c9013043",
  "runs": "dbc77e0d10eb7aa7733ae79a888c2fd8ab1b68fa44ae2420e8d1788a22f5be6a",
  "model-queries": "706ea390dffe4255d925b6ae14c03065ca42fcd94afa58affdb85a9d48ba9463"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('b09-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function verify(db){
  assert.deepEqual(db.inputs,[input])
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),roles)
  for(const p of db.playback){
    const original=p.role==='original'
    const isolated=['observer','plain'].includes(p.role)
    const w=one(db.warnings.filter(r=>r.role===p.role))
    assert.deepEqual([p.registry,p.checks,p.reports,p.crash],[registry,'271','271','False'])
    assert.deepEqual([p.states,p.game_end,p.ended,p.exit,p.mismatches,p.first_mismatch],original?
      ['13538','13535','True','0','0','-']:['13539','-','False','1','40','11550'])
    assert.equal(w.startup,isolated?'1':'0')
    assert.equal(w.selector,original?'4':'2')
    assert.equal(p.selector_errors,w.selector)
    assert.equal(w.checksum,p.mismatches)
    assert.equal(w.total,p.warnings)
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    assert.equal(+p.warnings,(original?44:77)+Number(w.startup))
    assert.deepEqual([w.ai_fault,w.discarded,w.preferences,w.location,w.other],
      ['0',original?'19':'16','1','3',original?'17':'15'])
  }
  const intervals=[]
  for(const role of roles.slice(1))for(const versus of ['server','reader','overlay']){
    if(role===versus)continue
    const overlay=versus==='overlay'
    const n=versus==='server'?13536:overlay?13539:13538
    intervals.push({role,versus,states_compared:String(n),states_different:overlay?'0':String(n-11533),
      first_state:overlay?'-':'11533',missing_states:'0',extra_states:String(13539-n),checks_compared:'271',
      checks_different:overlay?'0':'40',first_check:overlay?'-':'11550',missing_checks:'0',extra_checks:'0'})
  }
  assert.deepEqual(db.intervals,intervals)
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"B09","rows":"2933906","errors":"2","invalid":"0","ordinary_misses":"1156"})
  assert.equal(observed.errors,'2')
  assert.equal(observed.invalid,'0')
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"selector":"Turret_Muzzle_Left02","api":"cfunc_CreateAttachedEmitterL","reported":"-"},
    {"selector":"Contrail_R","api":"cfunc_CreateTrailL","reported":"uaa0204"}
  ])
  assert.equal(db.logged.length,2)
  for(const warning of db.logged){
    const request=one(db.requests.filter(r=>r.api===warning.api&&r.selector===warning.selector))
    assert.equal(request.calls,'1')
    if(warning.reported!=='-')assert.equal(request.reported,warning.reported)
  }
  const pairs=new Map()
  const models=new Set()
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['B09','2','extended','string','error'])
    pairs.set(fieldKey(r.model,r.selector),r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"B09","unit":"ueb2304","reported":"ueb2304","model":"/units/ueb2304/ueb2304_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_Left02","status":"error","calls":"1","control":"final1"},
    {"case":"B09","unit":"uaa0204","reported":"uaa0204","model":"/units/uaa0204/uaa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_R","status":"error","calls":"1","control":"final2"}
  ])
  assert.deepEqual(db.earlier,[
    {"suite":"T35","unit":"ueb2304","model":"/units/ueb2304/ueb2304_lod0.scm","selector":"Turret_Muzzle_Left01","source":"T35/a09-model-queries.tsv","index":"6","hits":"2"},
    {"suite":"T35","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","selector":"Contrail_Left","source":"T35/a06-model-queries.tsv","index":"14","hits":"3"},
    {"suite":"T41","unit":"ueb2304","model":"/units/ueb2304/ueb2304_lod0.scm","selector":"Turret_Muzzle_Right01","source":"T41/a09-model-queries.tsv","index":"9","hits":"2"},
    {"suite":"T41","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","selector":"Contrail_Right","source":"T41/a06-model-queries.tsv","index":"15","hits":"3"}
  ])
  assert.equal(db.earlier.length,4)
  for(const item of db.earlier){
    const old=one(spec(item.suite+'/a09-requests.tsv').filter(r=>r.model===item.model&&r.selector===item.selector))
    assert.equal(old.unit,item.unit)
    const q=one(earlier.filter(p=>p.file===item.source&&p.q.model===item.model&&p.q.selector===item.selector)).q
    assert.deepEqual([q.tests,q.index,q.status],[old.control,item.index,'hit'])
    assert.equal(item.hits,item.unit==='ueb2304'?'2':'3')
    models.add(item.model)
  }
  assert.deepEqual(db.reads,[
    {"role":"original","model":"/units/ueb2304/ueb2304_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/ueb2304/ueb2304_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"observer","model":"/units/ueb2304/ueb2304_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"plain","model":"/units/ueb2304/ueb2304_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"original","model":"/units/uaa0204/uaa0204_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"observer","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"plain","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"original","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-11","reads":"3"},
    {"role":"overlay","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"3"},
    {"role":"observer","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"3"},
    {"role":"plain","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"3"}
  ])
  assert.equal(db.reads.length,models.size*roles.length)
  for(const model of models){
    const original=one(db.reads.filter(r=>r.model===model&&r.role==='original'))
    const overlay=one(db.reads.filter(r=>r.model===model&&r.role==='overlay'))
    assert.equal(original.source,original.reads==='0'?'-':'sim-11')
    assert(+overlay.reads>0)
    assert.equal(overlay.source,db.earlier.some(t=>t.model===model)?'sim-19':'sim-11')
    for(const role of ['observer','plain']){
      const r=one(db.reads.filter(t=>t.role===role&&t.model===model))
      assert.deepEqual(r,{...overlay,role})
    }
  }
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
      prior.push({case:'B09',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.equal(prior.length,1)
  assert.deepEqual([prior[0].unit,prior[0].selector,prior[0].index,prior[0].source],
    ['uaa0204','Contrail_R','3','T35/a11-model-queries.tsv'])
  assert.equal(fresh.length,1)
  assert.deepEqual([fresh[0].unit,fresh[0].reported,fresh[0].selector,fresh[0].control],
    ['ueb2304','ueb2304','Turret_Muzzle_Left02','final1'])
  const priorControls=spec('T35/a11-controls.tsv').filter(r=>r.test===prior[0].control)
  assert.equal(priorControls.length,4)
  const sourcePin=one(sources.filter(r=>r.test===prior[0].control)).replay_sha256
  for(const r of priorControls)assert.deepEqual([r.recording_sha256,r.registry,r.states,r.checks],[sourcePin,registry,'61','2'])
  const priorTarget=one(spec('T35/a11-targets.tsv').filter(r=>r.model===prior[0].model&&r.selector===prior[0].selector))
  assert.deepEqual([priorTarget.test,priorTarget.unit,priorTarget.index,priorTarget.prior],['final2','uaa0204','3','-'])
  assert.equal(fresh.length,db['model-queries'].length)
  assert.equal(fresh.length,db.targets.length)
  assert.deepEqual(db['model-queries'],[
    {"model":"/units/ueb2304/ueb2304_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Turret_Muzzle_Left02","index":"4","status":"hit","tests":"final1"}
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
    {"test":"final1","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}
  ])
  assert.deepEqual(db.coverage,[
    {"test":"final1","reports":"2","first_missing":"-","beat_50_prior_advances":"64"}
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
    for(const provider of ['overlay','reference']){
      const both=controls.filter(r=>r.provider===provider)
      const plain=one(both.filter(r=>r.observer==='false'))
      const observed=one(both.filter(r=>r.observer==='true'))
      assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
        [source.replay_sha256,registry,run.states,run.checks,coverage.reports])
      assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
      const mismatches=provider==='overlay'&&coverage.reports==='2'&&run.first_check_difference==='50'?'1':'0'
      assert.equal(plain.mismatches,mismatches)
      const valid=new Set(targets.map(t=>String(provider==='reference'&&t.index!=='-')))
      const validity=valid.size===1?Array.from(valid)[0]:'mixed'
      assert.deepEqual(observed,{...plain,observer:'true',validity})
    }
  }
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('b09-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.inputs[0].donor_sha256=oldInput.donor_sha256},
  d=>{d.playback[2].states='13538'},
  d=>{d.playback[3].game_end='13535'},
  d=>{d.playback[1].mismatches='0'},
  d=>{d.intervals[0].states_different='0'},
  d=>{d.intervals[1].first_check='-'},
  d=>{d.intervals.at(-1).first_state='11533'},
  d=>{d.earlier.pop()},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].checksum='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[1].reads='0'},
  d=>{d.reads.find(r=>r.role==='original'&&r.source==='-').reads='1'},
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
console.log('T45 B09 verified two failed requests, one prior control, one new test and',negatives.length,'negative checks.')
