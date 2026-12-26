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
const a30=process.argv[3]
const spec=f=>f.startsWith('T46/a30-')&&a30?table(f.slice(4),a30):table(f,fixtures)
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
    "T42/b11-model-queries.tsv",
    "T42/c11-model-queries.tsv",
    "T45/a09-model-queries.tsv",
    "T45/b09-model-queries.tsv",
    "T46/a30-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const recording='ccb32c6d063caf9113d1f2c16c7e2e221dfc91eda2c13f66ddecf1f9559a644f'
const manifest='090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965'
for(const row of spec('T35/a11-playback.tsv').concat(spec('T42/a11-playback.tsv'))){
  assert.equal(row.case,'A11')
  assert.notEqual(row.recording_sha256,recording)
  assert.notEqual(row.manifest_sha256,manifest)
}
const roles=['reader','observer','t16-plain']
const published={
  "trial": "c98aab0e03d77a3c0d5f0ebf3fe8e63353ff5e7b62a8d9c8b33e9dcaabd0756e",
  "playback": "c4bf15230ec6ad0b258eb2e4fa7d8ca0a444a34069932ce450babce37094f20b",
  "builds": "142c64a63890dd75fe13e32a30574a0f8cc00484574c1dd4917a279620b864ea",
  "previous": "4434acec9bae1c1cbd5923aa4a46fe62301e0749760ea80ff14173a548c18842",
  "warnings": "dd9d120c9610342fb51dff5031d9ff953a16bd36d1b05299c1f1fcc62297b208",
  "observed": "9528fe412113472613f421b763e2aa1697f152826b28da3702dc346d1407ec0b",
  "logged": "1c82fad3b543864c9bb540227e94a8a714382281592b3541e498d5548aae92ea",
  "requests": "c0c5ee2a0493bde5ad1c68a8916c87d3bcc7e3f31762b6176cf17977ba78075f",
  "reads": "2bf4389728889b71a041b18dff006a970593c947ac83c5c160e69f4268325b3f",
  "prior": "2f25c2977e02f39ff46768463735a6ea5b25b40838c49600dc4e131ffe57c3bb",
  "controls": "978fa7b4ec176b5f22379d59d66d92229d5d10a8f2bd1d834b32cac082574acd",
  "coverage": "3c9925ee754a468144cae49588f7e9d9519951f8c0cd11caba77970aa47209b7",
  "counts": "591199fc6fa7a88eec07db6be611809177f1bda45c003844e44ff0a7d6d54042",
  "targets": "5777b4bf32f4418ed5484668be7456d55e8c35d1a877874c93bc85471ce8dafb",
  "runs": "5217a4be22ac77020050ea096744007a148d1a8f451c695379c45d7bb085e15a",
  "model-queries": "45964289e4ec83d0ed02249652892f0ab814dfd47764b344b0742a3edcfe6447"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('a11-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function validateEarlier(db,models){
  assert.deepEqual(db.builds,[
    {"source":"T35/a11","recording_sha256":"0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4","base_sha256":"4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7","donor_sha256":"-","registry":"5334","states":"16562","checks":"332","reports":"332","outside":"0","game_end":"16559","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"5","mesh_warnings":"160","warnings":"270"},
    {"source":"T42/a11","recording_sha256":"cf9fa21d7380590a5636e7970983d2608dda862ef6f56fc184b4c50f6eb487ce","base_sha256":"99b1bbd5669a816656a46dd1ba9feb692f97ff1aa1f23651f4f8097a64ed7bfa","donor_sha256":"-","registry":"5334","states":"17646","checks":"353","reports":"353","outside":"0","game_end":"17643","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"11","mesh_warnings":"-","warnings":"150"},
    {"source":"T42/b11","recording_sha256":"0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4","base_sha256":"4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7","donor_sha256":"7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f","registry":"5334","states":"16318","checks":"327","reports":"332","outside":"5","game_end":"16315","ended":"True","exit":"1","crash":"False","mismatches":"27","first_mismatch":"15000","errors":"2","mesh_warnings":"161","warnings":"290"},
    {"source":"T42/c11","recording_sha256":"a0f7990bc621d0f2fd34893e2871be78e5b30beb3216b8eb1705460cede6b09a","base_sha256":"7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f","donor_sha256":"-","registry":"5334","states":"17786","checks":"356","reports":"356","outside":"0","game_end":"17783","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"18","mesh_warnings":"-","warnings":"168"}
  ])
  assert.deepEqual(db.previous,[
    {"source":"T35/a11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B02","prior_status":"error","prior_calls":"1","index":"4","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_02","prior_status":"error","prior_calls":"1","index":"21","hits":"8","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B01","prior_status":"error","prior_calls":"2","index":"1","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"uaa0204","model":"/units/uaa0204/uaa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_R","prior_status":"error","prior_calls":"1","index":"3","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"url0202","model":"/units/url0202/url0202_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle02","prior_status":"error","prior_calls":"8","index":"6","hits":"158","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","prior_status":"error","prior_calls":"1","index":"14","hits":"3","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_02","prior_status":"error","prior_calls":"1","index":"21","hits":"8","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","prior_status":"error","prior_calls":"1","index":"5","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/b11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B04","prior_status":"error","prior_calls":"1","index":"2","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/b11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_03","prior_status":"error","prior_calls":"1","index":"20","hits":"8","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_03","prior_status":"error","prior_calls":"4","index":"20","hits":"8","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"xsa0204","model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_L","prior_status":"error","prior_calls":"1","index":"1","hits":"2","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Right","prior_status":"error","prior_calls":"2","index":"15","hits":"3","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B04","prior_status":"error","prior_calls":"1","index":"2","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","prior_status":"error","prior_calls":"1","index":"5","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"uea0304","model":"/units/uea0304/uea0304_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","prior_status":"error","prior_calls":"9","index":"8","hits":"0","misses":"0","errors":"0","invalid":"0"}
  ])
  const sources=['T35/a11','T42/a11','T42/b11','T42/c11']
  assert.deepEqual(db.builds.map(r=>r.source),sources)
  for(const b of db.builds){
    const overlay=b.source==='T42/b11'
    const old=one(spec(b.source+'-playback.tsv').filter(r=>r.role===(overlay?'overlay':'reader')))
    const inputs=overlay?one(spec('T42/b11-inputs.tsv')):old
    assert.deepEqual([b.recording_sha256,b.base_sha256,b.donor_sha256],
      [inputs.recording_sha256,overlay?inputs.base_sha256:inputs.manifest_sha256,overlay?inputs.donor_sha256:'-'])
    assert.deepEqual([b.registry,b.states,b.checks,b.game_end,b.mismatches,b.warnings],
      [old.registry,old.states,old.checks,old.game_end,old.mismatches,old.warnings])
    assert.equal(b.mesh_warnings,old.mesh_warnings??'-')
    if(overlay){
      assert.deepEqual([b.ended,b.exit,b.crash,b.reports,b.outside,b.first_mismatch],
        [old.ended,old.exit,old.crash,old.reports,old.outside,old.first_mismatch])
    }else{
      const trial=one(spec(b.source+'-trial.tsv'))
      assert.deepEqual([b.ended,b.exit,b.crash,b.reports,b.outside,b.first_mismatch],['True','0','False',trial.reports,'0','-'])
    }
    const required=spec(b.source+'-requests.tsv')
    const records=db.previous.filter(r=>r.source===b.source)
    assert.equal(required.length,records.length)
    assert.equal(+b.errors,required.reduce((n,r)=>n+Number(r.calls),0))
    for(const r of records){
      const ref=one(required.filter(t=>t.model===r.model&&t.selector===r.selector))
      assert.deepEqual([r.unit,r.api,r.arg,r.rule,r.kind,r.prior_status,r.prior_calls],
        [ref.unit,ref.api,ref.arg,ref.rule,ref.kind,ref.status,ref.calls])
      const q=earlier.filter(t=>t.q.model===r.model&&t.q.kind==='string'&&t.q.selector===r.selector)
      assert(q.length&&q.every(t=>t.q.status==='hit'&&t.q.index===r.index))
      assert([r.hits,r.misses,r.errors,r.invalid].every(v=>/^\d+$/.test(v)))
      const errors=db.requests.filter(t=>t.model===r.model&&t.selector===r.selector&&t.api===r.api)
      assert.equal(+r.errors,errors.reduce((n,t)=>n+Number(t.calls),0))
      if([r.hits,r.misses,r.invalid,r.errors].some(v=>+v>0))assert(db.reads.some(t=>t.model===r.model&&+t.reads>0))
      models.add(r.model)
    }
  }
  assert.deepEqual(db.reads,[
    {"role":"reader","model":"/units/xsa0204/xsa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/xsa0204/xsa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/xsa0204/xsa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/ura0203/ura0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/ura0203/ura0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/ura0203/ura0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/url0202/url0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/url0202/url0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/url0202/url0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"t16-plain","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"reader","model":"/units/uea0304/uea0304_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/uea0304/uea0304_lod0.scm","source":"-","reads":"0"},
    {"role":"t16-plain","model":"/units/uea0304/uea0304_lod0.scm","source":"-","reads":"0"}
  ])
  for(const model of models){
    const first=one(db.reads.filter(r=>r.model===model&&r.role==='reader'))
    assert.equal(first.source,+first.reads>0?'sim-20':'-')
    if(db.requests.some(t=>t.model===model))assert(+first.reads>0)
    assert.deepEqual(db.reads.filter(r=>r.model===model),roles.map(role=>({...first,role})))
  }
  assert.equal(db.reads.length,models.size*roles.length)
}

function verify(db){
  const trial=one(db.trial)
  assert.deepEqual(trial,{case:'A11',field:'albatross_cut',players:'8',seed:'4165',focus:'-1',live_states:'18260',
    live_checks:'366',reports:'366',missing_reports:'0',same_beat_reports:'5',reader_tail:'2',failed:'false',
    server_warnings:'151',server_selector_errors:'5'})
  assert.equal(Math.ceil(+trial.live_states/50),+trial.live_checks)
  assert.equal(+trial.reports+Number(trial.missing_reports),+trial.live_checks)
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
  for(const w of db.warnings){
    const server=w.role==='server',isolated=['observer','t16-plain'].includes(w.role)
    assert.deepEqual([w.selector,w.discarded,w.preferences,w.location,w.ai_fault,w.other,w.startup],
      ['5','112','1','3','0',server?'30':'32',isolated?'1':'0'])
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    if(server){assert.equal(w.total,trial.server_warnings);continue}
    const p=one(db.playback.filter(r=>r.role===w.role))
    assert.deepEqual([p.case,p.recording_sha256,p.manifest_sha256,p.registry,p.checks],['A11',recording,manifest,registry,trial.live_checks])
    assert.equal(+p.states,+trial.live_states+Number(trial.reader_tail))
    assert.equal(+p.game_end,+trial.live_states-1)
    assert.deepEqual([p.mismatches,p.selector_errors,p.warnings],['0',w.selector,w.total])
  }
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"A11","rows":"3754371","errors":"5","invalid":"0","ordinary_misses":"1107"})
  assert.equal(observed.errors,trial.server_selector_errors)
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.equal(db.logged.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"api":"cfunc_CreateTrailL","selector":"Contrail_R","reported":"xsa0204","calls":"2"},
    {"api":"cfunc_CreateTrailL","selector":"Exhaust_Right","reported":"ura0203","calls":"1"},
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Left_Muzzle02","reported":"-","calls":"1"},
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Right_Muzzle02","reported":"-","calls":"1"}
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
    {"case":"A11","unit":"xsa0204","reported":"xsa0204","model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_R","status":"error","calls":"2","control":"final4"},
    {"case":"A11","unit":"ura0203","reported":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Right","status":"error","calls":"1","control":"final3"},
    {"case":"A11","unit":"xsa0203","reported":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Left_Muzzle02","status":"error","calls":"1","control":"final4"},
    {"case":"A11","unit":"xsa0203","reported":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Right_Muzzle02","status":"error","calls":"1","control":"final4"}
  ])
  validateEarlier(db,models)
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
  assert.deepEqual(db.prior??[],prior)
  for(const item of prior){
    const b=one(bounds.filter(r=>r.vpath===item.model))
    assert.equal(b.provider,'units.scd')
    if(item.status==='hit')assert(/^\d+$/.test(item.index)&&+item.index<+b.bone_count)
    else assert.deepEqual([item.status,item.index],['miss','-'])
  }
  assert.deepEqual(prior.map(r=>[r.unit,r.source,r.selector]),[
    ['xsa0203','T46/a30-model-queries.tsv','Left_Muzzle02'],
    ['xsa0203','T46/a30-model-queries.tsv','Right_Muzzle02']
  ])
  assert.deepEqual(prior.map(r=>[r.index,r.status]),[['8','hit'],['10','hit']])
  const measured=spec('T46/a30-targets.tsv').filter(r=>r.unit==='xsa0203')
  for(const r of prior){
    const p=one(measured.filter(t=>t.selector===r.selector))
    assert.deepEqual([p.test,p.model,p.index,p.prior],[r.control,r.model,r.index,'-'])
  }
  const arms=spec('T46/a30-controls.tsv').filter(r=>r.test==='final4')
  assert.equal(arms.length,4)
  const src=one(sources.filter(r=>r.test==='final4'))
  for(const provider of ['reference','sim-11']){
    const pair=arms.filter(r=>r.provider===provider)
    const plain=one(pair.filter(r=>r.observer==='false'))
    const observed=one(pair.filter(r=>r.observer==='true'))
    assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
      [src.replay_sha256,registry,'61','2','2'])
    assert.deepEqual(observed,{...plain,observer:'true',validity:String(provider==='reference')})
  }
  assert.deepEqual(fresh.map(r=>[r.unit,r.selector,r.control]),[
    ['xsa0204','Contrail_R','final4'],['ura0203','Exhaust_Right','final3']
  ])
  assert.equal(fresh.length,db['model-queries'].length)
  assert.equal(fresh.length,db.targets.length)
  assert.deepEqual(db['model-queries'],[
    {"model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Exhaust_Right","index":"4","status":"hit","tests":"final3"},
    {"model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Contrail_R","index":"2","status":"hit","tests":"final4"}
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
    {"test":"final3","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"},
    {"test":"final4","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}
  ])
  assert.deepEqual(db.coverage,[
    {"test":"final3","reports":"1","first_missing":"50","beat_50_prior_advances":"-"},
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
    for(const provider of ['sim-20','reference']){
      const both=controls.filter(r=>r.provider===provider)
      const plain=one(both.filter(r=>r.observer==='false'))
      const observed=one(both.filter(r=>r.observer==='true'))
      assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
        [source.replay_sha256,registry,run.states,run.checks,coverage.reports])
      assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
      const mismatches=provider==='sim-20'&&coverage.reports==='2'&&run.first_check_difference==='50'?'1':'0'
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
  d=>{d.trial[0].reports='365'},
  d=>{d.trial[0].focus='1'},
  d=>{d.playback[2].states='18260'},
  d=>{d.playback[1].recording_sha256=manifest},
  d=>{d.playback[1].mismatches='1'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].ai_fault='1'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.builds[2].outside='0'},
  d=>{d.builds[1].recording_sha256=recording},
  d=>{d.previous.pop()},
  d=>{d.previous[0].hits='9999'},
  d=>{d.previous[1].prior_status='hit'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[1].calls='0'},
  d=>{d.prior=[d.requests[0]]},
  d=>{d.prior[0].source='T35/model-queries.tsv'},
  d=>{d.prior[1].index='9999'},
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
console.log('T48 A11 verified',one(data.observed).errors,'errors,',new Set((data.prior??[]).map(r=>fieldKey(r.model,r.selector))).size,'prior pairs,',data.targets.length,'new lookups and',negatives.length,'negative checks.')
