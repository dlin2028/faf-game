import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, readdirSync} from 'node:fs'
import {join, basename} from 'node:path'

const dir = import.meta.dirname
const recording = '19699774beeaf935aaed35e322273f618265f0cdb3fc8fb0f4adccd1ac967599'
const historical = 'e3ba3c6595d6e7b7e59a38b75ce673e3f8098397ebe803daf4bc24f554307729'
const match = '260d6c71c474763ba8fd804b1355c98055a638a198753d0f29e9e9ab04c582af'
const sim29 = 'd79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32'
const sim26 = '8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab'
const server = 'd7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b'
const binaries = {
  reader:'4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284',
  observer:'9aebfaa5fefe8607bf806097dc89823d3f0348cc7919638478407015a53da36e',
  't16-plain':'91ffbd9ec2d513c7672b6ccd32d9e44e148dd66b8fd70c0dfa4af4d383e3eb9a'
}
const roles = Object.keys(binaries)
const fields = 'checksum missingMesh selector aiFault preferences discardedObject locationLookup otherFault otherWarning'
const operations = 'read map open stat list listed'
const read = path=>readFileSync(path,'utf8').replaceAll('\r\n','\n')
const digest = path=>createHash('sha256').update(read(path)).digest('hex')
const equal = assert.deepEqual
const one = rows=>{ assert.equal(rows.length,1); return rows[0] }
const values = (r,fields)=>fields.split(' ').map(k=>r[k])
const expect = (r,fields,cells)=>equal(values(r,fields),cells.map(String))
const positive = n=>assert.match(n,/^[1-9]\d*$/)
const pin = s=>assert.match(s,/^[0-9a-f]{64}$/)
const pair = r=>r.model+'\t'+r.selector
const unique = rows=>[...new Set(rows)]
const sum = (rows,k)=>rows.reduce((n,r)=>n+Number(r[k]),0)

export function table(path) {
  const text = read(path)
  assert(text.endsWith('\n'))
  const [header,...rows] = text.slice(0,-1).split('\n')
  const keys = header.split('\t')
  assert.equal(unique(keys).length,keys.length)
  return rows.map(row=>{
    const cells = row.split('\t')
    assert.equal(cells.length,keys.length)
    assert(cells.every(Boolean))
    return Object.fromEntries(keys.map((key,i)=>[key,cells[i]]))
  })
}

export function load(id) {
  assert.equal(id,'A30')
  const pins = JSON.parse(read(join(dir,'a30-checks.json')))
  const db = {}
  const names = readdirSync(dir).filter(s=>s.endsWith('.tsv')).sort()
  equal(names,Object.keys(pins.files).map(name=>'a30-'+name+'.tsv').sort())
  for (const [name,sha] of Object.entries(pins.files)) {
    assert.match(name,/^[a-z-]+$/)
    const path = join(dir,'a30-'+name+'.tsv')
    assert.equal(digest(path),sha,name)
    db[name] = table(path)
  }
  return {db,pins}
}

function trial(db) {
  const t = one(db.trial)
  expect(t,'case field players seed focus',['A30','march_of_terns',8,4165,-1])
  expect(t,'recording_sha256 match_sha256 manifest_sha256 server_sha256',[recording,match,sim29,server])
  expect(t,'last_beat stopped verdict advances live_states live_checks reports missing same_beat reader_tail',
    [23855,false,'passed',23856,23856,478,478,'-',10,2])
  expect(t,'server_warnings server_selector_errors',[108,6])
  expect(one(db.commands),'case sources commands advances checks terminal',['A30',1,0,t.advances,t.reports,true])
  const r = one(db.receipt)
  expect(r,'case outcome recording_bytes frames sync_bytes dump_bytes lanes_bytes',['A30',true,181573,23858,12713958,12904822,1954199])
  expect(r,'dump_sha256 lanes_sha256',['ab3e91896d0b2f05421468193625d4800a75b6581e1e811ecb6a3059d197e2f7',
    '6cfdca4fb88432e8fad8aa6383599f25178cef73a2395bc4c691fa6c203e545e'])
  assert.equal(+r.dump_bytes,8*Number(r.frames)+Number(r.sync_bytes))
  const beats = [23825,13957,23825,23773,23825,22921,23825,22033]
  equal(db.outcomes,beats.map((beat,i)=>({
    case:'A30',army:String(i+1),result:i%2?'defeat -10':'victory 10',beat:String(beat),game_end:t.last_beat,frames:r.frames
  })))
  assert.equal(db.reports.length,+t.live_checks)
  let prior = 0
  for (const [i,row] of db.reports.entries()) {
    expect(row,'beat status',[50*i,'matched'])
    const n = +row.prior_advances
    assert(Number.isInteger(n) && n>=prior && n>=50*i && n<=50*i+127 && n<=+t.advances)
    if (i===0) assert.equal(n,0)
    prior = n
  }
  assert.equal(db.reports.filter(r=>r.beat===r.prior_advances).length,+t.same_beat)
}

function readers(db) {
  const all = ['server',...roles]
  equal(db.playback.map(r=>r.role),roles)
  equal(db.warnings.map(r=>r.role),all)
  equal(db.streams.map(r=>r.role),all)
  const live = db.streams[0]
  pin(live.live_states_sha256)
  pin(live.checks_sha256)
  pin(db.streams[1].shutdown_states_sha256)
  pin(db.streams[1].registry_sha256)
  for (const [i,row] of db.streams.entries()) {
    expect(row,'exit live_states_sha256 checks_sha256',[0,live.live_states_sha256,live.checks_sha256])
    if (i) equal(row,{...db.streams[1],role:all[i]})
    else expect(row,'shutdown_states_sha256 registry_sha256',['-','-'])
    const w = db.warnings[i]
    expect(w,fields,[0,0,6,0,1,90,4,1,i?8:6])
    expect(w,'startup total',[Number(i>1),i>1?111:i?110:108])
    if (!i) continue
    const p = db.playback[i-1]
    expect(p,'case binary_sha256 recording_sha256 manifest_sha256 focus registry',['A30',binaries[p.role],recording,sim29,-1,5334])
    expect(p,'states checks game_end ended mismatches state_differences check_differences selector_errors warnings',
      [23858,478,23855,true,0,0,0,w.selector,w.total])
  }
  assert.equal(db.order.length,+db.warnings[1].total)
  for (const [i,row] of db.order.entries()) {
    equal(row,{ordinal:String(i+1),reader:row.reader,observer:row.reader,'t16-plain':row.reader})
    assert(fields.split(' ').includes(row.reader))
  }
  for (const key of fields.split(' ')) assert.equal(db.order.filter(r=>r.reader===key).length,+db.warnings[1][key])
  equal(db.access.map(r=>r.role),roles)
  const original = db.access[0]
  expect(original,'generation content models',['606cdcc464c9d167',243,160])
  expect(original,operations,[2256,10073,2,10087,26,4786])
  const expected = db.access.map(({role})=>({...original,role}))
  for (const delta of db['access-differences']) {
    const row = one(expected.slice(1).filter(r=>r.role===delta.role))
    assert(['map','stat','read'].includes(delta.operation))
    assert(['content','packages'].includes(delta.source))
    assert.match(delta.group,/^[a-z0-9.]+$/)
    positive(delta.original)
    positive(delta.repeated)
    assert.notEqual(delta.original,delta.repeated)
    row[delta.operation] = String(Number(row[delta.operation])+Number(delta.repeated)-Number(delta.original))
  }
  equal(db.access,expected)
  equal(db['access-differences'].map(r=>values(r,'role operation source group original repeated')),[
    ['observer','stat','content','props','1','2'],
    ['t16-plain','stat','packages','meshes.nx2','1','2'],
    ['t16-plain','stat','content','props','1','2']
  ])
}

function compareHistory(db) {
  const scopes = ['overlay','all']
  equal(db.history.map(r=>r.scope),scopes)
  const differences = db['history-differences']
  const events = db['history-events']
  const models = db['history-models']
  assert.equal(differences.length,8)
  assert.equal(events.length,18)
  assert.equal(models.length,10)
  assert.equal(sum(models,'t57_errors'),634)
  for (const r of db.history) {
    expect(r,'recording_sha256 manifest_sha256 target_sha256',[historical,r.scope==='overlay'?sim26:sim29,sim29])
    expect(r,'focus exit end registry states checks mismatches',[-1,1,23855,5334,23858,478,120])
    expect(r,operations,[2256,10073,2,10088,26,4786])
    expect(r,fields+' warnings',[120,0,6,0,1,90,4,1,8,230])
    for (const baseline of ['server','reader']) {
      for (const series of ['state','checks']) {
        const d = one(differences.filter(x=>x.scope===r.scope && x.baseline===baseline && x.series===series))
        const prior = series==='checks'?486:baseline==='server'?24284:24286
        const n = series==='checks'?+r.checks:+r.states
        expect(d,'prior count missing extra',[prior,n,prior-n,0])
        expect(d,'first differences',series==='checks'?[17900,r.mismatches]:[17881,5977])
      }
    }
  }
  const fresh = events.filter(e=>e.scope==='fresh')
  const marks = db.order.filter(e=>e.reader==='selector').map(r=>+r.ordinal)
  equal(marks,[85,96,102,106,108,110])
  equal(fresh.map(e=>+e.warning_ordinal),marks)
  for (const scope of scopes) {
    const historical = events.filter(e=>e.scope===scope)
    const ordinals = [132,176,202,224,226,229]
    equal(historical,fresh.map((r,i)=>({...r,scope,warning_ordinal:String(ordinals[i])})))
  }
  for (const [i,row] of fresh.entries()) {
    const site = i<2 ? ['Buildpoint_Right','-','-']
      : i===2 ? ['Char01','-','cfunc_CreateLightParticleL']
        : ['Turret_Down_02','uea0305','cfunc_CreateAttachedEmitterL']
    expect(row,'ordinal selector log_actor log_api',[i+1,...site])
  }
  for (const [i,row] of models.entries()) {
    assert.equal(row.t57_group,String(i+1))
    positive(row.t57_errors)
    assert(!fresh.some(e=>e.selector===row.selector))
    const reads = ['xsa0302','xsa0304'].includes(row.unit)?0:row.unit==='url0309'?2:1
    for (const scope of [...scopes,'fresh']) expect(row,scope+'_reads '+scope+'_errors',[reads,0])
  }
  return fresh
}

function attribution(db,events) {
  const obs = one(db.observed)
  expect(obs,'case rows errors invalid ordinary_misses unresolved',['A30',4994091,6,0,1187,0])
  const failures = [
    ['url0309','cfunc_AttachBeamEntityToEntityL','Buildpoint_Right','2','final3'],
    ['ura0104','cfunc_CreateLightParticleL','Char01','1','final3'],
    ['uea0305','cfunc_CreateAttachedEmitterL','Turret_Down_02','3','final1']
  ]
  equal(db.requests.map(r=>values(r,'unit api selector calls control')),failures)
  const statuses = Object.fromEntries(db.statuses.map(s=>[s.status,s.count]))
  assert.equal(Object.keys(statuses).length,db.statuses.length)
  for (const s of db.statuses) {
    assert(['hit','miss','invalid','count','special','present','absent','error','callback'].includes(s.status))
    positive(s.count)
  }
  assert.equal(sum(db.statuses,'count'),+obs.rows)
  equal([statuses.error,statuses.miss,statuses.invalid??'0'],[obs.errors,obs.ordinary_misses,obs.invalid])
  const groups = db['error-order']
  assert.equal(groups.length,events.length)
  equal(unique(groups.map(g=>g.group)),db.requests.map((r,i)=>String(i+1)))
  const logged = new Map()
  for (const [i,event] of events.entries()) {
    const g = groups[i]
    assert.equal(g.ordinal,event.ordinal)
    const r = db.requests[+g.group-1]
    equal(values(r,'selector log_actor log_api'),values(event,'selector log_actor log_api'))
    const identity = {api:r.api,selector:r.selector,reported:r.log_actor,log_api:r.log_api}
    const k = JSON.stringify(identity)
    logged.set(k,String(Number(logged.get(k)??0)+1))
  }
  equal(db.logged,[...logged].map(([key,calls])=>({...JSON.parse(key),calls})))
  const byPair = new Map()
  for (const [i,r] of db.requests.entries()) {
    const actor = one(db.actors.filter(a=>basename(a.model)===basename(r.model)))
    expect(r,'case unit model kind status control',['A30',actor.unit,actor.model,'string','error',actor.test])
    assert.equal(r.reported,actor.unit)
    assert([actor.unit,'-'].includes(r.log_actor))
    assert([r.api,'-'].includes(r.log_api))
    assert.match(r.api,/^cfunc_[A-Za-z_]+L$/)
    assert.equal(+r.calls,groups.filter(g=>+g.group===i+1).length)
    expect(r,'arg rule',[2,'extended'])
    byPair.set(pair(r),r)
  }
  const models = unique(db.requests.map(r=>r.model))
  assert.equal(db.actors.length,models.length)
  assert.equal(db.reads.length,models.length*roles.length)
  for (const actor of db.actors) {
    assert(models.includes(actor.model))
    positive(actor.bound)
    pin(actor.recording_sha256)
    assert.match(actor.test,/^final[1-4]$/)
    const reads = db.reads.filter(r=>r.model===actor.model)
    assert.equal(reads.length,roles.length)
    assert.equal(reads[0].reads,actor.unit==='url0309'?'2':'1')
    equal(reads,roles.map(role=>({role,model:actor.model,source:'sim-29',reads:reads[0].reads})))
  }
  return byPair
}

function lookups(db,pairs) {
  const covered = new Map()
  const slots = new Map()
  const expectedSlots = {url0309:'3',ura0104:'6',uea0305:'4'}
  function record(r) {
    const actor = one(db.actors.filter(a=>a.model===r.model))
    assert(pairs.has(pair(r)))
    if (r.status==='miss') {
      assert.equal(r.index,'-')
    } else {
      assert.equal(r.status,'hit')
      assert.match(r.index,/^(0|[1-9]\d*)$/)
      assert(+r.index<+actor.bound && +r.index<=2147483647)
      const slot = r.model+'\t'+r.index
      if (slots.has(slot)) assert.equal(slots.get(slot),r.selector)
      slots.set(slot,r.selector)
    }
    if (covered.has(pair(r))) equal(values(r,'status index'),values(covered.get(pair(r)),'status index'))
    covered.set(pair(r),r)
    return actor
  }
  const cited = new Set()
  for (const prior of db.prior) {
    const a = record(prior)
    expect(prior,'case unit control',['A30',a.unit,a.test])
    assert.match(prior.source,/^T\d+\/[a-z0-9-]*model-queries\.tsv$/)
    const key = prior.source+'\t'+pair(prior)
    assert(!cited.has(key))
    cited.add(key)
  }
  const fresh = [...pairs.values()].filter(r=>!covered.has(pair(r)))
  equal([db['model-queries'].length,db.targets.length,db.lookups.length],[fresh.length,fresh.length,2*fresh.length])
  for (const r of fresh) {
    const same = x=>pair(x)===pair(r)
    const q = one(db['model-queries'].filter(same))
    const actor = record(q)
    expect(q,'api arg rule kind status tests',['cfunc_EntityIsValidBoneL',2,'test','string','hit',actor.test])
    assert.equal(q.index,expectedSlots[r.unit])
    const target = one(db.targets.filter(same))
    expect(target,'test unit index prior',[actor.test,actor.unit,q.index,'-'])
    const {tests,...facts} = q
    const detail = {test:tests,unit:actor.unit,...facts,calls:'1'}
    for (const provider of ['reference','sim-29']) {
      const measured = one(db.lookups.filter(x=>same(x) && x.provider===provider))
      if (provider==='reference') equal(measured,{...detail,provider,logged:'true'})
      else equal(measured,{...detail,provider,logged:'false',index:'-',status:'miss'})
    }
  }
  assert.equal(covered.size,pairs.size)
  return fresh
}

function controls(db,fresh) {
  const tests = unique(fresh.map(r=>r.control))
  const units = unique(fresh.map(r=>r.unit))
  assert.equal(db.counts.length,units.length)
  assert.equal(db['control-reads'].length,4*units.length)
  assert.equal(db['control-details'].length,db.controls.length)
  for (const arm of db.controls) {
    const same = r=>r.test===arm.test && r.provider===arm.provider && r.observer===arm.observer
    const detail = one(db['control-details'].filter(same))
    for (const k of (operations+' '+fields+' startup').split(' ')) assert.match(detail[k],/^(0|[1-9]\d*)$/)
    const warnings = values(detail,fields+' startup').reduce((n,v)=>n+Number(v),0)
    assert.equal(warnings,+arm.warnings)
    expect(detail,'startup checksum selector',[1,arm.mismatches,0])
    const extra = Number(arm.provider==='reference' && arm.observer==='true')
    expect(detail,operations,arm.test==='final1'?[136,9674,2,9451,19,4786]:[163,9697,2,9504+extra,19,4786])
    const reads = db['control-reads'].filter(same)
    assert.equal(sum(reads,'reads'),+arm.model_reads)
    assert(+detail.read>=+arm.model_reads)
    for (const item of db.counts.filter(c=>c.test===arm.test)) {
      const read = one(reads.filter(r=>r.model===item.model))
      expect(read,'unit reads',[item.unit,1])
    }
  }
  for (const unit of units) {
    const row = one(db.counts.filter(c=>c.unit===unit))
    const a = one(db.actors.filter(x=>x.unit===unit))
    expect(row,'model test',[a.model,a.test])
    const selected = db.targets.filter(t=>t.unit===unit)
    assert.equal(+row.count,selected.length)
    equal(selected.map(t=>t.order),selected.map((t,i)=>String(i+1)))
  }
  equal([db.runs.length,db.coverage.length,db.samples.length,db.controls.length],
    [tests.length,tests.length,61*tests.length,4*tests.length])
  for (const test of tests) {
    const scene = r=>r.test===test
    const run = one(db.runs.filter(scene))
    const coverage = one(db.coverage.filter(scene))
    const samples = db.samples.filter(scene)
    const n = db.counts.filter(scene).length
    expect(run,'units slots states checks',[n,db.targets.filter(scene).length,61,2])
    expect(coverage,'reports first_missing beat_50_prior_advances',test==='final3'?[1,50,'-']:[2,'-',64])
    assert.equal(samples.length,61)
    for (const [beat,s] of samples.entries()) {
      const scheduled = beat%50===0
      expect(s,'beat reference_state sim_state',[beat,true,true])
      expect(s,'reference_check sim_check',scheduled?[true,true]:['-','-'])
      expect(s,'providers_state providers_check',[beat<5,scheduled?beat===0:'-'])
    }
    expect(run,'first_state_difference first_check_difference',[
      samples.find(r=>r.providers_state==='false')?.beat??'-',
      samples.find(r=>r.providers_check==='false')?.beat??'-'
    ])
    const input = one(unique(db.actors.filter(scene).map(a=>a.recording_sha256)))
    const misses = samples.filter(s=>s.providers_check==='false' && +s.beat<50*Number(coverage.reports))
    for (const provider of ['reference','sim-29']) {
      const arms = db.controls.filter(r=>scene(r) && r.provider===provider)
      const plain = one(arms.filter(r=>r.observer==='false'))
      const observed = one(arms.filter(r=>r.observer==='true'))
      const faults = provider==='reference'?0:misses.length
      expect(plain,'recording_sha256 registry states checks reports model_reads',[input,5334,61,2,coverage.reports,n])
      expect(plain,'mismatches ended exit validity',[faults,'False',Number(faults>0),'-'])
      equal(observed,{...plain,observer:'true',validity:String(provider==='reference')})
    }
  }
}

export function validate(id,db) {
  assert.equal(id,'A30')
  trial(db)
  readers(db)
  const events = compareHistory(db)
  const pairs = attribution(db,events)
  const fresh = lookups(db,pairs)
  equal([pairs.size,fresh.length,db.prior.length],[3,3,0])
  controls(db,fresh)
  return pairs
}

export function checkMeasurements(db,rows,{concurrent=false}={}) {
  const queries = db['model-queries']
  const published = [...queries,...db.prior]
  const shared = []
  for (const q of rows) {
    if (q.kind!=='string') continue
    const previous = published.filter(r=>pair(r)===pair(q))
    for (const r of previous) {
      equal(values(q,'status index'),values(r,'status index'),'conflicting reference result')
      if (concurrent) {
        const actor = one(db.actors.filter(a=>a.model===q.model))
        expect(q,'api arg rule tests',['cfunc_EntityIsValidBoneL',2,'test',actor.test])
      } else assert(!queries.includes(r),'a previous observation cannot be a new control')
    }
    if (previous.length) shared.push(q)
    if (q.status==='hit') assert(!queries.some(r=>
      r.model===q.model && r.index===q.index && r.selector!==q.selector),'slot already measured for a different selector')
  }
  return shared
}

export function checkCitations(db,references,calls) {
  const common = references.filter(r=>r.source==='T63/a30-model-queries.tsv')
  for (const r of common) {
    const q = one(db['model-queries'].filter(x=>pair(x)===pair(r)))
    const actor = one(db.actors.filter(a=>a.model===q.model))
    expect(r,'unit control source_case status index',[actor.unit,actor.test,'A30',q.status,q.index])
    const matches = calls.filter(c=>c.case===r.case && pair(c)===pair(r))
    assert(matches.length>0)
    for (const c of matches) {
      expect(c,'unit control kind status',[actor.unit,actor.test,'string','error'])
      positive(c.calls)
    }
  }
}

function links(db,pins,fixtures) {
  const external = file=>table(join(fixtures,file))
  const atlas = one(external('../../atlas/catalog.tsv').filter(r=>r.case==='A30'))
  expect(atlas,'id slots',['march_of_terns',8])
  for (const [edition,identity] of [['sim-26',sim26],['sim-29',sim29]]) {
    const meta = JSON.parse(read(join(fixtures,'../../forms/',edition,'edition.json')))
    expect(meta,'name manifest_sha256',[edition,identity])
  }
  const actors = external('T06/actors.tsv')
  const runs = external('T06/runs.tsv')
  const registry = external('T02/registry.tsv')
  const limits = external('../model-limits.tsv')
  assert.equal(registry.length,5334)
  for (const a of db.actors) {
    const source = one(actors.filter(r=>basename(r.model)===basename(a.model)))
    equal(values(a,'unit model test'),values(source,'unit model test'))
    assert.equal(one(registry.filter(r=>r.identifier===a.unit)).class,'unit')
    const bounds = one(limits.filter(r=>r.vpath===a.model))
    expect(bounds,'provider bone_count',['units.scd',a.bound])
    assert.equal(one(runs.filter(r=>r.test===a.test)).replay_sha256,a.recording_sha256)
  }
  for (const c of db.controls) {
    const origin = one(runs.filter(r=>r.test===c.test))
    assert.equal(+c.warnings,+origin.reader_warnings+1+Number(c.mismatches))
  }
  const previous = external('T57/a30-requests.tsv')
  const trial = one(external('T57/a30-trial.tsv'))
  expect(trial,'recording_sha256 manifest_sha256 match_sha256',[historical,sim26,match])
  equal(db['history-models'].map(r=>values(r,'unit selector t57_errors')),
    previous.map(r=>values(r,'unit selector calls')))
  const studies = readdirSync(fixtures).filter(s=>/^T\d{2}$/.test(s) && +s.slice(1)<=57)
  const queries = s=>readdirSync(join(fixtures,s)).filter(f=>f.endsWith('model-queries.tsv')).map(f=>s+'/'+f)
  equal(Object.keys(pins.prior).filter(f=>!f.startsWith('T59/')).sort(),studies.flatMap(queries).sort())
  const earlier = []
  for (const [file,sha] of Object.entries(pins.prior)) {
    assert.match(file,/^T\d{2}\/[a-z0-9-]*model-queries\.tsv$/)
    assert.equal(digest(join(fixtures,file)),sha,file)
    for (const q of checkMeasurements(db,external(file))) earlier.push([file,pair(q),q.index,q.status].join('\t'))
  }
  equal(earlier.sort(),db.prior.map(r=>[r.source,pair(r),r.index,r.status].join('\t')).sort())
  for (const file of queries('T59')) {
    const common = checkMeasurements(db,external(file),{concurrent:true})
    if (!common.length) continue
    const controls = external(file.replace('model-queries','controls'))
    const requests = external(file.replace('model-queries','requests'))
    for (const q of common) {
      const actor = one(db.actors.filter(a=>a.model===q.model))
      const source = requests.filter(r=>pair(r)===pair(q))
      assert(source.length>0 && source.every(r=>r.unit===actor.unit && r.control===actor.test && r.status==='error'))
      const reference = controls.filter(c=>c.provider==='reference' && c.test===actor.test)
      assert.equal(reference.length,2)
      for (const arm of reference) {
        expect(arm,'recording_sha256 states checks registry mismatches exit',[actor.recording_sha256,61,2,5334,0,0])
        positive(arm.model_reads)
      }
      assert.equal(one(reference.filter(r=>r.observer==='true')).validity,String(q.status==='hit'))
    }
  }
  for (const name of readdirSync(join(fixtures,'T59')).filter(f=>f.endsWith('-prior.tsv'))) {
    const cited = external('T59/'+name)
    if (cited.some(r=>r.source==='T63/a30-model-queries.tsv')) {
      checkCitations(db,cited,external('T59/'+name.replace('-prior.tsv','-requests.tsv')))
    }
  }
}

export function run(id,fixtures) {
  const {db,pins} = load(id)
  const pairs = validate(id,db)
  if (fixtures) links(db,pins,fixtures)
  console.log('T63',id,one(db.observed).errors,'errors,',pairs.size,'pairs,',db.targets.length,'new controls')
}

if (import.meta.main) run('A30',process.argv[2])
