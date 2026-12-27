import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const sha = data => createHash('sha256').update(data).digest('hex')
const receipt = data => sha(JSON.stringify(data, null, 2) + '\n')
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const names = ['settings', 'requests', 'runs', 'processes', 'reports', 'histories', 'tails', 'access']
const raw = names.map(name => read(name + '.tsv'))
const tables = Object.fromEntries(names.map((key, i) => {
  const [header, ...rows] = raw[i].trimEnd().split('\n').map(line => line.split('\t'))
  assert.equal(new Set(header).size, header.length)
  return [key, rows.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((name, j) => [name, row[j]]))
  })]
}))
const equal = assert.deepEqual
const sum = (rows, fn) => rows.reduce((total, row) => total + fn(row), 0)
const labels = rows => rows.map(row => row.label)
const sampleHash = (values, step) => sha(values.map((s, i) => i * step + ' ' + s + '\r\n').join(''))
const differences = (a, b) => a.flatMap((value, i) => i < b.length && b[i] !== value ? [i] : [])

function plan(settings) {
  const options = JSON.parse(read('../T01/settings.json')).options
  const original = {}, defaults = {}, changes = []
  equal([options.length, settings.length], [33, 33])
  for (const [index, item] of options.entries()) {
    const m = index + 1, id = String(m).padStart(2, '0')
    const { key, values, default: d } = item
    const value = values[(54 + m * 40 + m * m) % 59 % values.length]
    equal(settings[index], { id, key, default_json: JSON.stringify(d), observed_json: JSON.stringify(value) }, 'typed setting')
    defaults[key] = d
    original[key] = value
    if (d !== value) changes.push({ id, key })
  }
  equal(changes.length, 21)
  const rows = []
  function add(label, stage, cap, options, baseline = '-', key = '-') {
    rows.push({ label, stage, cap, options, baseline, key })
  }
  add('g04', 'historical', 83, original)
  for (const id of ['read1', 'read2', 'b83', 'b133a', 'b133b']) {
    add(id, 'controls', id.startsWith('b133') ? 133 : 83, original, 'g04')
  }
  add('D', 'options', 133, defaults, 'b133a')
  for (const { id, key } of changes) add('reset-' + id, 'options', 133, { ...original, [key]: defaults[key] }, 'b133a', key)
  for (const { id, key } of changes) add('set-' + id, 'options', 133, { ...defaults, [key]: original[key] }, 'D', key)
  for (const [label, base] of [['d233', 'D'], ['reset233', 'reset-29'], ['set233', 'set-29'], ['b233', 'b133a']]) {
    add(label, 'hold', 233, rows.find(row => row.label === base).options, base)
  }
  return rows
}

function commandBytes(run, reports, checks) {
  const n = Number(run.advances)
  assert(Number.isInteger(n) && n > Number(run.cap) && n < Number(run.cap) + 100)
  equal(reports.length, checks.length, 'report count')
  const advance = '00070001000000'
  let hex = '01040000', prior = 0
  for (const [i, row] of reports.entries()) {
    const beat = 50 * i, next = Number(row.prior)
    assert(Number.isInteger(next) && next >= prior && next < n, 'report order')
    assert(i === 0 ? next === 0 : next >= beat && next <= beat + 127, 'report lag')
    hex += advance.repeat(next - prior)
    equal([row.beat, row.source, row.digest, Number(row.offset)],
      [String(beat), '0', checks[i], Number(run.command_offset) + hex.length / 2], 'report evidence')
    const tail = Buffer.alloc(4)
    tail.writeUInt32LE(beat)
    hex += '031700' + row.digest + tail.toString('hex')
    prior = next
  }
  const bytes = Buffer.from(hex + advance.repeat(n - prior), 'hex')
  equal(bytes.length + Number(run.command_offset), Number(run.bytes), 'recording size')
  equal(sha(bytes), run.commands_sha256, 'command receipt')
  return bytes
}

function processReceipt(p, cap, live, checks, tail) {
  const server = p.role === 'server', states = server ? live : live.concat(tail)
  equal([p.status, p.ended, p.stop, p.outcomes, p.desyncs, p.mismatches, p.crash], server
    ? ['0', '0', '--stop-beat', '0', '-', '-', '-']
    : ['0', '0', 'advance-eof', '-', '0', '0', '0'], 'process end')
  const elapsedMs = Number(p.elapsed_ms)
  assert(Number.isSafeInteger(elapsedMs) && elapsedMs > 0, 'process duration')
  equal(p.receipt_sha256, receipt({ status: 0, elapsedMs }), 'process receipt')
  equal([Number(p.last_beat) + 1, Math.ceil(states.length / 50)], [states.length, checks.length], 'sample coverage')
  equal(p.states_sha256, sampleHash(states, 1), 'state receipt')
  equal(p.checks_sha256, sampleHash(checks, 50), 'check receipt')
  const short = cap === 83
  equal([p.profile, p.build, p.target, p.other_fault, p.other_warning],
    ['1', short && server ? '2' : '4', short ? (server ? '0' : '1') : '2', '0', '0'], 'diagnostic classes')
  return elapsedMs
}

function verify({ settings, requests, runs, processes, reports, histories, tails, access }) {
  const schedule = plan(settings)
  equal(labels(runs), labels(schedule), 'planned order')
  equal(labels(tails), labels(runs))
  equal(labels(access), labels(runs))
  equal(labels(histories), ['d233', 'reset233', 'set233', 'b233', 'reset-06', 'reset-28', 'set-06', 'set-28'])
  const first = new Map(), cases = {}
  let last = 0, count = 0, pos = 0
  for (const [i, trial] of schedule.entries()) {
    const { label, stage, options, baseline, key, cap } = trial, run = runs[i]
    equal([run.stage, run.cap, run.baseline, run.key], [stage, String(cap), baseline, key], 'plan')
    const setting = sha(JSON.stringify(Object.entries(options)))
    if (!first.has(setting)) first.set(setting, label)
    const flag = options.CheatsEnabled === 'true'
    equal([run.flag, run.rejection_offset], flag ? ['1', String(Number(run.command_offset) - 1511)] : ['0', '-'], 'header')
    const scored = stage === 'options' || stage === 'hold'
    equal(run.fixed_prediction, scored ? (options.BuildMult === '5.4' ? '1' : '0') : '-', 'fixed prediction')
    const history = histories.find(x => x.label === run.history)
    const live = history.states.split(',').slice(0, cap + 1)
    const checks = history.checks.split(',').slice(0, Math.ceil((cap + 1) / 50))
    const tail = tails[i].reader_states.split(',')
    equal([live.length, checks.length, live.length + tail.length], [cap + 1, Math.floor(cap / 50) + 1, Number(run.advances) + 3], 'reader coverage')
    assert([...live, ...tail].every(x => /^[a-f0-9]{16}$/.test(x)) && checks.every(x => /^[a-f0-9]{32}$/.test(x)))
    const batch = reports.slice(pos, pos + checks.length)
    equal(labels(batch), checks.map(() => label), 'report order')
    pos += checks.length
    const bytes = commandBytes(run, batch, checks)
    const row = cases[label] = { live, checks, bytes, full: live.concat(tail), replay: run.replay_sha256 }
    const roles = label.startsWith('read') ? ['reader'] : ['server', 'reader']
    let elapsed = 0
    for (const role of roles) {
      const p = processes[count++]
      equal([p.label, p.role], [label, role], 'process order')
      elapsed += processReceipt(p, cap, live, checks, tail)
      row[role] = Number(p.target) > 0
    }
    if (i === 0) equal([run.start_ms, run.close_ms, run.elapsed_ms], ['-', '-', '-'])
    else {
      const start = Number(run.start_ms), close = Number(run.close_ms)
      assert(start >= last && close - start >= elapsed && close - start <= Number(run.elapsed_ms), 'receipt window')
      last = close
    }
    const a = access[i]
    equal([a.registrations, a.open, a.list, a.listed], ['5334', '2', '24', '4786'], 'registry and access')
    const family = cap === 83 ? [22, 9772, 18, 10, 19438] : options.BuildMult === '1.5' ? [22, 9773, 18, 10, 19440]
      : cap === 133 ? [34, 9778, 27, 15, 19463] : [44, 9781, 35, 21, 19479]
    equal([a.read, a.map, a.content, a.models, a.distinct_pairs].map(Number), family, 'access counts')
  }
  equal([first.size, count, pos, last], [44, processes.length, reports.length, 324883])
  equal(requests.map(r => [r.settings_sha256, r.label]), [...first], 'typed request order')
  for (const name of ['match_sha256', 'header_sha256']) equal(new Set(requests.map(r => r[name])).size, 44)
  equal(requests[0].match_sha256, '3a67232e4abab26e413953f5979c8afaa245eec27b051f2be8cc97ae522d3efb')
  equal(cases.g04.replay, '150ed91315d0d293d57b446d1e0520045bd330ecdc73a4e8716363ce70c0803f')
  equal(processes[0].states_sha256, '2765cf53c4d818f689b3546ecd28f12a69a7e40622f2c995a6bb747a708b45e9')
  equal(processes[1].states_sha256, '0465310765370d91acb5117ebde42e310917d68876efd6889b44e848bd2eed85')
  for (const [n, pin] of [
    [6, '25c57d05e59fa591bc8c957690c79df59bced2000eeaa6cd3a4270dabea8f24a'],
    [49, '3b2bb49ab84eef903090ba40f6d228088fc5da89015f6e72b0ac76ecc93a8c03'],
    [53, 'ee252428bea98558208665193b995dd91c5a5a9381d643cf1b76f40b47daf244']
  ]) equal(receipt(Object.fromEntries(runs.slice(0, n).map(r => [r.label, r.case_sha256]))), pin, 'case seal')
  return cases
}

test('typed requests, stage seals, process receipts, all states and command bytes', () => {
  verify(tables)
  equal(sha(raw.join('')), 'd2fc8f7624f685314dd8e0ba83bda0ee587892bbc2e126bf18f2e66f64224389')
})

test('live prefixes, shutdown differences and repeated recordings', () => {
  const c = verify(tables)
  for (const label of ['read1', 'read2', 'b83']) {
    equal(c[label].replay, c.g04.replay)
    equal(c[label].full, c.g04.full)
  }
  for (const label of ['b133a', 'b133b']) {
    equal(c[label].live.slice(0, 84), c.g04.live)
    equal(c[label].checks.slice(0, 2), c.g04.checks)
    equal(differences(c.g04.full, c[label].live), [95, 96])
  }
  equal(c.b133a.live, c.b133b.live)
  equal(c.b133a.checks, c.b133b.checks)
  equal(differences(c.b133a.full, c.b133b.full), [147, 148])
  equal([c.b133a.full.length, c.b133b.full.length], [149, 150])
  for (const [left, right, count] of [
    ['g04', 'b133a', 387], ['g04', 'b133b', 394], ['b133a', 'b133b', 40],
    ['D', 'd233', 790], ['reset-29', 'reset233', 758], ['set-29', 'set233', 779],
    ['b133a', 'b233', 791], ['b133b', 'b233', 772]
  ]) {
    const bytes = [...c[right].bytes]
    equal(bytes.filter((v, i) => v !== c[left].bytes[i]).length, count)
  }
  for (const [id, ref, at] of [['d233', 'D', 144], ['reset233', 'reset-29', 147],
    ['set233', 'set-29', 144], ['b233', 'b133a', 147], ['b233', 'b133b', 148]]) {
    equal(c[id].live.slice(0, 134), c[ref].live)
    equal(c[id].checks.slice(0, 3), c[ref].checks)
    equal(differences(c[ref].full, c[id].live), [at, at + 1])
  }
})

test('single changes, observed baseline predictions and fixed predictions', () => {
  const cases = verify(tables), scored = tables.runs.slice(6)
  const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i)
  for (const { label, baseline, key, stage } of scored.filter(r => r.stage === 'options')) {
    const a = cases[baseline], b = cases[label]
    const states = { '-': range(1, 133), UnitCap: [16, 34, 52, 70, 88, 106, 124], CheatMult: range(1, 133), BuildMult: range(63, 133) }
    equal(differences(a.live, b.live), states[key] ?? [], stage + ' ' + label)
    equal(differences(a.checks, b.checks).map(i => 50 * i), { '-': [50, 100], CheatMult: [50, 100], BuildMult: [100] }[key] ?? [])
  }
  for (const role of ['server', 'reader']) {
    const misses = [], fixedMisses = [], flips = []
    for (const { label, baseline, key, fixed_prediction } of scored) {
      const observed = cases[label][role], reference = cases[baseline][role]
      const fixed = fixed_prediction === '1'
      const predicted = key === '-' || key === 'BuildMult' ? fixed : reference
      if (predicted !== observed) misses.push(label)
      if (fixed !== observed) fixedMisses.push(label)
      if (key !== '-' && observed !== reference) flips.push(label)
    }
    equal([scored.length, flips], [47, []])
    equal(misses, ['D', 'reset-29', 'd233', 'reset233'])
    equal(fixedMisses.length, 24)
    equal(fixedMisses.filter(id => !misses.includes(id)), labels(scored.filter(r => r.label.startsWith('set-') && r.key !== 'BuildMult')))
  }
})

test('fresh process totals exclude the historical pair and count repeats only on playback', () => {
  const fresh = tables.runs.slice(1), newGames = fresh.slice(2)
  equal(new Set(newGames.map(r => r.replay_sha256)).size, 50)
  equal([sum(newGames, r => Number(r.advances)), sum(newGames, r => Number(r.flag)), sum(fresh, r => Number(r.flag))], [7599, 26, 28])
  equal(sum(fresh, r => Number(r.elapsed_ms)), 284734)
  equal(sum(tables.tails.slice(1), r => r.reader_states.split(',').length), 725)
  const reports = tables.reports.filter(r => !['g04', 'read1', 'read2'].includes(r.label))
  equal([reports.length, reports.filter(r => r.beat === '0').length, reports.filter(r => r.prior === r.beat).length,
    Math.max(...reports.map(r => r.prior - r.beat))], [157, 50, 58, 14])
  const fields = ['elapsed_ms', 'build', 'target', 'profile']
  for (const role of ['server', 'reader']) {
    const rows = tables.processes.slice(2).filter(r => r.role === role)
    const totals = [rows.length, sum(rows, r => Number(r.last_beat) + 1), sum(rows, r => Math.ceil((Number(r.last_beat) + 1) / 50)),
      ...fields.map(key => sum(rows, r => Number(r[key])))]
    equal(totals, role === 'server' ? [50, 7050, 157, 149102, 198, 98, 50] : [52, 7943, 161, 120275, 208, 101, 52])
  }
  const traces = tables.access.slice(1)
  equal(sum(traces, r => sum(['read', 'open', 'map', 'stat', 'list', 'listed'], k => Number(r[k]))), 1251240)
  equal(new Set(traces.map(r => r.set_sha256)).size, 4)
})

test('reject crossed requests, missing evidence and relabelled outcomes before checking the table pin', () => {
  for (const [reason, mutate] of [
    [/typed setting/, t => { t.settings[28].observed_json = '5.4' }],
    [/planned order/, t => { t.runs[7] = t.runs[8] }],
    [/process end/, t => { t.processes[6].status = '1' }],
    [/process receipt/, t => { t.processes[1].elapsed_ms = '12' }],
    [/receipt window/, t => { t.runs[2].start_ms = '0' }],
    [/header/, t => { t.runs[4].rejection_offset = '-' }],
    [/diagnostic classes/, t => { Object.assign(t.processes[6], { build: '6', target: '0' }) }],
    [/reader coverage/, t => { t.tails[1].reader_states = t.tails[1].reader_states.slice(17) }],
    [/state receipt/, t => { t.histories[3].states = t.histories[0].states }],
    [/report evidence/, t => { t.reports[1].beat = '49' }],
    [/report evidence/, t => { t.reports[1].digest = t.reports[0].digest }],
    [/report evidence/, t => { t.reports[0].source = '1' }],
    [/command receipt/, t => { t.runs[4].commands_sha256 = t.runs[5].commands_sha256 }],
    [/command receipt/, t => { Object.assign(t.reports[10], { prior: '102', offset: '3858' }) }],
    [/case seal/, t => { t.runs[5].case_sha256 = t.runs[4].case_sha256 }],
    [/fixed prediction/, t => { t.runs[6].fixed_prediction = '1' }]
  ]) {
    const altered = structuredClone(tables)
    mutate(altered)
    assert.throws(() => verify(altered), reason)
  }
})
