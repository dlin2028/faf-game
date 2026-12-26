import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const initial=process.argv[3]||import.meta.dirname
const text=(name,dir=import.meta.dirname)=>readFileSync(join(dir,name+'.tsv'),'utf8').replaceAll('\r\n','\n')
function rows(name,dir=import.meta.dirname){
  const [header,...lines]=text(name,dir).trimEnd().split('\n')
  const fields=header.split('\t')
  assert.equal(new Set(fields).size,fields.length)
  return lines.map(line=>{
    const cells=line.split('\t')
    assert.equal(fields.length,cells.length)
    assert(cells.every(s=>s.length>0))
    return Object.fromEntries(fields.map((f,i)=>[f,cells[i]]))
  })
}
const one=items=>{assert.equal(items.length,1);return items[0]}
const sum=(items,key)=>items.reduce((n,r)=>n+Number(r[key]),0)
const hash=s=>createHash('sha256').update(s).digest('hex')
const catalog=rows('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
assert.equal(catalog[13].case,'A14')
assert.equal(catalog[13].id,'whelk_shoals')
assert.equal(catalog[13].slots,'8')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const actors=rows('T06/actors',fixtures)
const replay=rows('T06/runs',fixtures)
const limits=rows('../model-limits',fixtures)
const previous=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']
  .flatMap(id=>rows(id+'/model-queries',fixtures))
  .concat(...['','a06-','a09-','a10-'].map(prefix=>rows(prefix+'model-queries',initial)))
assert.equal(previous.length,7993)
assert.equal(previous.filter(r=>r.status==='miss').length,366)
assert.equal(previous.filter(r=>r.status==='count').length,142)
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='35467147210087141dfba7d9fc073c66bcb8da19fc7f0f12531ea7848bc435c9'
const published={
  "playback": "8c9e797de70982cefa38759b79145380d5be8f356f71d68d7bd59cc81aca3585",
  "trial": "8689ca15fa15f434b9a94eb5e1660031334f6106eaa0d8bdbb9f274286fa616a",
  "observed": "18c402d70ff8229ce97adbe748f49b4bd305efa23ac9b803191306423c19dc8f",
  "requests": "5cc2596b89a3fb5b78784dc8c52cc0e6c6239ebe5536c8253df7495ff395bfcf",
  "reads": "7e529d84e4c8224aa1f8771825070f1c4fa4a7427b5400ea6b5d3cc61d13dd5f",
  "controls": "5ef675d26431534dc438e2cb16a1e68b4f9162f803cec8116716cd414dc69432",
  "counts": "eaefe30e979f5ebc691a6ee85900811255fb51133505e7b335f5ad2da0c5133c",
  "targets": "2bac7fceb8acef6a90c8613d4bd5ba837b911c14663d1a177829856cd98ad151",
  "runs": "f04f50f3355df216e88eb52a9f199bec2f2e5fa1a10b161300471fd7157dd768",
  "reports": "9cc1e36b081a107c2f7975e8c274a9efb61fb12dc9d1a3b68165bc7cd289453e",
  "model-queries": "47bfd4c0eb111bf2145b5678026f14e71519a0379087d5d6af12f041b590a28c"
}
const baseline=one(rows('requests',initial))
const measured=one(rows('model-queries',initial))
assert.equal(baseline.unit,'uel0205')
assert.equal(baseline.selector,'Turret_Recoil_Left')
assert.equal(measured.model,baseline.model)
assert.equal(measured.selector,baseline.selector)
assert.equal(measured.index,'3')
assert.equal(measured.status,'hit')
const key=r=>r.model+' '+r.selector
const db=Object.fromEntries(Object.keys(published).map(k=>[k,rows('a14-'+k)]))
function verify(data){
  const {trial,playback,observed,requests,reads,controls,counts,targets,runs}=data
  const queries=data['model-queries']
  assert.deepEqual(trial,[{
    case:'A14',series_cases:'54',live_states:'17924',live_checks:'359',reports:'359',
    missing_report_beat:'-',reader_tail:'2',failed:'false',server_warnings:'238',server_selector_errors:'142',
  }])
  assert.deepEqual(playback,['reader','observer','t16-plain'].map(role=>({
    case:'A14',role,recording_sha256,manifest_sha256,registry,states:'17926',checks:'359',game_end:'17923',
    mismatches:'0',selector_errors:'142',warnings:role==='reader'?'238':'239',
  })))
  assert.deepEqual(observed,[{"case":"A14","rows":"3498965","errors":"142","invalid":"0","ordinary_misses":"1229"}])
  assert.equal(sum(requests,'calls'),+observed[0].errors)
  assert.equal(new Set(requests.map(r=>key(r)+' '+r.api+' '+r.arg)).size,requests.length)
  const models=[...new Set(requests.map(r=>r.model))]
  assert.equal(reads.length,models.length)
  assert.deepEqual(reads.map(r=>r.model),models)
  for(const r of requests){
    assert.equal(r.case,'A14')
    assert.equal(r.kind,'string')
    assert.equal(r.arg,'2')
    assert.equal(r.status,'error')
    assert(/^[1-9]\d*$/.test(r.calls))
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.test,owner.model],[r.unit,r.control,r.model])
    assert(r.reported==='-'||r.reported===r.unit)
    const access=one(reads.filter(m=>m.model===r.model))
    assert.equal(access.case,r.case)
    assert.deepEqual([access.reader,access.observer,access.t16_plain],['1','1','1'])
    if(r.api==='cfunc_CreateSliderL')assert.equal(r.rule,'actor')
    else assert.deepEqual([r.api,r.rule],['cfunc_CreateAttachedEmitterL','extended'])
  }
  const observedErrors=[
    ['uel0205','Turret_Recoil_Left','5'],
    ['xsb3202','XSB3102','123'],
    ['xss0202','Projectile01','2'],
    ['xss0202','Right_Turret01_Muzzle02','2'],
    ['url0202','Turret_Muzzle02','6'],
    ['xss0202','Left_Turret01_Muzzle02','2'],
    ['drl0204','Turret_Muzzle_02','2']
  ]
  assert.deepEqual(requests.map(r=>[r.unit,r.selector,r.calls]),observedErrors)
  for(const r of requests.filter(r=>r.api==='cfunc_CreateAttachedEmitterL')){
    assert.equal(r.reported,r.unit)
  }
  const repeated=one(requests.filter(r=>r.selector==='XSB3102'))
  assert.equal(repeated.unit,'xsb3202')
  assert.equal(repeated.calls,'123')
  const reused=one(requests.filter(r=>key(r)===key(baseline)))
  assert.deepEqual(reused,{...baseline,case:'A14',calls:'5'})
  const selected=requests.filter(r=>key(r)!==key(baseline))
  const fresh=[...new Set(selected.map(key))].sort()
  assert.deepEqual(queries.map(key).sort(),fresh)
  assert.deepEqual(targets.map(key).sort(),fresh)
  assert.equal(data.reports.length,4)
  const tests=[...new Set(selected.map(r=>r.control))].sort()
  assert.deepEqual(runs.map(r=>r.test),tests)
  assert.equal(counts.length,new Set(selected.map(r=>r.model)).size)
  assert.deepEqual(tests,['final3','final4'])
  assert.equal(queries.length,6)
  const slots=new Set()
  for(const q of queries){
    const request=selected.find(r=>key(r)===key(q))
    const t=one(targets.filter(r=>key(r)===key(q)))
    assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',request.control])
    assert.deepEqual([t.index,t.prior,t.unit,t.test],[q.index,'-',request.unit,q.tests])
    const bounds=one(limits.filter(r=>r.vpath===q.model))
    assert.equal(bounds.provider,'units.scd')
    const old=previous.filter(r=>r.model===q.model&&r.kind==='string')
    assert(!old.some(r=>r.selector===q.selector))
    if(q.index==='-'){
      assert.equal(q.status,'miss')
    }else{
      assert.equal(q.status,'hit')
      assert(/^\d+$/.test(q.index)&&+q.index<+bounds.bone_count)
      assert(!old.some(r=>r.index===q.index))
      const place=q.model+' '+q.index
      assert(!slots.has(place))
      slots.add(place)
    }
    const c=one(counts.filter(r=>r.model===q.model))
    assert.equal(c.test,t.test)
    assert.equal(c.unit,t.unit)
    const positions=targets.filter(r=>r.model===q.model).map(r=>+r.order)
    assert.deepEqual(positions,Array.from({length:+c.count},(_,i)=>i+1))
  }
  assert.equal(controls.length,4*tests.length)
  for(const r of runs){
    const group=counts.filter(c=>c.test===r.test)
    const source=one(replay.filter(s=>s.test===r.test))
    assert.equal(+r.units,group.length)
    assert.equal(+r.slots,sum(group,'count'))
    assert.equal(+r.states,+source.last_beat+1)
    assert.equal(r.checks,source.live_checks)
    const reports=data.reports.filter(a=>a.test===r.test)
    assert.deepEqual(reports.map(a=>a.beat),['0','50'])
    assert.equal(r.first_state_difference,r.test==='final3'?'1':'5')
    assert.equal(r.first_check_difference,'50')
    for(const a of reports){
      assert.match(a.reference,/^[a-f0-9]{32}$/)
      assert.match(a.sim11,/^[a-f0-9]{32}$/)
      assert.equal(a.reference===a.sim11,a.beat==='0')
      const missing=r.test==='final3'&&a.beat==='50'
      assert.equal(a.published,missing?'-':a.reference)
    }
    const rows=controls.filter(c=>c.test===r.test)
    assert.equal(rows.length,4)
    const results=new Set(queries.filter(q=>q.tests===r.test).map(q=>String(q.status==='hit')))
    for(const provider of ['sim-11','reference']){
      const plain=one(rows.filter(c=>c.provider===provider&&c.observer==='false'))
      assert.equal(plain.recording_sha256,source.replay_sha256)
      assert.equal(plain.registry,registry)
      assert.equal(plain.states,r.states)
      assert.equal(plain.checks,r.checks)
      assert.equal(plain.model_reads,r.units)
      assert.equal(plain.ended,'False')
      assert.equal(plain.validity,'-')
      const validity=provider==='sim-11'?'false':results.size>1?'mixed':[...results][0]
      assert.deepEqual(one(rows.filter(c=>c.provider===provider&&c.observer==='true')),{...plain,observer:'true',validity})
      const lane=provider==='reference'?'reference':'sim11'
      assert.equal(+plain.mismatches,reports.filter(a=>a.published!=='-'&&a.published!==a[lane]).length)
    }
  }
}
verify(db)
for(const [name,digest] of Object.entries(published))assert.equal(hash(text('a14-'+name)),digest)
const controls=[
  d=>{d.playback[2].states='17925'},
  d=>{d.trial[0].missing_report_beat='50'},
  d=>{d.reads[0].observer='0'},
  d=>{d.observed[0].ordinary_misses='0'},
  d=>{d.requests.find(r=>r.selector==='XSB3102').unit='xsb3102'},
  d=>{d.requests.find(r=>r.selector==='XSB3102').selector='XSB3202'},
  d=>{d.requests[0].calls='0'},
  d=>{d.controls[0].recording_sha256='0'.repeat(64)},
  d=>{d.controls[1].validity='-'},
  d=>{d.targets[0].prior='0'},
  d=>{d['model-queries'].push(measured)},
  d=>{d['model-queries'][0].index='999999'},
  d=>{d.counts.pop()},
  d=>{d.reports[1].published=d.reports[1].reference},
  d=>{d.reports[3].sim11=d.reports[3].reference},
  d=>{d.playback[1].warnings=d.playback[0].warnings},
  d=>{d.requests.find(r=>r.unit==='drl0204').selector='Turret_Muzzle02'},
  d=>{d.requests.find(r=>r.unit==='xss0202').reported='-'}
]
for(const mutate of controls){
  const bad=structuredClone(db)
  mutate(bad)
  assert.throws(()=>verify(bad),{name:'AssertionError'})
}
console.log('A14 verified',db.requests.length,'failed call groups,',db.targets.length,'new controlled pairs and',controls.length,'negative checks.')
