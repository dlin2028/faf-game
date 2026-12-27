import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => hash('sha256', text)
const digest = rows => sha(rows.map(row => row.join('\t') + '\n').join(''))
const values = (row, fields) => fields.split(' ').map(key => row[key])
const numbers = (row, fields) => values(row, fields).map(Number)

function table(name) {
  const [head, ...lines] = read(name + '.tsv').trimEnd().split('\n')
  const columns = head.split('\t')
  assert.equal(new Set(columns).size, columns.length)
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, columns.length, name)
    assert.ok(cells.every(Boolean), name)
    return Object.fromEntries(columns.map((key, i) => [key, cells[i]]))
  })
}

const recordings = table('recordings')
const pairs = table('pairs')
const readers = table('readers')
const streams = table('streams')
const events = table('events')
const names = ['W32', 'a016', 'A16', 'A29', 'A01-8-00']
const roles = ['first', 'second']
const relay = table('../L41/writers').find(r => r.id === 'W32')
const own = table('../L41/readers').find(r => r.id === 'W32O')
const host = table('../L39/pairs').find(r => r.article === 'a016')
const peerGrid = table('../L39/reports').filter(r => r.article === 'a016')
const ford = table('../T112/recordings').find(r => r.writer === 'P')
const historical = table('../T112/readers').find(r => r.role === 'P-reader')
const fordEnd = table('../T112/roles').find(r => r.role === 'P-reader').end
const outer = item => table('../T110/a29-inputs').find(r => r.item === item)
const reference = (name, edition) => table('../T110/a29-' + name)
  .find(r => r.edition === edition && (!r.role || r.role === 'ordinary'))
const control = 'A01-8-00'
const grid = {
  W32: table('../L40/reports').map(r => numbers(r, 'source beat prior')),
  a016: peerGrid.flatMap(r => [[0, +r.beat, +r.prior0], [1, +r.beat, +r.prior1]]),
  A16: table('../T112/reports').map(r => [0, +r.beat, +r.P]),
  A29: table('../T100/reports').map(r => [0, +r.beat, +r.prior_advances]),
  [control]: [[0, 0, 0], [0, 50, 64]],
}

test('the five input identities and source positions agree with the selected writers', () => {
  const [w, h, f, o, s] = recordings
  assert.deepEqual(recordings.map(r => r.case), names)
  assert.deepEqual(recordings.map(r => r.producer), ['skirmish', 'native-peer', 'local', 'local', 'local'])
  assert.deepEqual(recordings.map(r => r.field), ['relay_plain', 'silence_ridge', 'arsenic_ford', 'outer_beacon', 'kestrel_reach'])
  const fields = table('../../../atlas/fields')
  for (const r of recordings) {
    assert.equal(r.armies, fields.find(m => m.id === r.field).slots)
    assert.equal(+r.headerBytes + +r.commandBytes, +r.bytes)
    assert.equal(+r.orders, Number(r.case === 'a016'))
    assert.equal(+r.sources, r.case === 'a016' ? 2 : 1)
    const rows = grid[r.case]
    assert.equal(r.positionsSha256, digest(rows))
    const lag = rows.map(([source, beat, prior], i) => {
      assert.equal(source, i % +r.sources)
      assert.equal(beat, 50 * Math.floor(i / +r.sources))
      assert.ok(prior >= beat && prior <= beat + (beat ? 127 : 0) && prior <= +r.advances)
      return prior - beat
    })
    assert.deepEqual(numbers(r, 'reports onBeat delayed maxDelay'),
      [rows.length, lag.filter(n => !n).length, lag.filter(Boolean).length, Math.max(...lag)])
    if (r.producer === 'local') assert.equal(+r.records, +r.advances + rows.length + 1)
  }
  const fileFields = 'bytes fileSha256 headerBytes headerSha256 commandsSha256 advances records'
  assert.deepEqual(values(w, fileFields), values(relay, 'bytes fileSha256 header headerSha256 commandsSha256 advances records'))
  assert.equal(w.seed, relay.seed)
  assert.deepEqual(values(h, fileFields), values(host, 'hostBytes hostSha256 headerBytes hostHeaderSha256 commandSha256 advances records'))
  assert.deepEqual(values(f, 'bytes fileSha256 advances reports onBeat'), values(ford, 'bytes recording_sha256 advances reports same_beat'))
  assert.ok(read('../T112/findings.md').includes(f.headerSha256))
  assert.deepEqual(values(o, 'bytes fileSha256'), values(outer('recording'), 'bytes sha256'))
  assert.deepEqual(values(o, 'commandBytes commandsSha256'), values(outer('commands'), 'bytes sha256'))
  assert.deepEqual([+f.seed, +o.seed], [4165, 4165])
  assert.ok(read('partial.md').includes(s.fileSha256))
  assert.ok(read('../T118/method.md').includes('start-' + s.case))
  assert.deepEqual(numbers(s, 'seed advances'), [9821, 84])
})

const expectedPairs = ['A', 'B', 'C'].flatMap(series =>
  names.slice(0, series === 'A' ? 3 : 5).map(key => [series, key]))
const bounds = {
  W32: [+own.firstEnd, +own.firstEnd],
  a016: [+host.end, +host.end],
  A16: [+fordEnd, +fordEnd],
  A29: ['sim-33', 'sim-34'].map(build => +reference('runs', build).end),
  [control]: [84, 84],
}

function checkPairs(data) {
  assert.deepEqual(data.map(r => [r.series, r.case]), expectedPairs)
  const diffs = table('../T110/a29-differences')
  for (const r of data) {
    const [left, right] = bounds[r.case]
    const changed = r.case === 'A29'
    const stopped = r.case === control
    const comparison = changed ? 'no' : stopped ? 'unknown' : 'yes'
    assert.deepEqual(numbers(r, 'exit bound1 bound2'), [changed ? 2 : stopped ? 1 : 0, left, right])
    const pair = readers.filter(x => x.series === r.series && x.case === r.case)
    assert.equal(r.complete, pair.every(x => x.reportPass === 'yes' && x.missingResults === '0') ? 'yes' : 'no')
    assert.deepEqual(values(r, 'endsEqual eventsEqual outcomesEqual'), Array(3).fill(comparison))
    for (const [name, step, lane] of [['state', 1, 'live'], ['check', 50, 'checks']]) {
      const [n, m] = [left, right].map(beat => Math.floor(beat / step) + 1)
      const label = name === 'state' ? 'State' : 'Check'
      const summary = [r[name + 's'], r[name + 'Diff'], r['first' + label], r['last' + label],
        r[name + 'sOnly1'], r[name + 'sOnly2']]
      assert.deepEqual([+summary[0], +summary[4], +summary[5]], [Math.min(n, m), Math.max(0, n - m), Math.max(0, m - n)])
      if (changed) {
        assert.deepEqual(summary, values(diffs.find(x => x.stream === lane), 'common different first last parent_only candidate_only'))
      } else assert.deepEqual(summary.slice(1, 4), ['0', '-', '-'])
    }
    const later = [left + 1, left + 2].filter(beat => beat > right && beat <= right + 2)
    assert.equal(r.tailEvidence, later.length === 2 ? 'yes' : 'unknown')
    const claim = changed && r.series === 'B' ? ['no', 'yes'] : [r.tailEvidence, r.tailEvidence]
    assert.deepEqual(values(r, 'stateTailClaim checkTailClaim'), claim)
  }
}

test('all 13 comparisons preserve the old tail claim and the corrected scope', () => checkPairs(pairs))

function checkReaders(data) {
  assert.deepEqual(data.map(r => [r.series, r.case, r.reader]),
    expectedPairs.flatMap(([series, key]) => roles.map(role => [series, key, role])))
  const approved = read('method.md')
  const registrationCount = table('../T02/registry').length
  assert.equal(registrationCount, 5334)
  for (const r of data) {
    const i = roles.indexOf(r.reader)
    const recording = recordings.find(x => x.case === r.case)
    const stopped = r.case === control
    const bound = bounds[r.case][i]
    const diverged = r.case === 'A29' && i === 1
    const stream = streams.find(s => s.case === r.case && (s.scope === 'both' || s.scope === r.reader))
    const build = i ? 'sim-34' : r.case === 'A29' ? 'sim-33' : recording.producer === 'local' ? 'sim-34' : 'sim-32'
    const launcher = r.case === 'A29' || (!i && recording.producer === 'local') ? 'Historical' : 'Local'
    assert.deepEqual([r.build, r.launcher], [build, launcher])
    assert.ok(approved.includes('| ' + build + ' | ' + launcher + ' |'))
    assert.equal(r.end, stopped ? '-' : String(bound))
    assert.deepEqual(numbers(r, 'states checks registrations'), [bound + 3, Math.ceil((bound + 3) / 50), registrationCount])
    assert.deepEqual(values(r, 'states checks desyncs'), values(stream, 'states checks flags'))
    assert.equal(+r.missingResults + +stream.events, +recording.armies)
    const eligible = grid[r.case].filter(([, beat]) => beat <= bound)
    const extra = grid[r.case].filter(([, beat]) => beat > bound)
    assert.equal(+r.matched + +r.different, eligible.length)
    assert.equal(+r.extra, extra.length)
    assert.equal(r.firstExtra, extra.length ? String(extra[0][1]) : '-')
    assert.deepEqual(numbers(r, 'gaps invalid'), [0, 0])
    assert.equal(r.reportPass, diverged || stopped ? 'no' : 'yes')
    assert.equal(r.firstFailure, diverged && r.series === 'C' ? reference('reports', build).first_different : '-')
    assert.deepEqual(numbers(r, 'exit desyncs mismatches different'), [Number(diverged), +stream.flags, +stream.flags, +stream.flags])
    if (r.case === 'A29') {
      const run = reference('runs', build)
      assert.deepEqual(values(r, 'matched different extra'), values(run, 'matching different later'))
      assert.equal(r.warnings, reference('warnings', build).total)
      assert.deepEqual(values(r, 'content models distinct accessSetSha256'), values(reference('access', build), 'content models distinct set_sha256'))
    }
    const prior = data.find(x => x.series === 'B' && x.case === r.case && x.reader === r.reader)
    assert.deepEqual(values(r, 'accessSetSha256 content models distinct warnings'), values(prior, 'accessSetSha256 content models distinct warnings'))
    assert.equal(+r.read - +prior.read, r.case === 'A29' && r.series === 'C' && !i ? 3 : 0)
    assert.ok(Math.abs(+r.stat - +prior.stat) <= 2)
  }
}

test('all 26 readers account for both native status and report status', () => checkReaders(readers))

test('A29 flags follow the positions of the 290 differing reports', () => {
  const run = reference('reports', 'sim-34')
  const after = grid.A29.filter(([, beat]) => beat > bounds.A29[1])
  const changed = grid.A29.filter(([, beat]) => beat >= +run.first_different && beat <= +run.last_different)
  assert.equal(changed.length, +run.native_stdout)
  assert.equal(changed.filter(([, beat, prior]) => beat === prior).length, 17)
  assert.deepEqual([after.length, after[0][1]], [268, +run.first_later])
  const flags = changed.map(([, , prior]) => [prior + 1, 1])
  const stream = streams.find(r => r.case === 'A29' && r.scope === 'second')
  assert.deepEqual([flags.length, flags[0][0], flags.at(-1)[0]], numbers(stream, 'flags firstFlag lastFlag'))
  assert.equal(digest(flags), reference('outcomes', 'sim-34').flags_sha256)
})

function checkEvents(data) {
  assert.equal(data.length, 22)
  for (const s of streams) {
    const rows = data.filter(r => r.case === s.case && r.scope === s.scope)
    assert.equal(rows.length, +s.events)
    assert.equal(new Set(rows.map(r => r.army)).size, rows.length)
    assert.equal(s.eventSha256, digest(rows.map(r => values(r, 'beat army result'))))
    for (const [i, r] of rows.entries()) {
      assert.equal(+r.ordinal, i + 1)
      assert.ok(+r.beat >= +(rows[i - 1]?.beat ?? 0) && +r.beat <= +s.states - 3)
      assert.match(r.result, /^(victory 10|defeat -10)$/)
    }
    if (s.case === 'A29') {
      const build = s.scope === 'first' ? 'sim-33' : 'sim-34'
      const prior = table('../T110/a29-armies').filter(r => r.edition === build)
      const ordered = rows.slice().sort((a, b) => +a.army - +b.army)
      const tuple = r => values(r, 'army result beat')
      assert.deepEqual(ordered.map(tuple), prior.map(tuple))
    }
  }
  assert.deepEqual(data.filter(r => r.case === 'W32').map(r => values(r, 'army beat')),
    [[relay.defeated, relay.lossBeat], [relay.winner, relay.winBeat]])
  assert.deepEqual(data.filter(r => r.case === 'A16').map(r => r.beat), [historical.defeat, historical.victory])
  assert.deepEqual(data.filter(r => r.case === 'a016').map(r => values(r, 'army beat result')),
    [['2', '229', 'defeat -10'], ['1', '281', 'victory 10']])
}

test('ordered results agree with the earlier observations by army', () => checkEvents(events))

test('six distinct histories agree with the published stream identities', () => {
  assert.deepEqual(streams.map(r => [r.case, r.scope]),
    names.flatMap(key => (key === 'A29' ? roles : ['both']).map(scope => [key, scope])))
  for (const r of [...streams, ...readers, ...recordings]) {
    for (const [key, value] of Object.entries(r)) if (key.endsWith('Sha256')) assert.match(value, /^[a-f0-9]{64}$/)
  }
  const [w, h, f] = streams
  assert.deepEqual(values(w, 'statesSha256 syncSha256 lanesSha256 payloadBytes'),
    values(own, 'stateSha256 syncSha256 laneSha256 payloadBytes'))
  assert.equal(h.checksSha256, sha(peerGrid.map(r => r.beat + ' ' + r.digest + '\r\n').join('')))
  const hashes = 'statesSha256 checksSha256 syncSha256 lanesSha256 payloadBytes'
  assert.deepEqual(values(f, hashes), values(historical, 'states_sha256 checks_sha256 dump_sha256 lanes_sha256 sync_bytes'))
  for (const r of streams) {
    assert.equal(r.frames, r.states)
    if (r.case !== 'A29') {
      assert.deepEqual(values(r, 'flags firstFlag lastFlag'), ['0', '-', '-'])
      continue
    }
    const edition = r.scope === 'first' ? 'sim-33' : 'sim-34'
    const outcomes = reference('outcomes', edition)
    assert.deepEqual(values(r, hashes), [
      ...values(reference('streams', edition), 'states_sha256 checks_sha256'),
      ...values(outcomes, 'sync_sha256 lanes_sha256 payload_bytes'),
    ])
    assert.deepEqual(values(r, 'flags firstFlag lastFlag'), values(outcomes, 'desyncs first_flag last_flag'))
  }
})

test('reject omitted attempts, swapped scope, hidden report failures and reordered events', () => {
  const changed = (rows, i, values) => rows.map((r, j) => i === j ? { ...r, ...values } : r)
  assert.throws(() => checkPairs(pairs.slice(1)))
  assert.throws(() => checkPairs(changed(pairs, 6, { stateTailClaim: 'unknown' })))
  assert.throws(() => checkPairs(changed(pairs, 11, { stateTailClaim: 'no' })))
  assert.throws(() => checkPairs(changed(pairs, 11, { firstState: '21519' })))
  assert.throws(() => checkPairs(changed(pairs, 12, { outcomesEqual: 'yes' })))
  assert.throws(() => checkReaders(changed(readers, 23, { firstFailure: '-' })))
  assert.throws(() => checkReaders(changed(readers, 23, { extra: '0' })))
  assert.throws(() => checkReaders(changed(readers, 25, { reportPass: 'yes' })))
  assert.throws(() => checkEvents(events.toSpliced(18, 2, events[19], events[18])))
})
