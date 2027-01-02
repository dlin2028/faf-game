import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'

const tabs = name => new URL('../spec/' + name + '.tsv', import.meta.url)
const evidence = name => tabs('reference/fixtures/' + name)
const earlier = name => table(evidence(name))
const rows = earlier('T798/readers')
const history = earlier('T710/trials')
const prior = earlier('T706/recordings')
const group = name => Map.groupBy(earlier('T798/' + name), r => r.id)
const sum = (trials, key) => trials.reduce((n, r) => n + Number(r[key]), 0)

test('T798 repeats exactly the sim-132 batches with original omissions and both partners', () => {
  const ids = new Set(prior.filter(r => r.missing !== '-').map(r => r.batch))
  assert.equal(prior.length, 2180)
  assert.equal(ids.size, 13)
  assert.deepEqual(rows.map(r => r.id), history.map(r => r.id))
  assert.equal(new Set(rows.map(r => r.repeat)).size, 26)
  const pairs = Map.groupBy(rows, r => 'r132-' + r.group)
  assert.deepEqual(new Set(pairs.keys()), ids)
  for (const [batch, pair] of pairs) {
    assert.deepEqual(pair.map(r => r.probe), ['0', '1'])
    const source = prior.filter(r => r.batch === batch && r.missing !== '-')
    assert.equal(source.length, 1)
    const stem = source[0].id.slice(0, -1)
    assert.deepEqual(pair.map(r => r.id), [stem + 'a', stem + 'p'])
    assert.equal(pair[0].field, pair[1].field)
    for (const r of pair) {
      const first = prior.find(t => t.id === r.id)
      const saved = history.find(t => t.id === r.id)
      assert.deepEqual([r.original, r.script, r.absent, r.cap, r.states, r.entries, r.markers, r.checks],
        [first.replaySHA256, first.scriptSHA256, first.missing, first.cap, first.states, first.entries, first.markers, first.checks])
      assert.deepEqual([r.original, r.repeat, r.script, r.manifest, r.views, r.oldStrict],
        [saved.earlierTape, saved.repeatTape, saved.script, saved.manifest, saved.views, saved.strictNow])
      assert.notEqual(r.original, r.repeat)
      assert.equal(r.pin, 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
      assert.equal(r.strict, r.oldStrict)
      assert.equal(r.warnings, '1,1,1')
    }
  }
  const totals = trials => [trials.length, ...['states', 'views', 'checks', 'entries', 'markers', 'strict'].map(k => sum(trials, k))]
  assert.deepEqual(totals(rows), [26, 10026, 10026, 222, 180954, 77905, 2])
  assert.deepEqual(totals(rows.filter(t => t.field === 'syrtis')), [6, 1886, 1886, 40, 86850, 13905, 0])
})

test('T798 all 222 reports have measured advances and 15 retain the earlier omission', () => {
  const reports = group('reports')
  assert.equal(reports.size, rows.length)
  const recovered = []
  for (const [i, r] of rows.entries()) {
    const list = reports.get(r.id)
    assert.equal(list.length, Math.floor(+r.cap / 50) + 1)
    assert.equal(list.length, +r.checks)
    const missing = list.filter(t => t.old === '-')
    assert.equal(missing.map(t => t.beat).join(',') || '-', r.absent)
    assert.equal(list.length - missing.length, +history[i].earlier)
    for (const [n, t] of list.entries()) {
      assert.equal(+t.beat, 50 * n)
      assert.match(t.digest, /^[a-f0-9]{32}$/)
      assert(+t.advance >= +t.beat && +t.remaining >= 0)
      assert.equal(+t.advance + Number(t.remaining), +history[i].advancesNow)
      if (t.old !== '-') assert(+t.old >= +t.beat && +t.old <= +history[i].advancesBefore)
      else recovered.push({ id: r.id, beat: t.beat, advance: t.advance, delay: String(t.advance - t.beat), value: t.digest })
    }
  }
  assert.deepEqual(recovered, earlier('T710/reports'))
  const bytes = readFileSync(evidence('T798/reports'), 'utf8').replaceAll('\r\n', '\n').trimEnd()
  assert.equal(sha256(bytes), 'ade565d8f921d7f872b56a2199b8ee7413f4309e056066fa24b25c6bfec7723c')
})

test('T798 retains both post-cap comparisons and checks loads for both sim-132 actions', () => {
  const paths = table(tabs('reproduction/sim-132-changes')).map(r => r.path)
  assert.equal(paths.length, 2)
  const streams = group('streams'), loads = group('loads')
  assert.equal(loads.size, rows.length)
  assert.equal(streams.size, rows.length)
  for (const [i, r] of rows.entries()) {
    assert.deepEqual(loads.get(r.id), paths.map(path => ({ id: r.id, path, count: '0' })))
    const list = streams.get(r.id)
    assert.deepEqual(list.map(t => t.stream), ['state', 'checks', 'views', 'entries'])
    assert.deepEqual(list.map(t => t.live), [r.states, r.checks, r.views, r.entries])
    const earlierTail = list.filter(t => t.earlier !== '-').map(t => t.stream + '/' + t.earlier)
    assert.equal(earlierTail.join(',') || '-', history[i].later)
    const changed = list.filter(t => +t.different)
    assert.deepEqual(changed.map(t => t.stream), r.strict === '1' ? [] : ['views', 'entries'])
    for (const t of list) {
      if (t.different === '0') {
        assert.equal(t.installedTail, t.referenceTail)
        assert.deepEqual([t.tick, t.field], ['-', '-'])
      } else {
        assert.equal(t.field, 'presence')
        assert(+t.installedTail > +t.referenceTail)
        assert.equal(+t.tick, +r.cap + 1 + Number(list[2].referenceTail))
        assert.equal(+t.different, list[2].installedTail - list[2].referenceTail)
      }
    }
  }
})
