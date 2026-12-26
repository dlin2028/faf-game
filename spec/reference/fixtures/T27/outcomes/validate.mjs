import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const counts = [
  'states', 'checks', 'bad_states', 'bad_checks', 'bad_start_states', 'bad_start_positions',
  'bad_start_rotations', 'beam_changes', 'commander_changes', 'fields', 'other_entries',
  'reader_mismatches', 'fixed_states', 'added_states', 'fixed_checks', 'added_checks',
  'fixed_fields', 'added_fields'
]
const cases = ['model', 'split', 'trial', 'first_state', 'first_check', ...counts]
const totals = ['model', 'split', 'trials', 'passing', 'passing_start', ...counts]
const textColumns = new Set(['previous', 'model', 'split', 'trial', 'sha256'])
const shared = ['t09','neutral','raised','edge','large','slope','headings','offsets','plane','idle','ground']
const additional = Array.from({length: 16}, (_, i) => 'a' + String(i + 1).padStart(2,'0'))
const withheld = ['H1','H2','H3','H4','H5','H6']

function table(text, header) {
  const [first, ...lines] = text.trimEnd().split('\n')
  assert.equal(first, header.join('\t'), 'unexpected columns')
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, header.length, 'incomplete row')
    return Object.fromEntries(header.map((key,i) => {
      const v = cells[i]
      if (textColumns.has(key)) return [key, v]
      if (key.startsWith('first_') && v === '-') return [key, null]
      assert.match(v, /^(0|[1-9]\d*)$/, key)
      assert(Number.isSafeInteger(Number(v)), key)
      return [key, Number(v)]
    }))
  })
}

function checkCase(r, before) {
  const label = r.model + ' ' + r.trial
  assert.equal(r.states, before.states, label)
  assert.equal(r.checks, Math.ceil(r.states / 50), label)
  assert(r.states >= 4 && r.bad_start_states <= 4 && r.bad_start_states <= r.bad_states, label)
  assert(r.bad_start_positions <= r.bad_start_states && r.bad_start_rotations <= r.bad_start_states, label)
  assert(r.beam_changes <= r.bad_states && r.commander_changes === 0, label)
  assert(r.fields >= r.beam_changes && r.fields <= 7 * r.beam_changes, label)
  for (const [key, first, period] of [['states',r.first_state,1],['checks',r.first_check,50]]) {
    const bad = r['bad_' + key]
    assert.equal(first === null, bad === 0, label)
    if (bad) assert(first % period === 0 && first / period + bad <= r[key], label)
  }
  assert.equal(r.bad_start_states > 0, r.first_state !== null && r.first_state < 4, label)
  for (const [metric, count] of [['states','bad_states'],['checks','bad_checks'],['fields','fields']]) {
    const fixed = r['fixed_' + metric]
    const added = r['added_' + metric]
    assert(fixed <= before[count] && added <= r[count], label)
    assert.equal(before[count] - fixed + added, r[count], label + ' ' + metric)
    if (r.model === 'sim8') assert.equal(fixed + added, 0, label)
  }
}

function summarize(model, split, rows) {
  const result = {model, split, trials: rows.length,
    passing: rows.filter(r => !r.bad_states && !r.bad_checks).length,
    passing_start: rows.filter(r => !r.bad_start_states).length}
  for (const k of counts) result[k] = rows.reduce((s,r) => s + r[k], 0)
  return result
}

export function validate(read = file => readFileSync(new URL(file, import.meta.url), 'utf8')) {
  const pins = JSON.parse(read('pins.json'))
  const data = {}
  for (const file of ['models.tsv','shared.tsv','withheld.tsv','summary.tsv','pairs.tsv']) {
    data[file] = read(file).replaceAll('\r\n','\n')
    assert.equal(createHash('sha256').update(data[file]).digest('hex'), pins[file], file + ' changed')
  }
  const models = table(data['models.tsv'], ['model','sha256'])
  assert([4,5].includes(models.length), 'missing model')
  assert.deepEqual(models.map(r => r.model), ['sim8','F1','F2','F3','F4'].slice(0,models.length))
  for (const r of models) assert.match(r.sha256, /^[0-9a-f]{64}$/)
  const open = table(data['shared.tsv'], cases)
  const hidden = table(data['withheld.tsv'], cases)
  assert(open.every(r => ['shared','additional'].includes(r.split)) && hidden.every(r => r.split === 'withheld'), 'mixed splits')
  const rows = [...open, ...hidden]
  const references = new Map(rows.filter(r => r.model === 'sim8').map(r => [r.trial, r]))
  const expected = []
  for (const {model} of models) {
    const current = rows.filter(r => r.model === model)
    const groups = {
      shared, withheld: model === 'F1' ? withheld.slice(0,3) : withheld,
      additional: model === 'F1' ? [] : additional
    }
    for (const [split, names] of Object.entries(groups)) {
      const found = current.filter(r => r.split === split).map(r => r.trial)
      assert.deepEqual(found.sort(), [...names].sort(), model + ' ' + split + ' coverage')
    }
    for (const row of current) checkCase(row, references.get(row.trial))
    const initial = current.filter(r => r.split !== 'additional')
    for (const split of ['shared','withheld','original','additional','common']) {
      const subset = split === 'original' ? initial :
        split === 'common' ? initial.filter(r => r.split === 'shared' || withheld.slice(0,3).includes(r.trial)) :
        current.filter(r => r.split === split)
      if (subset.length) expected.push(summarize(model, split, subset))
    }
  }
  assert(rows.every(r => models.some(m => m.model === r.model)), 'unknown model')
  assert.deepEqual(table(data['summary.tsv'], totals), expected, 'trial totals disagree')
  const pairs = table(data['pairs.tsv'], ['previous','model','split','trials',...counts.slice(-6)])
  let n = 0
  for (let i = 1; i < models.length; i++) {
    for (const {model} of models.slice(i + 1)) {
      const previous = models[i].model
      for (const split of ['shared','withheld','additional']) {
        const a = rows.filter(r => r.model === previous && r.split === split)
        if (!a.length) continue
        const b = rows.filter(r => r.model === model && a.some(t => t.trial === r.trial))
        const pair = pairs[n++]
        assert.deepEqual([pair.previous,pair.model,pair.split,pair.trials], [previous,model,split,a.length])
        assert.equal(a.length, b.length)
        for (const [metric,k] of [['states','bad_states'],['checks','bad_checks'],['fields','fields']]) {
          const sum = group => group.reduce((s,r) => s + r[k], 0)
          const fixed = pair['fixed_' + metric], added = pair['added_' + metric]
          assert(fixed <= sum(a) && added <= sum(b), 'pair counts exceed failures')
          assert.equal(sum(a) - fixed + added, sum(b), 'pair totals disagree')
        }
      }
    }
  }
  assert.equal(n, pairs.length)
  return {models: models.length, cases: rows.length, summaries: expected.length, pairs: n}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log('Validated screened T27.4 observations', validate())
}
