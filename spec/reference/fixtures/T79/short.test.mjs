import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = name => records(readFileSync(new URL(name+'.tsv',import.meta.url),'utf8'),name)
const sha = text => createHash('sha256').update(text).digest('hex')
const same = assert.deepEqual
const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}
const fields = ['final1','final2','final3','final4']
const runs = table('../T06/runs')
const actors = table('../T06/actors')
const samples = table('../T06/samples')
const coverage = table('../T59/a29-coverage')
const previous = table('../T59/a29-controls')
const verified = table('../T71/verified').filter(r=>r.case==='A29')
const streams = table('../T76/identity-streams').filter(r=>r.series==='2')
const outcomes = table('../T76/identity-runs').filter(r=>r.series==='2')
const pinned = Object.fromEntries(table('../T78/stationary-inputs').map(r=>[r.item,r.sha256]))
const requests = table('requests')
const units = table('actors')
const order = ['reference plain','reference observed','sim-30 plain','sim-30 observed']
const operations = [
  [24068,24069,24069,24068], [23978,23979,23979,23980],
  [24171,24172,24171,24172], [24002,24000,24002,24004]
]
const generatedCalls = [2331,1657,2330,2123]
const evidence = {
  controls:table('short-controls'), lookups:table('short-lookups'), queries:table('a29-model-queries'),
  readers:table('short-readers'), notices:table('short-notices'), reports:table('short-reports'), states:table('short-samples')
}

function earlierQueries() {
  const list = path => readdirSync(new URL(path,import.meta.url)).sort()
  const files = list('../').filter(s=>/^T\d+$/.test(s)&&+s.slice(1)<79)
    .flatMap(s=>list('../'+s+'/').filter(n=>n.endsWith('model-queries.tsv')).map(n=>'../'+s+'/'+n.slice(0,-4)))
  assert.equal(files.length,40)
  return files.flatMap(file=>table(file).filter(q=>q.kind==='string'&&units.some(r=>r.model===q.model)))
}
const earlier = earlierQueries()

function checkLookups({lookups,queries},prior=earlier) {
  const selected = actors.filter(a=>requests.some(r=>r.unit===a.unit&&r.model===a.model&&r.control===a.test))
  same(selected.map(r=>r.unit),['ues0202','uaa0203','ura0104','urs0201','xsl0303'])
  same([requests.length,lookups.length,queries.length],[5,5,5])
  for(const [i,{unit,test,model}] of selected.entries()){
    const {selector,measurement} = one(requests.filter(r=>r.model===model))
    const owner = one(units.filter(r=>r.model===model))
    const index = ['24','10','4','39','10'][i]
    same([owner.unit,owner.test,measurement],[unit,test,'new'])
    assert.ok(+index>=0&&+index<+owner.bound)
    assert.ok(!prior.some(q=>q.model===model&&(q.selector===selector||q.index===index)))
    same(lookups[i],{test,unit,model,selector,reference_index:index,reference:'hit',
      generated_index:'-',generated:'miss',classification:'measured'})
    same(queries[i],{model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',
      selector,index,status:'hit',tests:test})
  }
}

function checkStreams({controls,lookups,reports,states,readers,notices}) {
  same([controls.length,states.length,reports.length,readers.length,notices.length],[4,283,7,16,16])
  const inField = (rows,id) => rows.filter(r=>r.test===id)
  const differences = (rows,a,b) => rows.filter(r=>r[a]!==r[b]).map(r=>+r.beat)
  const digest = (rows,key) => sha(rows.filter(r=>r[key]!=='-').map(r=>r.beat+' '+r[key]+'\r\n').join(''))
  for(const [i,id] of fields.entries()){
    const run = one(inField(runs,id))
    const count = inField(lookups,id).length
    const recorded = inField(reports,id)
    const live = inField(samples,id)
    const all = inField(states,id)
    const saved = one(inField(coverage,id))
    const t71 = inField(verified,id)
    const later = +run.reader_beats-live.length
    assert.equal(live.length,61)
    assert.equal(all.length,+run.reader_beats)
    same(all.map(r=>r.beat),Array.from({length:all.length},(_,n)=>String(n)))
    same(all.slice(0,61).map(r=>[r.ref_state,r.ref_check]),live.map(r=>[r.state,r.native]))
    for(const r of all){
      assert.match(r.generated_state,/^[\da-f]{16}$/)
      assert.match(r.ref_state,/^[\da-f]{16}$/)
      for(const check of [r.ref_check,r.generated_check])
        assert.match(check,+r.beat%50===0?/^[\da-f]{32}$/:/^-$/)
    }
    const diff = differences(all,'ref_state','generated_state')
    const checks = differences(all,'ref_check','generated_check')
    same(diff,Array.from({length:all.length-5},(_,n)=>n+5))
    same(checks,[50])
    same(controls[i],{test:id,requests:String(count),live_differences:String(diff.filter(b=>b<=60).length),
      first:String(diff[0]),later_differences:String(diff.filter(b=>b>60).length),different_checks:checks.join(',')})
    const scheduled = saved.first_missing==='50'?[0]:[0,50]
    same(recorded,scheduled.map(beat=>({test:id,source:'0',beat:String(beat),
      prior_advances:beat===0?'0':saved.beat_50_prior_advances,digest:live[beat].native})))
    assert.equal(recorded.length,+saved.reports)
    assert.ok(t71.length>0&&t71.every(r=>r.recording_sha256===run.replay_sha256&&
      r.manifest_sha256===pinned.manifest&&r.first_state_vs_reference==='5'&&r.first_check_vs_reference==='50'))
    for(const [j,pair] of order.entries()){
      const [provider,role] = pair.split(' ')
      const observed = role==='observed'
      const ref = provider==='reference'
      const column = ref?'ref':'generated'
      const pin = rows=>one(rows.filter(r=>r.wave===id&&r.provider===(ref?'R':'S')))
      const baseline = pin(streams)
      const result = pin(outcomes)
      const mismatches = recorded.filter(r=>r.digest!==all[+r.beat][column+'_check']).length
      const warnings = [...Array(5).fill('otherWarning'),'preferences','otherWarning','otherWarning']
      if(mismatches)warnings.push('checksum')
      const n = i*4+j
      same(notices[n],{test:id,provider,role,order:warnings.join(',')})
      const expected = {
        test:id,provider,role,live:'61',later:String(later),checks:'2',reports:saved.reports,
        mismatches:String(mismatches),exit:mismatches?'1':'0',warnings:String(warnings.length),
        operations:String(operations[i][j]),events:String(observed?count*2:0),
        calls:String(observed?(ref?+run.selector_calls+count:generatedCalls[i]):0),
        registry_sha256:baseline.registry_sha256,states_sha256:digest(all,column+'_state'),
        digests_sha256:digest(all,column+'_check'),notice_order_sha256:sha(warnings.join('\n')+'\n')
      }
      same(readers[n],expected)
      same([expected.states_sha256,expected.digests_sha256],[baseline.states_sha256,baseline.checks_sha256])
      same([expected.mismatches,expected.exit,expected.warnings],[result.mismatches,result.exit,result.warnings])
      const old = one(inField(previous,id).filter(r=>r.provider===(ref?'reference':'sim-26')&&r.observer===String(observed)))
      same([old.recording_sha256,old.states,old.checks,old.reports,old.mismatches,old.exit,old.warnings],
        [run.replay_sha256,expected.live,expected.checks,expected.reports,expected.mismatches,expected.exit,expected.warnings])
      if(!ref)assert.ok(t71.every(r=>r.reports===expected.reports&&r.mismatches===expected.mismatches&&
        r[observed?'observer_status':'clean_status']===expected.exit&&+r.warnings+1===warnings.length))
    }
  }
}

test('five measured slots are bounded, unique on each model and follow T06 creation order',()=>{
  checkLookups(evidence)
  const taken = {...evidence.queries[0],selector:'Other'}
  assert.throws(()=>checkLookups(evidence,[...earlier,taken]),assert.AssertionError)
})

test('all sixteen readers reconstruct the T76 series 2 streams and preserve the recorded mismatch counts',()=>{
  for (const item of ['manifest','terrain','save','descriptor','script'])
    assert.equal(pinned[item],one(table('../T76/identity-inputs').filter(r=>r.name===item)).sha256)
  checkStreams(evidence)
})

for(const [label,mutate] of [
  ['missing control',r=>r.controls.pop()],
  ['substituted selector',r=>r.lookups[0].selector=r.lookups[1].selector],
  ['changed slot in both tables',r=>{ r.lookups[2].reference_index=r.queries[2].index='5' }],
  ['generated hit',r=>r.lookups[3].generated='hit'],
  ['wrong validity binding',r=>r.queries[4].api='other'],
  ['invented report on final3',r=>r.reports.push({...r.reports[1],test:'final3'})],
  ['wrong report delay',r=>r.reports[1].prior_advances='50'],
  ['altered shutdown state',r=>r.states.at(-1).ref_state=r.states.at(-1).generated_state],
  ['different operation count',r=>r.readers[0].operations='0'],
  ['missing probe event',r=>r.readers[1].events='1'],
  ['unreported mismatch',r=>r.readers[3].mismatches='0'],
  ['false agreement on final3',r=>{ const row=r.states.find(x=>x.test==='final3'&&x.beat==='50')
    row.generated_check=row.ref_check }],
  ['reordered categories with matching digest',r=>{
    const list=r.notices[0].order.split(',').reverse()
    r.notices[0].order=list.join(',')
    r.readers[0].notice_order_sha256=sha(list.join('\n')+'\n')
  }]
]){
  test('reject '+label,()=>{
    const altered=structuredClone(evidence)
    mutate(altered)
    assert.throws(()=>{ checkLookups(altered)
      checkStreams(altered) },assert.AssertionError)
  })
}
