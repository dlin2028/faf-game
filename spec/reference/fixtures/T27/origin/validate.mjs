import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const cases = {
  shared: ['t09','neutral','raised','edge','large','slope','headings','offsets','plane','idle','ground'],
  withheld: ['H1','H2','H3','H4','H5','H6'],
  additional: Array.from({length:16}, (_,i) => 'a' + String(i+1).padStart(2,'0'))
}
const pairs = [['F3','F5'],['F3','F5W'],['F5','F5W']]
const metrics = ['state','check','startup','unit','beam','position','rotation','component']
const counts = ['samples','previous_bad','current_bad','fixed','added','changed_bad','direct_changes']
const measurements = ['trial','split','model','states','checks','bad_states','bad_checks','bad_unit','bad_beam',
  'bad_position','bad_rotation','bad_component','bad_startup','walk_reads','reader_mismatches']
const comparison = ['trial','split','from','to','metric',...counts,'first_change','first_added']
const summary = ['split','from','to','metric','trials',...counts]
const text = new Set(['trial','split','model','from','to','metric','model_sha256','walk_sha256'])
const input = file => readFileSync(new URL(file, import.meta.url),'utf8')

function table(read, pins, file, header) {
  const content = read(file).replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(content).digest('hex'),pins[file],file + ' changed')
  const [names,...lines] = content.trimEnd().split('\n')
  assert.equal(names,header.join('\t'),file + ' header')
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length,header.length,file + ' row length')
    const row = {}
    for (const [i,key] of header.entries()) {
      const v = cells[i]
      if (text.has(key)) row[key] = v
      else if (key.startsWith('first_') && v === '-') row[key] = null
      else {
        assert.match(v,/^(0|[1-9]\d*)$/,file + ' ' + key)
        assert(Number.isSafeInteger(+v))
        row[key] = +v
      }
    }
    return row
  })
}

function index(rows, keys) {
  const map = new Map()
  for (const row of rows) {
    const k = keys.map(key => row[key]).join(' ')
    assert(!map.has(k),'duplicate record ' + k)
    map.set(k,row)
  }
  return (...parts) => {
    const k = parts.join(' ')
    assert(map.has(k),'missing record ' + k)
    return map.get(k)
  }
}

function validateModel(r, base) {
  assert.equal(r.states,base.states,'live interval')
  assert(r.states >= 4)
  assert.equal(r.checks,Math.ceil(r.states/50),'check schedule')
  assert.equal(r.walk_reads,base.walk_reads,'different walk read counts')
  assert(r.bad_checks <= r.checks && r.bad_states <= r.states && r.bad_startup <= Math.min(4,r.bad_states))
  assert.equal(r.bad_unit,0,'commander transform changed')
  assert(r.bad_beam <= r.bad_states)
  assert(Math.max(r.bad_position,r.bad_rotation) <= r.bad_beam && r.bad_beam <= r.bad_position + r.bad_rotation)
  assert(r.bad_beam <= r.bad_component && r.bad_component <= 7*r.bad_beam)
}

function validateComparison(r, x, y) {
  const k = {state:'bad_states',check:'bad_checks'}[r.metric] ?? 'bad_' + r.metric
  const beats = x.states
  const capacity = {startup:4,check:x.checks,component:beats*7}[r.metric] ?? beats
  assert.equal(r.samples,capacity,'metric sample count')
  assert.equal(r.previous_bad,x[k],'previous failures')
  assert.equal(r.current_bad,y[k],'current failures')
  assert.equal(r.previous_bad-r.fixed+r.added,r.current_bad,'failure accounting')
  assert(r.fixed+r.changed_bad <= r.previous_bad && r.added+r.changed_bad <= r.current_bad,'overlapping failures')
  assert.equal(r.fixed+r.added+r.changed_bad,r.direct_changes,'direct changes')
  assert(r.direct_changes <= capacity)
  for (const [beat,n] of [[r.first_change,r.direct_changes],[r.first_added,r.added]]) {
    assert.equal(beat === null,n === 0,'first observed beat')
    if (beat === null) continue
    assert(beat < (r.metric === 'startup' ? 4 : beats),'change outside live interval')
    if (r.metric === 'check') assert.equal(beat%50,0,'off-schedule check')
  }
  if (r.added) assert(r.first_change <= r.first_added)
}

export function validate(read = input) {
  const pins = JSON.parse(read('pins.json'))
  const load = (name,header) => table(read,pins,name+'.tsv',header)
  const models = load('models',['model','model_sha256','walk_sha256'])
  assert.deepEqual(models.map(x=>x.model),['F3','F5','F5W'])
  for (const row of models) assert.match(row.model_sha256,/^[0-9a-f]{64}$/)
  assert.equal(models[1].model_sha256,models[2].model_sha256,'paired model identity')
  assert.notEqual(models[0].model_sha256,models[1].model_sha256)
  assert.deepEqual(models.slice(0,2).map(x=>x.walk_sha256),['-','-'])
  assert.match(models[2].walk_sha256,/^[0-9a-f]{64}$/, 'paired walk identity')

  function merge(open,hidden,headers) {
    const a = load(open,headers), b = load(hidden,headers)
    assert(a.every(x=>x.split !== 'withheld') && b.every(x=>x.split === 'withheld'),'split mismatch')
    return a.concat(b)
  }
  const runs = merge('runs','withheld',measurements)
  const comparisons = merge('comparisons','withheld_comparisons',comparison)
  const run = index(runs,['trial','model'])
  const diff = index(comparisons,['trial','from','to','metric'])
  let consumers = 0, trialCount = 0
  for (const [split,names] of Object.entries(cases)) for (const id of names) {
    trialCount++
    const base = run(id,'F3')
    const paired = base.walk_reads > 0
    if (paired) consumers++
    for (const name of paired ? ['F3','F5','F5W'] : ['F3','F5']) {
      assert.equal(run(id,name).split,split)
      validateModel(run(id,name),base)
    }
    for (const [from,to] of paired ? pairs : pairs.slice(0,1)) {
      const values = {}
      for (const metric of metrics) {
        const r = diff(id,from,to,metric)
        assert.equal(r.split,split)
        validateComparison(r,run(id,from),run(id,to))
        values[metric] = r.direct_changes
      }
      assert(values.startup <= values.state && values.beam <= values.state)
      assert(Math.max(values.position,values.rotation) <= values.beam)
      assert(values.beam <= values.position+values.rotation)
      assert(values.component >= values.beam && values.component <= 7*values.beam)
    }
    if (paired) for (const metric of metrics) {
      const [a,b,c] = pairs.map(([x,y])=>diff(id,x,y,metric).direct_changes)
      assert(Math.max(a,b,c)*2 <= a+b+c,'inconsistent three-way distance')
    }
  }
  assert.equal(trialCount,33)
  assert.equal(consumers,15,'walk coverage')
  assert.equal(runs.length,2*trialCount+consumers,'extra run')
  assert.equal(comparisons.length,(trialCount+2*consumers)*metrics.length,'extra comparison')

  const totals = []
  for (const [from,to] of pairs) for (const split of [...Object.keys(cases),'all']) for (const metric of metrics) {
    const group = comparisons.filter(r => r.from === from && r.to === to && r.metric === metric && (split === 'all' || r.split === split))
    const row = {split,from,to,metric,trials:group.length}
    for (const k of counts) row[k] = group.reduce((n,r)=>n+r[k],0)
    totals.push(row)
  }
  assert.deepEqual(load('summary',summary),totals,'totals disagree with trial records')
  return {trials:trialCount, consumers, runs:runs.length, comparisons:comparisons.length, totals:totals.length}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log('Verified F5 comparison tables',validate())
}
