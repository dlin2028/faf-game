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
const a11=process.argv[3]
const spec=f=>f.startsWith('T48/a11-')&&a11?table(f.slice(4),a11):table(f,fixtures)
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
    "T46/a30-model-queries.tsv",
    "T48/a11-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const input={
  case:'B11',
  recording_sha256:'0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4',
  base_sha256:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  donor_sha256:'090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965',
  overlay_files:'16'
}
for(const r of spec('T35/a11-playback.tsv')){
  assert.deepEqual([r.case,r.recording_sha256,r.manifest_sha256],['A11',input.recording_sha256,input.base_sha256])
}
const oldInput=one(spec('T42/b11-inputs.tsv'))
assert.equal(oldInput.recording_sha256,input.recording_sha256)
assert.equal(oldInput.base_sha256,input.base_sha256)
assert.notEqual(oldInput.donor_sha256,input.donor_sha256)
const oldInterval=one(spec('T42/b11-intervals.tsv').filter(r=>r.role==='overlay'&&r.versus==='reader'))
assert.deepEqual([oldInterval.first_state,oldInterval.first_check,oldInterval.states_different,
  oldInterval.checks_different,oldInterval.missing_states,oldInterval.missing_checks],
  ['14952','15000','1366','27','244','5'])
const freshTrial=one(spec('T48/a11-trial.tsv'))
assert.deepEqual([freshTrial.field,freshTrial.players,freshTrial.seed,freshTrial.focus],
  ['albatross_cut','8','4165','-1'])
const roles=['original','overlay','observer','plain']
const published={
  "inputs": "7a6ba4064a11dd9c3d6cb7b6e995bd7056aa82ff0574d7f524b0108041aec747",
  "intervals": "9f8229c64d9ace17a3df4007ed6b8ac9015a0a1e2169b010328f77b746f43503",
  "mounted": "c5d68fb84b21fbfc36cf03598ab3c0852a235658395e3dda9ca301be6e40de2b",
  "playback": "1ef0e57c924660821075898156f8ffdb8fd989f7c0f2df887d0c8500b6f5042b",
  "builds": "3a485a84217829e94be9b85d88d85bb33ebcb3837d4b9e7958dd1fce2d92f252",
  "previous": "320abb2a400dec81d75b40d5bc2aab9511ec5f1440326de6e79ddb78baaf2c88",
  "warnings": "8b2d7e52c1249f691b2c39cfbb7c18ce167fa0169f8960c5bb0662370e574edc",
  "observed": "a50210664156e29d5e2b3d21085b990e89ae33524c5e803344431d956c984ae1",
  "logged": "f8c2a391dc9b8a0175d482016adbdae86b54423057b36740e61f4c39295c1b9f",
  "requests": "17268f14434c4176a4258ed129f53c202160ea74fe095a640e73c1a73400558c",
  "reads": "60d265eb5502570efe61ecb9ac876652c6f80034c9469d8d02fb113df0d309ea",
  "prior": "a58d94a52e2b10a0c92a6623ac35e32ab0cbd8d7f0261c6d5bd40dd886858e7c"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('b11-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function validateEarlier(db,models){
  assert.deepEqual(db.builds,[
    {"source":"T35/a11","recording_sha256":"0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4","base_sha256":"4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7","donor_sha256":"-","registry":"5334","states":"16562","checks":"332","reports":"332","outside":"0","game_end":"16559","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"5","mesh_warnings":"160","warnings":"270"},
    {"source":"T42/a11","recording_sha256":"cf9fa21d7380590a5636e7970983d2608dda862ef6f56fc184b4c50f6eb487ce","base_sha256":"99b1bbd5669a816656a46dd1ba9feb692f97ff1aa1f23651f4f8097a64ed7bfa","donor_sha256":"-","registry":"5334","states":"17646","checks":"353","reports":"353","outside":"0","game_end":"17643","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"11","mesh_warnings":"-","warnings":"150"},
    {"source":"T42/b11","recording_sha256":"0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4","base_sha256":"4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7","donor_sha256":"7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f","registry":"5334","states":"16318","checks":"327","reports":"332","outside":"5","game_end":"16315","ended":"True","exit":"1","crash":"False","mismatches":"27","first_mismatch":"15000","errors":"2","mesh_warnings":"161","warnings":"290"},
    {"source":"T42/c11","recording_sha256":"a0f7990bc621d0f2fd34893e2871be78e5b30beb3216b8eb1705460cede6b09a","base_sha256":"7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f","donor_sha256":"-","registry":"5334","states":"17786","checks":"356","reports":"356","outside":"0","game_end":"17783","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"18","mesh_warnings":"-","warnings":"168"},
    {"source":"T48/a11","recording_sha256":"ccb32c6d063caf9113d1f2c16c7e2e221dfc91eda2c13f66ddecf1f9559a644f","base_sha256":"090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965","donor_sha256":"-","registry":"5334","states":"18262","checks":"366","reports":"366","outside":"0","game_end":"18259","ended":"True","exit":"0","crash":"False","mismatches":"0","first_mismatch":"-","errors":"5","mesh_warnings":"-","warnings":"153"}
  ])
  assert.deepEqual(db.previous,[
    {"source":"T35/a11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B02","prior_status":"error","prior_calls":"1","index":"4","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_02","prior_status":"error","prior_calls":"1","index":"21","hits":"4","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B01","prior_status":"error","prior_calls":"2","index":"1","hits":"3","misses":"0","errors":"0","invalid":"0"},
    {"source":"T35/a11","unit":"uaa0204","model":"/units/uaa0204/uaa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_R","prior_status":"error","prior_calls":"1","index":"3","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"url0202","model":"/units/url0202/url0202_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle02","prior_status":"error","prior_calls":"8","index":"6","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","prior_status":"error","prior_calls":"1","index":"14","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_02","prior_status":"error","prior_calls":"1","index":"21","hits":"4","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/a11","unit":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","prior_status":"error","prior_calls":"1","index":"5","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/b11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B04","prior_status":"error","prior_calls":"1","index":"2","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/b11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_03","prior_status":"error","prior_calls":"1","index":"20","hits":"4","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"drl0204","model":"/units/drl0204/drl0204_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_03","prior_status":"error","prior_calls":"4","index":"20","hits":"4","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"xsa0204","model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_L","prior_status":"error","prior_calls":"1","index":"1","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Right","prior_status":"error","prior_calls":"2","index":"15","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"dra0202","model":"/units/dra0202/dra0202_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"B04","prior_status":"error","prior_calls":"1","index":"2","hits":"1","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Left","prior_status":"error","prior_calls":"1","index":"5","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T42/c11","unit":"uea0304","model":"/units/uea0304/uea0304_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_Left","prior_status":"error","prior_calls":"9","index":"8","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T48/a11","unit":"xsa0204","model":"/units/xsa0204/xsa0204_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Contrail_R","prior_status":"error","prior_calls":"2","index":"2","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T48/a11","unit":"ura0203","model":"/units/ura0203/ura0203_lod0.scm","api":"cfunc_CreateTrailL","arg":"2","rule":"extended","kind":"string","selector":"Exhaust_Right","prior_status":"error","prior_calls":"1","index":"4","hits":"0","misses":"0","errors":"0","invalid":"0"},
    {"source":"T48/a11","unit":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Left_Muzzle02","prior_status":"error","prior_calls":"1","index":"8","hits":"0","misses":"0","errors":"1","invalid":"0"},
    {"source":"T48/a11","unit":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Right_Muzzle02","prior_status":"error","prior_calls":"1","index":"10","hits":"0","misses":"0","errors":"1","invalid":"0"}
  ])
  const sources=['T35/a11','T42/a11','T42/b11','T42/c11','T48/a11']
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
      assert.deepEqual([old.first_outside,old.last_outside],['16350','16550'])
      assert.equal(+b.errors,+old.emitter_errors+Number(old.trail_errors))
    }else{
      const trial=one(spec(b.source+'-trial.tsv'))
      assert.deepEqual([b.ended,b.exit,b.crash,b.reports,b.outside,b.first_mismatch],['True','0','False',trial.reports,'0','-'])
      assert.equal(b.errors,old.selector_errors)
      assert.equal(trial.failed,'false')
      assert.equal(+b.states,+trial.live_states+Number(trial.reader_tail))
      assert.equal(b.checks,trial.live_checks)
      assert.equal(+b.game_end,+trial.live_states-1)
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
      if([r.hits,r.misses,r.invalid,r.errors].some(v=>+v>0))assert(db.reads.some(t=>t.role==='observer'&&t.model===r.model&&+t.reads>0))
      models.add(r.model)
    }
  }
  assert.deepEqual(db.reads,[
    {"role":"original","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/xsa0203/xsa0203_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/dra0202/dra0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/drl0204/drl0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/uaa0204/uaa0204_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/url0202/url0202_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/url0202/url0202_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/url0202/url0202_lod0.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/url0202/url0202_lod0.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/ura0203/ura0203_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/ura0203/ura0203_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/ura0203/ura0203_lod0.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/ura0203/ura0203_lod0.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xsa0204/xsa0204_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/xsa0204/xsa0204_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/xsa0204/xsa0204_lod0.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/xsa0204/xsa0204_lod0.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/uea0304/uea0304_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/uea0304/uea0304_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/uea0304/uea0304_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/uea0304/uea0304_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/dra0202/dra0202_lod1.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/dra0202/dra0202_lod1.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/dra0202/dra0202_lod1.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/dra0202/dra0202_lod1.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xsa0203/xsa0203_lod1.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/xsa0203/xsa0203_lod1.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/xsa0203/xsa0203_lod1.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/xsa0203/xsa0203_lod1.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xsb3202/xsb3202_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/xsb3202/xsb3202_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/xsb3202/xsb3202_lod0.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/xsb3202/xsb3202_lod0.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xsb3202/xsb3202_lod1.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/xsb3202/xsb3202_lod1.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/xsb3202/xsb3202_lod1.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/xsb3202/xsb3202_lod1.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/xss0202/xss0202_lod0.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/xss0202/xss0202_lod0.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/xss0202/xss0202_lod0.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/xss0202/xss0202_lod0.scm","source":"-","reads":"0"},
    {"role":"original","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"observer","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"plain","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-20","reads":"1"},
    {"role":"original","model":"/units/uel0205/uel0205_lod1.scm","source":"-","reads":"0"},
    {"role":"overlay","model":"/units/uel0205/uel0205_lod1.scm","source":"-","reads":"0"},
    {"role":"observer","model":"/units/uel0205/uel0205_lod1.scm","source":"-","reads":"0"},
    {"role":"plain","model":"/units/uel0205/uel0205_lod1.scm","source":"-","reads":"0"}
  ])
  assert.deepEqual(db.mounted,[
    {"model":"/units/dra0202/dra0202_lod0.scm","operations":"1"},
    {"model":"/units/dra0202/dra0202_lod1.scm","operations":"0"},
    {"model":"/units/drl0204/drl0204_lod0.scm","operations":"1"},
    {"model":"/units/uaa0204/uaa0204_lod0.scm","operations":"1"},
    {"model":"/units/xsa0203/xsa0203_lod0.scm","operations":"1"},
    {"model":"/units/xsa0203/xsa0203_lod1.scm","operations":"0"},
    {"model":"/units/url0202/url0202_lod0.scm","operations":"0"},
    {"model":"/units/xsb3202/xsb3202_lod0.scm","operations":"0"},
    {"model":"/units/xsb3202/xsb3202_lod1.scm","operations":"0"},
    {"model":"/units/xss0202/xss0202_lod0.scm","operations":"0"},
    {"model":"/units/uel0205/uel0205_lod0.scm","operations":"1"},
    {"model":"/units/uel0205/uel0205_lod1.scm","operations":"0"},
    {"model":"/units/xaa0202/xaa0202_lod0.scm","operations":"1"},
    {"model":"/units/ura0203/ura0203_lod0.scm","operations":"0"},
    {"model":"/units/uea0304/uea0304_lod0.scm","operations":"1"},
    {"model":"/units/xsa0204/xsa0204_lod0.scm","operations":"0"}
  ])
  assert.equal(db.mounted.length,+input.overlay_files)
  assert.equal(new Set(db.mounted.map(r=>r.model)).size,+input.overlay_files)
  assert.equal(db.mounted.filter(r=>r.operations==='0').length,9)
  for(const r of db.mounted){
    if(!bounds.some(b=>b.vpath===r.model)){
      assert.equal(r.operations,'0')
      assert(r.model.endsWith('_lod1.scm'))
      assert(db.mounted.some(t=>t.model.split('/')[2]===r.model.split('/')[2]&&bounds.some(b=>b.vpath===t.model)))
    }
    models.add(r.model)
  }
  assert.equal(db.reads.length,models.size*roles.length)
  for(const model of models){
    const original=one(db.reads.filter(r=>r.model===model&&r.role==='original'))
    const overlay=one(db.reads.filter(r=>r.model===model&&r.role==='overlay'))
    const mounted=db.mounted.find(t=>t.model===model)
    assert.equal(original.source,original.reads==='0'?'-':'sim-11')
    if(mounted)assert.equal(overlay.reads,mounted.operations)
    assert.equal(overlay.source,overlay.reads==='0'?'-':mounted?'sim-20':'sim-11')
    if(db.requests.some(t=>t.model===model))assert(+overlay.reads>0)
    for(const role of ['observer','plain']){
      const r=one(db.reads.filter(t=>t.model===model&&t.role===role))
      assert.deepEqual(r,{...overlay,role})
    }
  }
}
function verify(db){
  assert.deepEqual(db.inputs,[input])
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),roles)
  for(const p of db.playback){
    const original=p.role==='original'
    const isolated=['observer','plain'].includes(p.role)
    const w=one(db.warnings.filter(r=>r.role===p.role))
    assert.deepEqual([p.registry,p.checks,p.reports,p.crash],[registry,'332','332','False'])
    assert.deepEqual([p.states,p.game_end,p.ended,p.exit,p.mismatches,p.first_mismatch],original?
      ['16562','16559','True','0','0','-']:['16558','16555','True','1','32','15000'])
    assert.equal(w.startup,isolated?'1':'0')
    assert.equal(w.selector,original?'5':'2')
    assert.equal(p.selector_errors,w.selector)
    assert.equal(w.checksum,p.mismatches)
    assert.equal(w.total,p.warnings)
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    assert.equal(+p.warnings,(original?270:304)+Number(w.startup))
    assert.deepEqual([w.mesh_warnings,w.discarded,w.preferences,w.location,w.other],
      [original?'160':'165',original?'80':'79','1','4',original?'20':'21'])
  }
  const intervals=[]
  for(const role of roles.slice(1))for(const versus of ['server','reader','overlay']){
    if(role===versus)continue
    const overlay=versus==='overlay'
    const n=16558, missing=versus==='server'?2:overlay?0:4
    intervals.push({role,versus,states_compared:String(n),states_different:overlay?'0':String(n-14952),
      first_state:overlay?'-':'14952',missing_states:String(missing),extra_states:'0',checks_compared:'332',
      checks_different:overlay?'0':'32',first_check:overlay?'-':'15000',missing_checks:'0',extra_checks:'0'})
  }
  assert.deepEqual(db.intervals,intervals)
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"B11","rows":"2859527","errors":"2","invalid":"0","ordinary_misses":"1023"})
  assert.equal(observed.errors,'2')
  assert.equal(observed.invalid,'0')
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"selector":"Left_Muzzle02","api":"cfunc_CreateAttachedEmitterL","reported":"-","calls":"1"},
    {"selector":"Right_Muzzle02","api":"cfunc_CreateAttachedEmitterL","reported":"-","calls":"1"}
  ])
  assert.equal(db.logged.length,2)
  for(const warning of db.logged){
    const request=one(db.requests.filter(r=>r.api===warning.api&&r.selector===warning.selector))
    assert.equal(request.calls,warning.calls)
    assert.equal(request.calls,'1')
    if(warning.reported!=='-')assert.equal(request.reported,warning.reported)
  }
  const pairs=new Map()
  const models=new Set()
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['B11','2','extended','string','error'])
    pairs.set(fieldKey(r.model,r.selector),r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"B11","unit":"xsa0203","reported":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Left_Muzzle02","status":"error","calls":"1","control":"final4"},
    {"case":"B11","unit":"xsa0203","reported":"xsa0203","model":"/units/xsa0203/xsa0203_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Right_Muzzle02","status":"error","calls":"1","control":"final4"}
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
      prior.push({case:'B11',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.equal(fresh.length,0)
  assert.deepEqual(prior.map(t=>({...t,case:'A11'})),spec('T48/a11-prior.tsv'))
  assert.deepEqual(prior.map(r=>[r.unit,r.selector,r.source,r.index,r.status]),[
    ['xsa0203','Left_Muzzle02','T46/a30-model-queries.tsv','8','hit'],
    ['xsa0203','Right_Muzzle02','T46/a30-model-queries.tsv','10','hit']
  ])
  const measurements=spec('T46/a30-targets.tsv').filter(t=>t.unit==='xsa0203')
  const measured=one(spec('T46/a30-counts.tsv').filter(t=>t.unit==='xsa0203'))
  assert.deepEqual([measured.model,measured.test,+measured.count],[prior[0].model,'final4',measurements.length])
  assert.equal(measurements.length,2)
  for(const hit of prior){
    const target=one(measurements.filter(t=>t.selector===hit.selector))
    assert.deepEqual([target.test,target.model,target.index,target.prior],[hit.control,hit.model,hit.index,'-'])
    const limit=one(bounds.filter(r=>r.vpath===hit.model))
    assert.equal(limit.provider,'units.scd')
    assert(+hit.index<+limit.bone_count)
  }
  const controls=spec('T46/a30-controls.tsv').filter(t=>t.test==='final4')
  assert.equal(controls.length,4)
  const controlRun=one(spec('T46/a30-runs.tsv').filter(t=>t.test==='final4'))
  assert.deepEqual([controlRun.states,controlRun.checks,controlRun.first_state_difference,
    controlRun.first_check_difference],['61','2','5','50'])
  const src=one(sources.filter(t=>t.test==='final4'))
  for(const provider of ['sim-11','reference']){
    const pair=controls.filter(r=>r.provider===provider)
    const plain=one(pair.filter(r=>r.observer==='false'))
    const observed=one(pair.filter(r=>r.observer==='true'))
    assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
      [src.replay_sha256,registry,'61','2','2'])
    assert.deepEqual([plain.ended,plain.mismatches,plain.model_reads,plain.validity],
      ['False',provider==='reference'?'0':'1',controlRun.units,'-'])
    assert.deepEqual(observed,{...plain,observer:'true',validity:String(provider==='reference')})
  }
  assert(!Object.hasOwn(db,'model-queries'))
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('b11-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.inputs[0].donor_sha256=oldInput.donor_sha256},
  d=>{d.playback[2].states='16562'},
  d=>{d.playback[3].game_end='16559'},
  d=>{d.playback[1].mismatches='0'},
  d=>{d.playback[1].exit='0'},
  d=>{d.playback[3].reports='327'},
  d=>{d.playback[3].crash='True'},
  d=>{d.intervals[0].states_different='0'},
  d=>{d.intervals[1].first_check='-'},
  d=>{d.intervals.at(-1).first_state='14952'},
  d=>{d.intervals[0].missing_states='0'},
  d=>{d.previous.pop()},
  d=>{d.previous[1].hits='9999'},
  d=>{d.previous.find(r=>r.unit==='ura0203'&&r.selector==='Exhaust_Right').hits='1'},
  d=>{d.builds[2].outside='0'},
  d=>{d.mounted.find(t=>t.operations==='0').operations='1'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].checksum='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[1].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[0].reported='-'},
  d=>{d.requests[0].arg='1'},
  d=>{d.requests[0].calls='2'},
  d=>{d.prior[0].source='T35/unknown.tsv'},
  d=>{d.prior.pop()},
  d=>{d.prior[1].index='9999'},
  d=>{d.prior[0].control='final0'},
  d=>{d['model-queries']=[d.prior[0]]}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T48 B11 verified two failed emitters, two earlier controls and',negatives.length,'negative checks.')
