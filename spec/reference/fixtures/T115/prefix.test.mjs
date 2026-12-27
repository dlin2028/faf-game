import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const rows = name => records(read(name + '.tsv'), name)
const runs = ['B', 'T', 'S', 'AX', 'A', 'SX', 'X', 'SA', 'sim32', 'sim34']
const labels = runs.map((_, i) => String(i < 8 ? i + 1 : i === 8 ? 32 : 34))
const models = ['urs0201', 'ura0104', 'xea0306']
const arms = rows('arms')
const inputs = rows('inputs')
const samples = rows('boundary')
const recordings = rows('recordings')
const delivery = rows('reports')
const earlier = rows('../T86/fresh').find(r => r.case === 'A29')
const sha = s => hash('sha256', s)
const values = (r, keys) => keys.map(k => r[k])
const changed = (a, b) => a.urs0201 !== b.urs0201

test('T115 covers all eight choices and only the ship predicts every observed prefix', () => {
  const method = sha(read('method.md'))
  const tools = JSON.parse(read('../../../reproduction/pins.json')).tools
  for (const table of [arms, inputs]) assert.deepEqual(table.map(r => r.run), labels.slice(0, 8))
  assert.equal(new Set(inputs.map(r => r.manifest_sha256)).size, 8)
  assert.equal(inputs[0].manifest_sha256, JSON.parse(read('../../../paint/d11/edition.json')).manifest_sha256)
  assert.equal(inputs[1].manifest_sha256, JSON.parse(read('../../../forms/sim-34/edition.json')).manifest_sha256)
  for (const [i, a] of arms.entries()) {
    const flags = [...'SAX'].map(k => Number(i === 1 || runs[i].includes(k)))
    const r = inputs[i]
    assert.deepEqual(values(a, models).map(Number), flags)
    assert.deepEqual(values(r, models).map(Number), flags)
    assert.equal(r.match_sha256, earlier.match_sha256)
    assert.equal(r.method_sha256, method)
    assert.equal(r.files, '6500')
    assert.equal(r.server_sha256, tools[0].sha256)
    assert.equal(r.sidecar_sha256, tools[2].sha256)
    assert.equal(+r.bytes, +inputs[0].bytes + 20 * flags[0] + 16 * flags[1] + 56 * flags[2])
    assert.equal(a.initial_T, a.final_T)
    for (const j of [0, 1]) {
      const same = !changed(a, arms[j])
      assert.equal(a.states_sha256 === arms[j].states_sha256, same)
      assert.equal(a.checks_sha256 === arms[j].checks_sha256, same)
      assert.equal(+a['states_vs_' + runs[j]], same ? 0 : 83)
      assert.equal(+a['checks_vs_' + runs[j]], same ? 0 : 2)
    }
  }
  assert.deepEqual(models.map(k => arms.filter(a => a[k] === a.final_T).length), [8, 4, 4])
})

test('T115 keeps the live sample, delivered report and final advance distinct', () => {
  assert.deepEqual(recordings.map(r => r.run), labels)
  assert.deepEqual(samples.map(r => r.run), labels)
  assert.equal(delivery.length, 433)
  const commands = Buffer.concat([Buffer.from('01040000', 'hex'), Buffer.alloc(21600 * 7, Buffer.from('00070001000000', 'hex'))])
  const missing = []
  for (const [i, r] of recordings.entries()) {
    const short = i < 8
    assert.equal(+r.ended, Number(!short))
    assert.equal(+r.last, short ? 21600 : i === 8 ? 49427 : 36031)
    assert.equal(+r.states, +r.last + 1)
    assert.equal(+r.checks, Math.floor(+r.last / 50) + 1)
    assert.equal(+r.reports, +r.checks - Number(short))
    assert.equal(+r.missing, Number(short))
    assert.equal(r.first_missing, short ? '21600' : '')
    assert.equal(r.header_sha256, recordings[0].header_sha256)
    assert.equal(r.inputs_21600_sha256, sha(commands))
    assert.equal(+r.header_bytes, 3587)
    assert.equal(+r.source_selections, 1)
    assert.equal(+r.advances, +r.last + +r.surplus_advances)
    assert.equal(+r.bytes, 3587 + 4 + 7 * r.advances + 23 * r.reports)
    assert.equal(r.covered, r.reports)
    for (const k of ['extra', 'duplicate', 'wrong_source', 'wrong_digest', 'bad_position', 'out_of_order']) {
      assert.equal(r[k], '0', k)
    }
    let last = -1
    const lags = []
    for (const [n, row] of delivery.entries()) {
      assert.equal(row.beat, String(50 * n))
      const position = row[runs[i]]
      if (position === '') {
        missing.push([i, n * 50])
        continue
      }
      assert.match(position, /^(0|[1-9]\d*)$/)
      const lag = +position - n * 50
      assert.ok(lag >= 0 && lag < 128 && +position >= last && +position < +r.advances)
      lags.push(lag)
      last = +position
    }
    for (const beat of [21550, 21600]) assert.equal(samples[i]['prior_' + beat], delivery[beat / 50][runs[i]])
    if (short) {
      assert.equal(+r.advances, 21601)
      assert.equal(+r.last_measured, 21550)
      assert.equal(+r.last_prior, last)
      assert.equal(+r.max_delay, Math.max(...lags))
      assert.equal(+r.min_delay, Math.min(...lags))
      assert.equal(+r.on_beat, lags.filter(v => !v).length)
    }
  }
  assert.deepEqual(missing, arms.map((_, i) => [i, 21600]))
  assert.deepEqual(values(delivery.at(-1), ['sim32', 'sim34']), ['21601', '21605'])
  assert.equal(recordings[8].replay_sha256, earlier.replay_sha256)
})

test('T115 reconstructs the 45 comparisons including the shorter live and report intervals', () => {
  const pairs = rows('pairs')
  const predictions = [...arms, arms[0], arms[1]]
  let n = 0
  for (const [i, left] of recordings.entries()) {
    for (let j = i + 1; j < recordings.length; j++) {
      const right = recordings[j]
      const r = pairs[n++]
      const end = Math.min(+left.last, +right.last)
      const differs = changed(predictions[i], predictions[j])
      assert.deepEqual([r.run1, r.run2, +r.last], [left.run, right.run, end])
      const counts = Math.floor(end / 50) + 1
      assert.equal(+r.changed_states, differs ? end - 21517 : 0)
      assert.equal(+r.changed_checks, differs ? counts - 431 : 0)
      assert.equal(r.first_state, differs ? '21518' : '')
      assert.equal(r.first_check, differs ? '21550' : '')
      assert.equal(r.last_state, differs ? String(end) : '')
      assert.equal(r.last_check, differs ? String((counts - 1) * 50) : '')
      for (const key of ['state_21517', 'check_21500']) assert.equal(samples[i][key], samples[j][key])
      for (const key of ['state_21518', 'state_21600', 'check_21550', 'check_21600']) {
        assert.equal(samples[i][key] !== samples[j][key], differs)
      }
      const common = +left.ended ? counts : 432
      assert.equal(+r.common, common)
      assert.equal(+r.changed_payload, differs ? common - 431 : 0)
      assert.equal(r.first_payload, differs ? '21550' : '')
      assert.equal(+r.only1, 0)
      assert.equal(+r.only2, +right.ended - +left.ended)
      assert.equal(+r.missing_both, 1 - +right.ended)
      for (const [k, entry] of [left, right].entries()) {
        assert.equal(+r['later_states' + (k + 1)], +entry.last - end)
        assert.equal(+r['later_reports' + (k + 1)], +entry.checks - counts)
      }
      if (end === 21600) {
        const moved = delivery.slice(0, common).filter(row => row[runs[i]] !== row[runs[j]])
        assert.equal(+r.moved, moved.length)
        assert.equal(r.first_moved, moved[0]?.beat ?? '')
      }
    }
  }
  assert.equal(n, 45)
  assert.equal(n, pairs.length)
})

test('T115 separates model diagnostics and previously observed game results', () => {
  const names = rows('selectors')
  const warnings = rows('warnings')
  const barrel = names.find(r => r.name_sha256 === sha('CannonBarrel_L'))
  for (const [i, row] of warnings.entries()) {
    assert.equal(row.run, labels[i])
    assert.equal(+row.total, Object.values(row).slice(2).reduce((sum, count) => sum + +count, 0))
    assert.equal(+row.selector, names.reduce((sum, r) => sum + +r[runs[i]], 0))
    if (i < 8) {
      assert.equal(row.appData, '1')
      assert.equal(row.selector, barrel[runs[i]])
      assert.equal(+row.total, +arms[i].final_T ? 65 : 67)
    }
  }
  const players = rows('outcomes')
  assert.equal(players.length, 8)
  assert.deepEqual(players.map(r => r.built_32), earlier.built.split(','))
  assert.ok(players.every(r => r.beat_32 !== r.beat_34))
  for (const [i, entry] of rows('history').entries()) {
    assert.equal(entry.run, labels[i + 8])
    assert.equal(entry.last, recordings[i + 8].last)
    assert.equal(+entry.reader_states, +entry.last + 3)
    assert.equal(entry.reader_checks, recordings[i + 8].checks)
    assert.equal(entry.team, i ? '2' : '3')
    const wins = players.filter(r => r['won_' + entry.run] === '1')
    assert.deepEqual(wins.map(r => r.army), i ? ['1', '3', '5', '7'] : ['4'])
    assert.ok(wins.every(r => r.team === entry.team))
  }
})
