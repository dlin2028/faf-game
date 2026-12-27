import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compare } from './compare.mjs'

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const sha = (rows,eol='\n') => createHash('sha256').update(rows.join(eol)+eol).digest('hex')
const seq = (first,last) => Array.from({length:last-first+1},(_,i)=>String(i+first))
const arms = [...'RABF']
const keys = ['00000048','00000049','50000004']
const pairs = ['RA','RB','RF','AB','AF','BF']

function table(name) {
  const [head,...lines] = read(name+'.tsv').replace(/\r?\n$/,'').split(/\r?\n/)
  const columns = head.split('\t')
  assert.equal(new Set(columns).size,columns.length)
  return lines.map(line=>{
    const fields = line.split('\t')
    assert.equal(fields.length,columns.length,name)
    return Object.fromEntries(columns.map((key,i)=>{
      const value = fields[i]
      if (!name.startsWith('../')) assert.match(value,/^[a-zA-Z0-9_-]+$/)
      if (key.endsWith('sha256')) assert.match(value,/^[0-9a-f]{64}$/)
      return [key,value]
    }))
  })
}

const runs = table('runs')
const streams = table('streams')
const samples = table('samples')
const updates = table('updates')
const slices = table('slices')
const coverage = table('coverage')
const final4 = file => table('../T06/'+file).filter(row=>row.test==='final4')

test('the reader, source recording, generated models and previous failure identify final4',()=>{
  const inputs = table('inputs')
  const pins = Object.fromEntries(inputs.map(row=>[row.item,row.sha256]))
  assert.deepEqual(Object.keys(pins),['replay','reader','manifest','terrain','save','descriptor','plain_script','observed_script','xsb2301','uea0001','sphere01'])
  assert.equal(new Set(inputs.map(r=>r.sha256)).size,11)
  assert.equal(inputs.length,11)
  const [run] = final4('runs')
  assert.equal(run.replay_sha256,pins.replay)
  assert.deepEqual([run.last_beat,run.live_checks,run.reader_beats,run.reader_checks],['60','2','73','2'])
  const tools = JSON.parse(read('../../../reproduction/pins.json')).tools
  assert.equal(pins.reader,tools.find(t=>t.name==='headless_x64.exe').sha256)
  const prior = table('../T71/verified').filter(r=>r.test==='final4')
  assert.equal(prior.length,3)
  for (const p of prior) {
    assert.deepEqual([p.manifest_sha256,p.recording_sha256,p.states,p.checks,p.first_state_vs_reference,p.first_check_vs_reference],
      [pins.manifest,pins.replay,'61','2','5','50'])
  }
  const [reports] = table('../T59/a29-coverage').filter(r=>r.test==='final4')
  assert.deepEqual([reports.reports,reports.first_missing,reports.beat_50_prior_advances],['2','-','64'])
  const readModels = table('../T06/access').filter(r=>r.operations.split(',').includes('read')&&r.data_on.split(',').includes('final4'))
  const expected = new Map(['sim-24','sim-30-changes'].flatMap(file=>table('../../../reproduction/'+file)).map(r=>[r.path,r.sha256]))
  for (const id of ['xsb2301','uea0001','sphere01','xss0303']) {
    const matches = readModels.filter(r=>r.vpath.endsWith('/'+id+'_lod0.scm'))
    assert.equal(matches.length,1)
    const [model] = matches
    if(id==='xss0303') assert.equal(model.provider,'units.nx2')
    else {
      assert.equal(model.provider,id==='sphere01'?'effects.scd':'units.scd')
      assert.equal(expected.get('content'+model.vpath),pins[id])
    }
  }
})

test('thirteen distinct readers follow the provider plan and the recorded verdicts',()=>{
  const plan = {
    R:'RRRR', A:'GRRR', B:'RGGG', F:'GGGG',
    C:'RGRR', D:'RRGR', E:'RGGR', G:'GGRR', H:'RRGG'
  }
  const equivalents = {R:'R',A:'A',B:'B',F:'F',C:'B',D:'R',E:'B',G:'F',H:'R'}
  const order = ['1R','1A','1B','1F','2R','2A','2B','2F','3C','3D','3E','4G','4H']
  const registry = table('../T02/registry')
  assert.equal(registry.length,5334)
  const hash = sha(registry.map(r=>r.ordinal+' '+r.identifier),'\r\n')
  for(const rows of [runs,streams]) assert.deepEqual(rows.map(r=>r.series+r.arm),order)
  for (const [i,row] of runs.entries()) {
    const {arm,series,equivalent} = row
    assert.equal(equivalent,equivalents[arm])
    assert.equal([row.xsb2301,row.uea0001,row.sphere01,row.others].join(''),plan[arm])
    const generated = [...plan[arm]].reduce((n,source,j)=>n+(source==='G'?[1,1,1,85][j]:0),0)
    assert.deepEqual([row.package_ops,+row.generated_ops,+row.original_ops,row.auxiliary_ops],['9686',generated,88-generated,'5'])
    assert.equal(row.access_rows,['1A','1B','2A','2B','2F','4H'].includes(order[i])?'24001':'24002')
    const mismatch = +(equivalent!=='R')
    assert.deepEqual([+row.exit,+row.mismatches,+row.mismatch_warnings,+row.warnings],[mismatch,mismatch,mismatch,8+mismatch])
    assert.deepEqual([row.ended,row.crash,row.tracebacks,row.errors,row.observations],['False','False','1','0',series==='2'?'6':'0'])
    const original = streams.find(s=>s.series==='1'&&s.arm===equivalent)
    assert.equal(streams[i].registry_sha256,hash)
    assert.deepEqual(streams[i],{...original,series,arm})
  }
  for(const field of ['states_sha256','checks_sha256','views_sha256','entries_sha256'])
    assert.equal(new Set(streams.map(r=>r[field])).size,4)
})

test('reference agrees with all T06 states and checks, and state output ends one beat before the view',()=>{
  assert.deepEqual(samples.map(r=>r.beat),seq(0,73))
  assert.deepEqual(samples.slice(0,61).map(r=>({test:'final4',beat:r.beat,native:r.check_R,state:r.state_R})),final4('samples'))
  assert.deepEqual(slices.map(r=>r.arm),arms)
  for(const field of ['keys_sha256','remaining_entries_sha256','remaining_view_sha256'])
    assert.equal(new Set(slices.map(r=>r[field])).size,1)
  for(const [i,arm] of arms.entries()){
    const rows = key => samples.filter(r=>r[key+'_'+arm]!=='-').map(r=>r.beat+' '+r[key+'_'+arm])
    const states = rows('state'), checks = rows('check'), entity = rows('entity')
    assert.deepEqual(states.map(s=>s.split(' ')[0]),seq(0,72))
    assert.deepEqual(checks.map(s=>s.split(' ')[0]),['0','50'])
    assert.equal(entity.length,74)
    for(const line of [...states,...entity]) assert.match(line,/^\d+ [0-9a-f]{16}$/)
    for(const line of checks) assert.match(line,/^\d+ [0-9a-f]{32}$/)
    assert.equal(sha(states,'\r\n'),streams[i].states_sha256)
    assert.equal(sha(checks,'\r\n'),streams[i].checks_sha256)
    assert.equal(sha(entity),slices[i].entity_lane_sha256)
  }
  for(const r of samples) {
    const values = key => new Set(arms.map(a=>r[key+'_'+a])).size
    assert.equal(values('state'),+r.beat<5||r.beat==='73'?1:r.beat==='72'?2:4)
    assert.equal(values('entity'),+r.beat<5?1:+r.beat>=72?2:4)
    assert.equal(values('check'),r.beat==='50'?4:1)
  }
})

test('each affected entry follows exactly one of the two generated models',()=>{
  const orderedKeys = seq(5,73).flatMap(beat=>keys.slice(0,+beat>71?2:3).map(id=>beat+' '+id))
  assert.deepEqual(updates.map(r=>r.beat+' '+r.entity),orderedKeys)
  for(const row of updates){
    for(const arm of arms) assert.match(row[arm],/^[0-9a-f]{16}$/)
    assert.notEqual(row.R,row.F)
    const beam = row.entity==='50000004'
    assert.equal(row.A,beam?row.F:row.R)
    assert.equal(row.B,beam?row.R:row.F)
  }
  for(const s of slices) assert.equal(sha(updates.map(r=>[r.beat,'e',r.entity,r[s.arm]].join(' '))),s.selected_entries_sha256)
  assert.deepEqual(coverage.map(r=>Object.values(r).join(' ')),[
    'live 0 60 60 61 2 61 12424 168 26 112 6561 5722 3 0',
    'later 61 72 73 12 0 13 3079 37 0 0 1623 1456 0 0'
  ])
  for(const row of coverage) {
    assert.equal([...'cuendx'].reduce((sum,key)=>sum+Number(row[key]),0),+row.entries)
    assert.equal(updates.filter(r=>+r.beat>=+row.first&&+r.beat<=+row.last_view).length,+row.selected)
  }
})

test('all six pairwise counts, first and last differences use the correct interval',()=>{
  const actual = []
  for(const pair of pairs) for(const {interval,first,last_view} of coverage) {
    const summary = {pair,interval}
    for(const [label,field,rows] of [['state','state_',samples],['check','check_',samples],['view','entity_',samples],['entry','',updates]]) {
      const diff = rows.filter(r=>+r.beat>=+first && +r.beat<=+last_view && r[field+pair[0]]!==r[field+pair[1]])
      summary[label==='entry'?'entries':label+'s'] = String(diff.length)
      summary['first_'+label] = diff[0]?.beat??'-'
      summary['last_'+label] = diff.at(-1)?.beat??'-'
    }
    actual.push(summary)
  }
  assert.deepEqual(actual,table('comparisons'))
})

test('the actual launcher and parent distinguish the disabled beam from two units',()=>{
  const records = table('objects')
  const expected = [
    '72 zxa0003 - 1342177285 - - - - - -',
    '73 xss0303ef - 72 zxa0003 - - - - -',
    '1342177284 - - 57 xsb2301 xsb2301 57 xsb2301 xsb2301 false'
  ]
  assert.deepEqual(records.map(r=>Object.values(r).join(' ')),arms.flatMap(a=>[5,50].flatMap(t=>expected.map(row=>[a,t,row].join(' ')))))
  assert.deepEqual(records.slice(0,3).map(r=>Number(r.entity).toString(16).padStart(8,'0')),keys)
  const actor = final4('actors').find(r=>r.unit==='xsb2301')
  assert.equal(actor.order_9,'-')
  assert.equal(records.length,runs.reduce((count,r)=>count+Number(r.observations),0))
})

// This projection gives the comparator just the three retained entries.
// The other view fields are synthetic. Full file comparisons use streams.tsv.
function projection() {
  const input = {}
  for(const arm of arms) {
    const live = samples.slice(0,61)
    const zero = '0'.repeat(16)
    const entries = updates.filter(r=>+r.beat<=60)
    const field = key => live.filter(r=>r[key+arm]!=='-').map(r=>r.beat+' '+r[key+arm]).join('\r\n')+'\r\n'
    input[arm] = {
      states:field('state_'),
      checks:field('check_'),
      views:live.map(r=>[r.beat,0,0,+r.beat<5?0:3,0,0,0,zero,zero,r['entity_'+arm],zero,zero,zero,zero].join(' ')).join('\n'),
      entries:entries.map(r=>[r.beat,'e',r.entity,r[arm]].join(' ')).join('\n')
    }
  }
  return input
}

test('the single XSB2301 comparison separates the three changed entries even when the state remains mixed',()=>{
  const out = compare(projection())
  assert.deepEqual([out.state5,out.check50,out.states],['mixed','mixed','mixed'])
  for(const beat of [5,50]) assert.deepEqual(out.entries[beat],{
    'e 00000048':'unchanged-by-X','e 00000049':'unchanged-by-X','e 50000004':'reproduced-and-removed'
  })
  for(const row of table('comparisons').filter(r=>r.interval==='live')) {
    const pair = out.pairs[row.pair]
    assert.deepEqual(pair.check,[50])
    assert.deepEqual(pair.state,seq(5,60).map(Number))
    assert.deepEqual(pair.view,pair.state)
    assert.deepEqual(pair.army,[])
    assert.deepEqual(Object.keys(pair.entries),['e'])
    assert.equal(pair.entries.e.changed,+row.entries)
    assert.equal(pair.entries.e.absentLeft+pair.entries.e.absentRight,0)
  }
})

test('a missing report, corrupt prefix, out-of-order record or later row cannot enter the comparison',()=>{
  for(const [arm,key,alter] of [
    ['A','checks',s=>s.split('\r\n')[0]],
    ['B','checks',s=>s.replace(/^50 /m,'49 ')],
    ['B','checks',s=>s.replace(/^0 \w+/,'0 '+'0'.repeat(32))],
    ['F','checks',()=>projection().R.checks],
    ['R','states',s=>s.replace(/^5 \w+/m,'5 '+'0'.repeat(16))],
    ['A','states',s=>s.replace(/^4 \w+/m,'4 '+'0'.repeat(16))],
    ['A','states',s=>s.replace(/^6 /m,'5 ')],
    ['F','states',s=>s+'61 '+'0'.repeat(16)],
    ['R','views',s=>s.replace(/^5 0 0 3 /m,'5 0 0 2 ')],
    ['F','entries',s=>s.replace('00000049','00000048')],
    ['A','entries',s=>s.split('\n').slice(1).join('\n')],
    ['B','entries',s=>s+'\n61 e 00000048 '+'0'.repeat(16)]
  ]) {
    const input = projection()
    input[arm][key] = alter(input[arm][key])
    assert.throws(()=>compare(input),new RegExp('^Error: '+arm+' '))
  }
})

test('changing the same keys alone cannot establish equality of their values',()=>{
  const input = projection()
  input.A.entries = input.A.entries.replace(/^5 e 50000004 \w+$/m,'5 e 50000004 '+'0'.repeat(16))
  const result = compare(input)
  assert.equal(result.entries[5]['e 50000004'],'mixed')
  assert.equal(result.entries[50]['e 50000004'],'reproduced-and-removed')
  assert.equal(result.pairs.AF.entries.e.changed,113)
})
