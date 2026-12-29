import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { actorLab } from '../tools/differential/actor-lab.mjs'
import { generate, standard, table, writeCases } from '../tools/differential/cases.mjs'
import { guide, loadCases, reduceWalk, reductionWitness } from '../tools/differential/plan.mjs'
import { compareEvents, compareStreams } from '../tools/differential/compare.mjs'
import { perturb, sensitivity } from '../tools/differential/sensitivity.mjs'
import { inventory } from '../tools/differential/coverage.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { model } from '../spec/v2/evaluate.mjs'

const repo = resolve(import.meta.dirname,'..')
const fixture = (id,name) => table(join(repo,'spec/reference/fixtures/T'+id,name+'.tsv'))
const rows = fixture(305,'inputs')
const cases = new Map(standard.map(o=>[o.id,generate(o).job]))
const scores = fixture(305,'scores')
const fields = ['reference','candidate']
const sum = (list,k) => list.reduce((n,r)=>n+(+r[k]),0)
const { bytes } = simulationFrames('sim-89')

test('T305 reproduces both independent fields and every ordinary/probe script', () => {
  const flat = actorLab(repo,'flat'), slope = actorLab(repo,'slope')
  for (const name of Object.keys(flat.files)) {
    assert.equal(flat.files[name]===slope.files[name],!name.endsWith('.scmap'))
  }
  assert.throws(()=>actorLab(repo,'missing'))
  assert.equal(cases.size,16)
  const one = { ...cases.get('walk-still-p'), probe:true }
  const remaining = reduceWalk({job:one,events:{points:{'ual0301/9':{different:1}}}})
  const generated = [...standard,...guide(3840),...remaining].map(o=>generate(o).job)
  assert.equal(generated.length,22)
  assert.equal(rows.length,22)
  for (const [i,row] of rows.entries()) {
    const job = generated[i]
    assert.equal(job.id,row.case)
    assert.equal(job.cap,+row.cap)
    assert.equal(job.field,row.field)
    assert.equal(job.digest,row.scriptSHA256)
    assert.equal(+row.seed,9821)
    for (const [k,v] of Object.entries(row)) if (k.endsWith('SHA256')) assert.match(v,/^[a-f0-9]{64}$/)
  }
})

test('T305 rejects ambiguous case identities and changed commands', () => {
  const d = mkdtempSync(join(tmpdir(),'faf-diff-'))
  const p = join(d,'plan')
  assert.throws(()=>writeCases(p,[standard[0],standard[0]]))
  for (const data of [{id:'../example'},{kind:'invalid'},{field:'unknown'},{ids:['ual0301','ual0301']},{seed:1.5}]) {
    assert.throws(()=>generate({...standard[0],...data}))
  }
  writeCases(p,standard.slice(0,2))
  assert.deepEqual(loadCases(p),standard.slice(0,2))
  const script = join(p,'walk-flat-a.lua')
  const original = readFileSync(script,'utf8')
  writeFileSync(script,original.replace('t==12','t==13'))
  assert.throws(()=>loadCases(p))
})

test('T305 guided sampling and one-actor reduction keep each actor’s input coordinates and sequence', () => {
  const prior = {job:cases.get('walk-flat-p'),events:{points:{
    'ual0301/9':{different:0}, 'uel0301/11':{different:0}, 'url0301/22':{different:1}
  }}}
  const follow = guide(3840,[prior])
  assert.deepEqual(follow[0].ids,['xsl0301','url0301'])
  assert.deepEqual(follow,guide(3840,[prior]))
  const job = generate(follow[1]).job
  const first = {tick:5,field:'y',reference:'watch|3|22|1|2',candidate:'watch|3|22|1|4'}
  const original = {job,events:{points:{'url0301/22':{different:1,first}}}}
  const [ordinary,probe] = reduceWalk(original)
  assert.deepEqual(ordinary.ids,['url0301'])
  const reduced = { ...original,job:generate(probe).job }
  assert.deepEqual(reduced.job.actors,[job.actors[1]])
  assert(reductionWitness(original,reduced).find(p=>p.key==='url0301/22').reproduced)
  assert.throws(()=>reduceWalk(reduced))
  assert.throws(()=>reductionWitness(original,{...reduced,job:generate({...probe,seed:45}).job}))
})

const word = '0'.repeat(16)
function streams() {
  return {
    state:['0 '+word,'1 '+word,'2 '+word], checks:['0 '+word+word],
    views:[0,1,2].map(t=>t+' 2 0 0 0 0 0'+(' '+word).repeat(7)),
    entries:[0,1,2].flatMap(t=>['00000001','00000002'].map(id=>[t,'c',id,word].join(' ')))
  }
}

test('T330 requires the sixth lane even when the first five counts agree',()=>{
  const sample = streams()
  sample.entries.splice(4,0,'1 x 2ff00000 4a62b77f9b75bab8')
  sample.views[1] = sample.views[1].replace('2 0 0 0 0 0','2 0 0 0 0 1')
  assert.equal(compareStreams(sample,sample,1).entries.live.different,0)
  const changed = structuredClone(sample)
  changed.entries[4]='1 x 2ff00000 4a62b77f9b75bab9'
  const first=compareStreams(sample,changed,1).entries.live.first
  assert.deepEqual([first.tick,first.entity],[1,'2ff00000'])
  assert.throws(()=>compareStreams(sample,{...sample,views:streams().views},1))
  assert.throws(()=>compareStreams(sample,{...sample,entries:streams().entries},1))
  assert.throws(()=>compareStreams(sample,{...sample,entries:sample.entries.with(4,'1 z 2ff00000 4a62b77f9b75bab8')},1))
})

test('T305 preserves entity order and counts one-bit changes and missing EOF tails separately', () => {
  const reference=streams(), actual=streams()
  actual.entries.splice(2,2,...actual.entries.slice(2,4).reverse())
  actual.checks[0] = actual.checks[0].slice(0,-1)+'1'
  actual.state.pop()
  const c = compareStreams(reference,actual,1)
  assert.equal(c.entries.live.different,1)
  assert.equal(c.entries.live.rows,2)
  assert.equal(c.entries.live.first.entity,'00000001')
  assert.equal(c.checks.live.first.tick,0)
  assert.equal(c.state.live.different,0)
  assert.equal(c.state.tail.first.tick,2)
  for (const k of fields) assert.equal(c.entries.live[k],4)
  actual.views.pop()
  assert.throws(()=>compareStreams(reference,actual,1))
  assert.throws(()=>compareStreams(reference,{...reference,state:[reference.state[0]]},1))
  assert.throws(()=>compareStreams(reference,{...reference,checks:[]},1))
})

test('T305 detects a missing observation, absent end marker and unequal script tick', () => {
  const job=cases.get('walk-still-a')
  const markers=job.actors.map(({id,x,z},i)=>({tick:'5',marker:['spawn',i+1,id,x,16,z].join('|')}))
  markers.push({tick:'299',marker:'end'})
  assert.equal(compareEvents(job,markers,markers).different,0)
  assert.throws(()=>compareEvents(job,markers,markers.slice(0,-1)),/end/)
  assert.throws(()=>compareEvents({...job,probe:true},markers,markers))
  const changed = markers.map(r=>({...r}))
  changed[3].tick='6'
  assert.equal(compareEvents(job,markers,changed).first.field,'tick')
  assert.equal(compareEvents(job,markers,markers.slice(1)).different,markers.length)
})

test('T305 isolates a single local float and never credits a missing read or a failed control', () => {
  const path='/units/ual0301/ual0301_lod0.scm', b=bytes(path)
  const c=model(b), m=perturb(b,9)
  assert.equal(m.replacement,Math.fround(m.value+0.125))
  assert.equal(c[9].rest[1],m.value)
  assert.deepEqual(c,model(b))
  assert.throws(()=>perturb(b,10))
  const control={job:{id:'walk-still-p'},overlay:null,candidate:'A',replay:'B',manifest:'C',live:true,events:{different:0}}
  const change={control:null,digest:'D',unit:path}
  const variant={...control,overlay:'D',reads:{candidate:[]},streams:compareStreams(streams(),streams(),1)}
  assert.equal(sensitivity(control,variant,change).state,'unobserved')
  variant.reads.candidate.push({path,provider:'diagnostic'})
  assert.equal(sensitivity(control,variant,change).state,'survived')
  variant.events={different:1}
  assert.equal(sensitivity(control,variant,change).state,'detected')
  assert.equal(sensitivity({...control,live:false},variant,change).state,'control-failed')
  assert.throws(()=>sensitivity(control,{...variant,replay:'E'},change))
})

test('T306 keeps all registered variants, numeric and missing uses, and the first unequal ancestor', () => {
  const baseline=inventory(audit(bytes,{readScope:'T254'}))
  const {summary,consumers,units}=baseline
  assert.deepEqual(summary.variants,{base:593,spawn:37,external:7,preset:25,placeholder:13})
  assert.equal(units.length,675)
  assert.equal(summary.exercisedIds,0)
  assert.deepEqual(summary.applicable,summary.untested)
  assert.equal(consumers.length,10308)
  for (const type of ['name','slot','special','none','nil','omitted']) assert(consumers.some(c=>c.selectorKind===type))
  assert(consumers.some(c=>c.comparison==='absent'))
  const watch=consumers.find(r=>r.key==='ual0301' && r.slot==='9' && r.operation.includes('WatchBone'))
  assert.deepEqual(watch.routes[0].chain,[0,1,4,9])
  assert.equal(watch.routes[0].first,watch.model+'@3e051eb8#1')
  assert(watch.routes[0].actions.some(a=>a.group==='85'))
  assert.deepEqual(summary.structural,{paths:1436,groups:596,t246Groups:86,t246Models:56})
  assert.equal(summary.actions.observedNonExactPaths,193)
  assert.equal(sum(fixture(306,'capabilities'),'weaponCount'),642)
  assert.equal(fixture(306,'build-options').length,3814)
})

test('T305 retains both ordinary failures, six pose discrepancies, live passes and uncovered reports', () => {
  const baseline=scores.filter(r=>r.build==='sim-89' && cases.has(r.case))
  const intervention=scores.filter(r=>r.build==='pilot8' && cases.has(r.case))
  assert.equal(baseline.length,16)
  assert.equal(sum(baseline,'live'),12)
  assert.equal(sum(baseline,'stateDiff'),362)
  assert.equal(sum(baseline,'checkDiff'),8)
  assert.equal(sum(baseline,'entryDiff'),434)
  assert.equal(sum(baseline,'markerDiff'),9728)
  assert.equal(baseline.filter(r=>r.live==='1' && +r.markerDiff).length,6)
  const failed=baseline.filter(r=>r.live==='0' && r.case.endsWith('-a'))
  assert.deepEqual(failed.map(r=>[r.firstState,r.firstEntity]),[['259','50000001'],['282','10000001']])
  assert.equal(sum(intervention,'live'),16)
  assert.equal(sum(intervention,'markerDiff'),0)
  assert.equal(sum(intervention,'strict'),0)
  assert.equal(intervention.find(r=>r.case==='ride-late-p').missingReports,'350')
  for(const build of ['sim-89','pilot8']) {
    const observed=scores.filter(r=>r.build===build)
    assert.deepEqual(observed.map(r=>r.case),rows.map(r=>r.case))
    assert.equal(sum(observed,'states'),9382)
    assert.equal(sum(observed,'checks'),206)
    assert.equal(sum(observed,'entries'),141674)
  }
})
