import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const rows = file => records(read(file + '.tsv'), file)
const sha = value => hash('sha256', value)
const sum = array => array.reduce((total, value) => total + Number(value), 0)
const list = text => text === '-' ? [] : text.split(',')
const key = row => row.left + '_' + row.right
const index = file => Object.fromEntries(rows(file).map(r => [r.run, r]))
const combinations = ['B', 'T', 'S', 'AX', 'A', 'X', 'SX', 'SA']
const shortLabels = ['B', 'T', 'S', 'AX', 'A', 'SX', 'X', 'SA']
const runs = [...combinations, 'C', 'H', 'AX224']
const inputs = index('inputs')
const streams = index('streams')
const trials = index('trials')
const pairs = rows('pairs')
const reports = rows('reports')
const delays = rows('delays')
const short = rows('../T115/recordings')
const prior = rows('../T115/reports')
const published = file => rows('../T111/' + file).find(r => r.case === 'A29')
const fields = (row, names) => names.split(' ').map(name => row[name])
const seats = ['1', '2', '3', '4', '5', '6', '7', '8']

function commands(count) {
  return sha(Buffer.concat([Buffer.from('01040000', 'hex'), Buffer.alloc(count * 7, Buffer.from('00070001000000', 'hex'))]))
}

test('Sealed trials use all eight choices, the two ship variants and the original AX installation', () => {
  const kits = rows('../T115/inputs')
  const actors = rows('../T122/actor-runs')
  const ref = rows('../T110/a29-reversal')
  const protocol = published('commands')
  const registry = published('access')
  for (const file of ['inputs', 'streams', 'trials']) assert.deepEqual(rows(file).map(r => r.run), runs)
  assert.equal(new Set(runs.map(k => inputs[k].manifestSha)).size, 10)
  assert.equal(new Set(runs.map(k => streams[k].recordingSha)).size, 11)
  assert.equal(new Set(runs.map(k => inputs[k].sealSha)).size, 11)
  assert.equal(protocol.input_sha256, commands(+protocol.end))
  assert.equal(short[0].inputs_21600_sha256, commands(21600))
  for (const [i, k] of runs.entries()) {
    const a = inputs[k], s = streams[k], t = trials[k]
    const method = i < 4 ? 117 : i < 8 ? 119 : k === 'AX224' ? 120 : 122
    assert.equal(+a.method, method)
    assert.equal(a.methodSha, sha(read('../T' + method + '/method.md').replaceAll('\r\n', '\n')))
    assert.equal(a.files, '6500')
    assert.equal(a.headerSha, protocol.header_sha256)
    assert.equal(a.commandsSha, commands(+t.advances))
    assert.equal(+s.recordingBytes, +protocol.header_bytes + 4 + 7 * t.advances + 23 * t.reports)
    for (const [stream, width, step] of [['state',19,1], ['check',35,50]]) {
      let bytes = 0
      for (let beat = 0; beat <= t.last; beat += step) bytes += String(beat).length + width
      assert.equal(+s[stream + 'Bytes'], bytes)
    }
    assert.equal(s.registrySha, registry.registry_sha256)
    assert.equal(s.registrations, '5334')
    assert.deepEqual(fields(s, 'urs0201 xea0306'), ['1', '1'])
    assert.equal(+s.ura0104, k === 'H' ? 6 : ['C', 'S'].includes(a.ship) ? 12 : 7)
    for (const [name, value] of Object.entries({...a, ...s})) {
      if (name.endsWith('Sha') && !(name === 'driverSha' && method < 120)) assert.match(value, /^[0-9a-f]{64}$/)
    }
    if (method !== 122) {
      const kit = kits[shortLabels.indexOf(k === 'AX224' ? 'AX' : k)]
      assert.equal(a.manifestSha, kit.manifest_sha256)
      assert.equal(a.totalBytes, kit.bytes)
      assert.equal(a.ship, kit.urs0201 === '1' ? 'S' : 'B')
      assert.equal(a.shipSha, ref.find(r => r.arm === (a.ship === 'S' ? 'forward' : 'reverse')).mesh_sha256)
    }
    assert.equal(+a.shipBytes, {B:322812, C:322824, H:322820, S:322832}[a.ship])
    if (['B', 'C', 'H', 'S'].includes(k)) {
      const controls = actors.filter(r => r.code === k)
      assert.equal(controls.length, 6)
      assert.equal(a.ship, k)
      assert.ok(controls.every(r => r.manifest === a.manifestSha && r.totalBytes === a.totalBytes))
      assert.equal(+a.totalBytes - inputs.B.totalBytes, +a.shipBytes - inputs.B.shipBytes)
    }
    const donor = k === 'AX224' ? streams.AX : ['C', 'S'].includes(a.ship) ? inputs.S : inputs.B
    assert.equal(a.prefixStateSha, donor.prefixStateSha ?? donor.stateSha)
    assert.equal(a.prefixCheckSha, donor.prefixCheckSha ?? donor.checkSha)
  }
})

test('Reader coverage, later states and event order retain the stop and the three empty winner lists', () => {
  const all = Object.values(trials)
  const totals = 'states checks reports advances frames'.split(' ').map(field => sum(all.map(t => t[field])))
  assert.deepEqual(totals, [634625, 12698, 12697, 634697, 634649])
  assert.deepEqual(all.filter(t => t.strict === '0' || t.outcome === '0').map(t => t.run), ['AX'])
  assert.deepEqual(all.filter(t => t.run !== 'AX224' && t.summaryWinners !== t.winners).map(t => t.run), ['B','T','S'])
  for (const t of all) {
    const s = streams[t.run], stop = t.run === 'AX', beats = list(t.beats), wins = list(t.winners)
    assert.equal(+t.states, +t.last + 1)
    assert.equal(+t.checks, Math.ceil(t.states / 50))
    assert.equal(+t.suffix, +t.advances - t.last)
    assert.equal(+t.laterStates, stop ? +t.suffix + 2 : 2)
    assert.equal(+t.frames, +t.states + +t.laterStates)
    assert.equal(s.checkSha, s.readerCheckSha)
    assert.deepEqual(fields(t, 'unequalStates unequalChecks laterChecks'), ['0','0','0'])
    assert.equal(list(s.later).length, +t.laterStates)
    assert.match(s.lastCheck, /^[0-9a-f]{32}$/)
    for (const value of [s.lastState, ...list(s.later)]) assert.match(value, /^[0-9a-f]{16}$/)
    assert.deepEqual(fields(t, 'strict outcome combined coverage'), Array(4).fill(stop ? '0' : '1'))
    assert.equal(t.end, stop ? '-' : t.last)
    assert.equal(beats.length, 8)
    assert.deepEqual(seats.filter((army, i) => beats[i] === '-'), list(t.absent))
    const order = seats.filter((army, i) => beats[i] !== '-').sort((a, b) => beats[a-1] - beats[b-1])
    assert.deepEqual(list(t.order), order)
    if (stop) {
      assert.deepEqual(fields(t, 'last absent team winners built order'), ['112000','3,4','-','-','-','2,1,8,6,7,5'])
      continue
    }
    assert.equal(list(t.built).length, 8)
    assert.ok(list(t.built).every(n => Number.isInteger(+n) && +n > 0))
    assert.equal(t.absent, '-')
    assert.deepEqual(wins, seats.filter((army, i) => +beats[i] === t.last - 30))
    assert.deepEqual([...new Set(wins.map(n => n % 2 ? '2' : '3'))], [t.team])
    if (['B','T','S'].includes(t.run)) assert.equal(t.summaryWinners, '-')
  }
  assert.deepEqual(fields(trials.AX224, 'last team winners summaryWinners'), ['112567','2','3','-'])
  assert.deepEqual(list(trials.AX224.beats).slice(2,4), ['112537','112485'])
  assert.deepEqual(fields(streams.AX, 'stateBytes checkBytes'), ['2688915','89658'])
  assert.deepEqual(fields(trials.AX, 'advances reports missing'), ['112002','2240','112000'])
  assert.deepEqual(fields(trials.A, 'last team winners'), ['46771','2','3,5'])
  assert.deepEqual(fields(trials.X, 'last team winners'), ['77487','3','4'])
  assert.deepEqual(fields(trials.C, 'last team winners'), ['45211','2','1,3,5,7'])
  assert.deepEqual(fields(trials.H, 'last team winners'), ['47027','3','4'])
})

test('The historical controls reproduce states, checks, shutdown, Sync and all eight outcomes', () => {
  const old = published('streams'), outcomes = rows('../T115/outcomes')
  for (const h of rows('../T115/history')) {
    const earlier = h.run === '32'
    for (const k of earlier ? ['B'] : ['T','S','SX','SA']) {
      const s = streams[k], t = trials[k]
      assert.deepEqual(fields(s, 'stateSha checkSha readerStateSha readerCheckSha'), fields(old, earlier
        ? 'prior_states_sha256 prior_checks_sha256 prior_reader_states_sha256 prior_reader_checks_sha256'
        : 'live_states_sha256 live_checks_sha256 reader_states_sha256 reader_checks_sha256'))
      assert.deepEqual(fields(s, 'syncSha lanesSha lastState lastCheck'), fields(h, 'sync_sha256 lanes_sha256 last_state last_check'))
      assert.deepEqual(list(s.later), [h.tail1, h.tail2])
      assert.deepEqual(fields(t, 'last team'), [h.last, h.team])
      assert.deepEqual(list(t.winners), outcomes.filter(o => o['won_' + h.run] === '1').map(o => o.army))
      for (const col of ['beat', 'built']) assert.deepEqual(list(col === 'beat' ? t.beats : t.built), outcomes.map(o => o[col + '_' + h.run]))
    }
  }
})

test('Warnings retain selector failures, both roles and the residual faults on matching paths', () => {
  const warnings = rows('warnings')
  const history = rows('../T111/fresh-warnings').filter(r => r.case === 'A29')
  const errors = rows('../T110/a29-errors')
  const known = new Set([...errors, ...rows('../T110/a29-reversal-errors')].map(r => r.selector))
  const order = rows('selector-order')
  assert.deepEqual(order.map(r => r.run), runs)
  assert.deepEqual(warnings.map(w => w.run), runs.flatMap(k => [k,k]))
  for (const role of ['server','reader']) {
    const log = warnings.filter(w => w.role === role)
    assert.deepEqual(log.map(w => w.run), runs)
    assert.equal(sum(log.map(w => w.total)), role === 'server' ? 4671 : 4689)
    assert.equal(sum(log.map(w => w.selector)), 80)
    for (const w of log) {
      assert.equal(+w.total, sum(fields(w, 'preferences discarded selector aiFault location otherFault otherWarning')))
      assert.equal(+w.otherWarning, sum(fields(w, 'appData installed blueprints remaining')))
      assert.equal(+w.slot32, ['B','H'].includes(inputs[w.run].ship) ? 2 : 0)
      assert.equal(+w.slot38, ['B','C'].includes(inputs[w.run].ship) ? 2 : 0)
      const names = list(order.find(r => r.run === w.run).selectors)
      assert.equal(names.length, +w.selector)
      assert.ok(names.every(name => known.has(name)))
      assert.equal(w.selectorSha, sha(names.join('\n')))
      assert.equal(names.filter(name => name === 'CannonBarrel_L').length, +w.slot32)
      assert.equal(names.filter(name => name === 'AA_Barrel_L02').length, +w.slot38)
    }
    const field = k => log.find(w => w.run === k)
    const earlier = history.find(w => w.role === role)
    assert.equal(field('B').total, earlier.previous)
    assert.equal(+field('T').total, earlier.total - earlier.appData - (role === 'server' ? +earlier.emptyPreferences : 0))
    for (const [k,edition] of [['B','sim-33'],['T','sim-34']]) {
      const names = errors.filter(r => r.edition === edition).map(r => r.selector)
      assert.equal(field(k).selectorSha, sha(names.join('\n')))
    }
    assert.deepEqual(['T','S','SX','SA'].map(k => field(k).orderSha), Array(4).fill(field('T').orderSha))
    assert.equal(field('AX').selectorSha, field('AX224').selectorSha)
    assert.notEqual(field('AX').orderSha, field('AX224').orderSha)
  }
})

test('Delivery positions preserve the missing checks, late advances and both historical series', () => {
  assert.equal(delays.length, +trials.AX224.checks)
  assert.ok(delays.every((d,i) => d.beat === String(50*i)))
  for (const k of [...runs, 'sim32', 'sim34']) {
    const history = k.startsWith('sim')
    const t = history ? short.find(r => r.run === k.slice(3)) : trials[k]
    const present = delays.filter(d => d[k] !== '-')
    const absent = delays.filter(d => d[k] === '-' && +d.beat <= t.last)
    assert.deepEqual(absent.map(d => d.beat), k === 'AX' ? ['112000'] : [])
    if (!history) assert.deepEqual(list(t.missing), absent.map(d => d.beat))
    assert.equal(present.length, +t.reports)
    assert.equal(+t.reports + absent.length, +t.checks)
    const lags = present.map(d => Number(d[k]))
    assert.equal(lags[0], 0)
    assert.ok(lags.every((n, i) => Number.isInteger(n) && n >= 0 && n <= 127 && n + 50*i < t.advances))
    const last = present.at(-1)
    const summary = [Math.min(...lags), Math.max(...lags), lags.filter(n => !n).length, +last.beat, +last.beat + +last[k]]
    assert.deepEqual(summary, fields(t, history ? 'min_delay max_delay on_beat last_measured last_prior' : 'min max onBeat lastReport lastPrior').map(Number))
    if (history) assert.ok(prior.every((d,i) => +d[k] === +d.beat + +delays[i][k]))
    else assert.equal(+t.prior21600, 21600 + +delays[432][k])
  }
  assert.equal(delays[2240].AX, '-')
  assert.equal(delays[2240].AX224, '11')
  assert.equal(delays.filter(d => d.sim34 !== '-' && d.sim32 !== d.sim34).length, +published('commands').moved)
})

const splitPoints = rows('splits')
const ship = ['B','C','H','S']
const model = {S:'urs0201', A:'ura0104', X:'xea0306'}
const choices = k => k === 'T' ? 'SAX' : k === 'B' ? '' : k
const base = k => ({sim32:'B', sim34:'T', AX224:'AX'})[k] ?? k.replace(/^short/, '')
const run = k => k.startsWith('short') ? short[shortLabels.indexOf(base(k))] : trials[k] ?? trials[base(k)]
const combinationsOf = labels => labels.flatMap((x,i) => labels.slice(i+1).map(y => [x,y]))

test('All 28 combinations, 12 single-file edges, 6 ship pairs and the 112000 stop remain distinct', () => {
  const expected = new Set()
  const edges = {B_C:'32', H_S:'32', B_H:'38', C_S:'38'}
  for (const [x,y] of combinationsOf(shortLabels)) {
    const id = x + '_' + y
    expected.add(id)
    const delta = Object.keys(model).filter(m => choices(x).includes(m) !== choices(y).includes(m))
    if (delta.length === 1) edges[id] = model[delta[0]]
  }
  for (const [x,y] of combinationsOf(ship)) expected.add(x + '_' + y)
  for (const k of runs.slice(0,-1)) expected.add(k + '_AX224')
  for (const k of combinations) expected.add('short' + k + '_' + k)
  for (const k of ['C','H']) for (const donor of ['B','S']) expected.add('short' + donor + '_' + k)
  for (const k of ['B','T','S','AX']) for (const old of ['sim32','sim34']) expected.add(old + '_' + k)
  assert.equal(pairs.length, 63)
  assert.deepEqual(new Set(pairs.map(key)), expected)
  assert.deepEqual(reports.map(key), pairs.map(key))
  for (const p of pairs) assert.equal(p.edge, edges[key(p)] ?? '-')
  for (const name of Object.values(model)) assert.equal(pairs.filter(p => p.edge === name).length, 4)
  assert.equal(pairs.filter(p => p.edge !== '-' && p.complete === '1').length, 4)
  assert.deepEqual(splitPoints.map(p => [key(p), +p.state, +p.check]), [
    ['B_S',21518,21550], ['B_H',25500,25500], ['C_S',26972,27000],
    ['B_AX',31632,31650], ['B_X',36466,36500], ['AX_A',41325,41350]
  ])
  for (const p of splitPoints) {
    assert.notEqual(p.leftState, p.rightState)
    assert.notEqual(p.leftCheck, p.rightCheck)
    assert.equal(+p.check, Math.ceil(p.state/50)*50)
  }
})

function firstSplit(x, y) {
  const paths = {B:'B', X:'X', A:'A', AX:'AX', H:'H', C:'C', T:'S', S:'S', SA:'S', SX:'S'}
  const a = paths[base(x)], b = paths[base(y)]
  if (a === b) return
  const side = k => ['S','C'].includes(k)
  if (side(a) !== side(b)) return splitPoints[0]
  if (side(a)) return splitPoints[2]
  if (a === 'H' || b === 'H') return splitPoints[1]
  if (a.includes('A') !== b.includes('A')) return splitPoints[3]
  return a.includes('A') ? splitPoints[5] : splitPoints[4]
}

test('The observed splits explain all unequal intervals and all live and outcome tails', () => {
  for (const p of pairs) {
    const a = run(p.left), b = run(p.right), end = Math.min(a.last, b.last)
    const split = firstSplit(p.left, p.right)
    assert.equal(+p.end, end)
    for (const stream of ['State','Check']) {
      const step = stream === 'State' ? 1 : 50, last = Math.floor(end/step)*step
      const first = Number(split?.[stream.toLowerCase()])
      const different = first <= last
      const total = stream.toLowerCase() + 's'
      assert.equal(p['first' + stream], different ? String(first) : '-', key(p))
      assert.equal(p['last' + stream], different ? String(last) : '-')
      assert.equal(+p[total], different ? 1 + (last-first)/step : 0)
      assert.equal(+p['left' + stream + 's'], a[total] - (last/step + 1))
      assert.equal(+p['right' + stream + 's'], b[total] - (last/step + 1))
    }
    assert.deepEqual([p.recovered,p.recoveredChecks], ['0','0'])
    const paired = seats.filter(n => [a,b].every(t => t.beats && t.beats.split(',')[n-1] !== '-'))
    const won = (t,n) => list(t.winners).includes(n)
    const delta = field => paired.filter(n => a[field].split(',')[n-1] !== b[field].split(',')[n-1]).length
    assert.equal(+p.paired, paired.length)
    assert.equal(+p.changedResults, paired.filter(n => won(a,n) !== won(b,n)).length)
    assert.equal(+p.changedTimes, delta('beats'))
    if (paired.length !== 8) {
      assert.deepEqual(fields(p, 'complete changedBuilds equalTeam equalWinners equalTerminal'), Array(5).fill('-'))
      continue
    }
    const same = a.last === b.last && !+p.states && !+p.checks
    assert.equal(+p.complete, Number(same))
    assert.equal(+p.changedBuilds, delta('built'))
    assert.equal(+p.equalTeam, Number(a.team === b.team))
    assert.equal(+p.equalWinners, Number(a.winners === b.winners))
    assert.equal(+p.equalTerminal, Number(['last','winners','beats','built','order'].every(f => a[f] === b[f])))
    for (const col of ['stateSha','checkSha','readerStateSha','readerCheckSha','later']) {
      const stream = k => streams[k] ?? streams[base(k)]
      assert.equal(stream(p.left)[col] === stream(p.right)[col], same)
    }
  }
})

test('Report movements, values, absent keys and unmatched advances are counted independently', () => {
  function lag(k, i) {
    if (k.startsWith('short')) {
      const at = prior[i]?.[base(k)]
      return at ? at - i*50 : null
    }
    return delays[i][k] === '-' ? null : +delays[i][k]
  }
  for (const [n,r] of reports.entries()) {
    const p = pairs[n], a = run(r.left), b = run(r.right)
    assert.equal(+r.leftSuffix, a.advances - p.end)
    assert.equal(+r.rightSuffix, b.advances - p.end)
    const changed = [], moved = [], left = [], right = [], neither = []
    let common = 0
    for (let i = 0; i*50 <= p.end; i++) {
      const x = lag(r.left,i), y = lag(r.right,i), beat = i*50
      if (x === null || y === null) {
        if (x !== null) left.push(beat)
        else if (y !== null) right.push(beat)
        else neither.push(beat)
        continue
      }
      common++
      if (x !== y) moved.push(beat)
      if (beat >= +p.firstCheck && beat <= +p.lastCheck) changed.push(beat)
    }
    assert.equal(+r.common, common)
    assert.deepEqual(fields(r, 'leftOnly rightOnly neither'), [left,right,neither].map(x => x.join(',') || '-'))
    assert.equal(+r.laterLeft, a.reports - common - left.length)
    assert.equal(+r.laterRight, b.reports - common - right.length)
    const span = arr => [String(arr.length), String(arr[0] ?? '-'), String(arr.at(-1) ?? '-')]
    assert.deepEqual(fields(r, 'moved firstMove lastMove'), span(moved), key(r))
    assert.deepEqual(fields(r, 'changed firstChange lastChange'), span(changed), key(r))
  }
  const moves = Object.fromEntries(reports.map(r => [key(r), +r.moved]))
  assert.deepEqual([moves.sim32_B, moves.sim34_T, moves.sim34_S, moves.AX_AX224], [939,467,502,1988])
})

test('Both T110 failures survive agreement with fresh servers through their observed authority', () => {
  const reversals = rows('reversals')
  const differences = rows('../T110/a29-reversal-differences')
  const events = rows('../T110/a29-reversal-armies')
  const outcomes = rows('../T110/a29-reversal-outcomes')
  for (const old of rows('../T110/a29-reversal')) {
    const arm = old.arm, forward = arm === 'forward', k = forward ? 'S' : 'AX'
    const outcome = outcomes.find(r => r.arm === arm), t = trials[k]
    assert.equal(old.manifest_sha256, inputs[k].manifestSha)
    assert.equal(old.exit, '1')
    assert.equal(outcome.strict, 'false')
    assert.equal(+outcome.desyncs, forward ? 290 : 356)
    assert.equal(outcome.end, forward ? t.last : '-')
    const through = forward ? +t.last : +short.find(r => r.run === '32').advances
    const seen = events.filter(e => e.arm === arm && e.beat !== '-')
    assert.deepEqual(seen.map(e => e.army), seats.filter(n => +list(t.beats)[n-1] <= through))
    for (const e of seen) {
      assert.equal(e.beat, list(t.beats)[e.army-1])
      assert.equal(e.result === 'victory 10', list(t.winners).includes(e.army))
    }
    for (const stream of ['state','check']) {
      const d = differences.find(r => r.arm === arm && r.reference === 'sim-33' && r.stream === (stream === 'state' ? 'bounded' : 'checks'))
      const points = reversals.filter(r => r.arm === arm && r.stream === stream)
      const distances = stream === 'state' ? [-1,0,50] : [-50,0,50]
      assert.deepEqual(points.map(r => r.beat - d.first), distances)
      assert.deepEqual([points[1].B,points[1].server], [d.reference_value,d.arm_value])
      assert.ok(points.every((r,i) => r.reader === r.server && (r.B === r.server) === (i === 0)))
    }
    if (forward) {
      assert.equal(old.states_sha256, streams.S.readerStateSha)
      assert.equal(old.checks_sha256, streams.S.readerCheckSha)
      assert.equal(outcome.sync_sha256, streams.S.syncSha)
      assert.notEqual(outcome.lanes_sha256, streams.S.lanesSha)
    }
  }
  const later = rows('later')
  assert.deepEqual(later.map(r => +r.beat), [49441,49442,112001,112002,112003,112004])
  assert.deepEqual(later.map(r => r.reader === r.live), [false,false,true,true,false,false])
  assert.deepEqual(later.filter(r => r.run === 'AX').map(r => r.reader), list(streams.AX.later))
})
