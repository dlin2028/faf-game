import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { inputs } from './family.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const json = path => JSON.parse(read(path))
const sha = bytes => hash('sha256', bytes)
const receipt = json('evidence.json')
const { live, recording, observed, access, split, rules, held, scores } = receipt
const previous = json('../T108/evidence.json')
const plan = json('../T108/plan.json')
const tables = ['checks', 'pairs', 'queue', 'readers', 'stages']
const { checks, pairs, queue, readers, stages } = Object.fromEntries(
  tables.map(name => [name, records(read(name + '.tsv'), name)]))
const arms = ['E', 'B', 'M', 'H', 'I']
const treatments = arms.slice(2)
const sum = numbers => numbers.reduce((n, x) => n + x, 0)
const total = (rows, key) => sum(rows.map(row => Number(row[key])))
const values = (row, names) => names.split(' ').map(k => Number(row[k]))
const digest = /^[0-9a-f]{64}$/

test('the five tables and receipt identify the screened measurements', () => {
  const files = ['evidence.json', ...tables.map(n => n + '.tsv')].sort()
  const material = files.map(read).join('')
  assert.equal(sha(material), 'cb4fae97855e78d3bb69be69b7c92ad89b33557124cce6ad7b2e3d742acce6ea')
  assert(!/[\\/]|(?:^|[\s"])[0-9a-f]{8}(?=$|[\s",])/i.test(material), 'path or packet key')
  for (const rows of [checks, pairs, queue, readers, stages]) {
    for (const row of rows) for (const [name, value] of Object.entries(row)) {
      if (name.endsWith('sha256') && value !== '-') assert.match(value, digest)
    }
  }
  assert.equal(receipt.signatures, 9 + readers.length * 11)
  assert.deepEqual(receipt.refusals, { runner: 82, independent: [57, 44] })
  assert.match(receipt.independentManifestSHA256, digest)
  assert.match(receipt.planSHA256, digest)
})

test('the frozen site and family supply exactly the declared bytes', () => {
  assert.equal(receipt.methodSHA256, sha(read('method.md')))
  assert.equal(receipt.generatorSHA256, sha(read('family.mjs')))
  assert.equal(receipt.filesSHA256, sha(read('files.tsv')))
  assert.equal(receipt.installationSHA256, plan.manifest)
  assert.deepEqual([receipt.installedFiles, receipt.packages], [6481, 9])
  const data = inputs()
  const scripts = json('../T108/scripts.json')
  for (const key of ['clean', 'observed']) assert.equal(sha(data[key]), scripts[key].sha256)
  for (const key of ['match', 'terrain', 'save', 'scenario']) {
    assert.equal(sha(data[key]), plan.base[key === 'scenario' ? 'scenarioFile' : key])
  }
  const rows = records(read('files.tsv'))
  assert.equal(rows.length, 12)
  for (const [i, arm] of arms.slice(1).entries()) {
    const files = rows.slice(3 * i, 3 * i + 3)
    let changes = 0
    for (const [j, row] of files.entries()) {
      assert.deepEqual([row.arm, +row.type, +row.bytes], [arm, j + 1, 12596])
      const file = data.models[arm][j]
      assert.equal(sha(file), row.sha256)
      const altered = file.filter((x, k) => x !== data.models.B[j][k]).length
      assert.equal(altered, +row.changed)
      changes += altered
    }
    assert.equal(changes, { B: 0, M: 3, H: 108, I: 108 }[arm])
  }
})

test('report positions and signed distances follow from the three-source cycle', () => {
  assert.deepEqual([live.exit, live.ended, live.stoppedAt, live.warnings], [0, false, 360, 7])
  assert.equal(live.states, plan.serverStates)
  assert.equal(live.checks, plan.base.liveChecks.length)
  assert.equal(live.stateSHA256, previous.second.stateSHA256)
  assert.equal(live.checkSHA256, previous.second.checkSHA256)
  assert.notEqual(recording.sha256, previous.second.recording)
  assert.equal(recording.playerOrders, 0)
  assert.equal(recording.sourceSelections, 3 * recording.advances)
  assert.equal(recording.reports, live.checks)
  assert.equal(recording.commands, 4 * recording.advances + recording.reports)
  const cycleBytes = 3 * 4 + 7
  assert.equal(recording.bytes, recording.headerBytes + cycleBytes * recording.advances + 23 * recording.reports)
  assert.deepEqual(checks.map(r => +r.beat), plan.base.liveChecks)
  for (const [j, r] of checks.entries()) {
    const distance = +r.prior - +r.beat
    assert(+r.prior < recording.advances)
    if (j) assert(+r.prior >= +checks[j - 1].prior)
    assert.equal(+r.distance, distance)
    assert.equal(+r.inside, +(distance >= 1 && distance <= 128))
    assert.equal(+r.index, 4 * r.prior + 3 + j)
    assert.equal(+r.offset, recording.headerBytes + cycleBytes * r.prior + 12 + 23 * j)
    assert.deepEqual(values(r, 'stored_equal readers_equal ignored mismatches unconfirmed unequal_unreported'),
      [1, readers.length, 0, 0, readers.length, 0])
  }
  assert.deepEqual(checks.filter(r => +r.distance === 0).map(r => +r.beat), [0, 100, 150])
  assert.equal(total(checks, 'inside'), 5)
  assert.equal(total(checks, 'unconfirmed'), 80)
  assert.equal(checks.filter((r, i) => +r.prior !== previous.second.priorAdvances[i]).length, 6)
})

function forecastHash(row) {
  const arm = row.stage
  const forecast = {
    plan: receipt.planSHA256,
    arm,
    entries: row.entries_sha256,
    basis: row.basis_sha256,
    reviewer: 'prop108_blind/T134',
    changed: queue.filter(r => +r[arm]).map(r => r.child),
    checks: checks.map(r => ({ beat: +r.beat, unequal: Boolean(+r['predict_' + arm]) }))
  }
  return sha(JSON.stringify(forecast, null, 2) + '\n')
}

function releases(rows) {
  const ordered = ['live', 'E', 'B', 'predict-M', 'M', 'predict-H', 'H', 'predict-I', 'I', 'finish']
  const gates = { 'predict-M': 'review-B', M: 'forecast-M', H: 'forecast-H',
    'predict-I': 'review-H', I: 'forecast-I', finish: 'review-I' }
  const seen = new Map()
  assert.deepEqual(rows.map(r => r.stage), ordered)
  let launched = 0
  for (const r of rows) {
    const name = r.stage
    const closed = name.startsWith('predict-')
    launched += ['E', 'B'].includes(name) ? 2 : closed || treatments.includes(name) ? 1 : 0
    const admitted = launched - Number(closed)
    const count = admitted > 1 ? admitted * (admitted - 1) / 2 : 0
    assert.deepEqual(values(r, 'readers pairs unopened'), [admitted, count, readers.length - launched])
    assert.equal(r.release, gates[name] ?? '-')
    assert.match(r.receipt_sha256, digest)
    if (r.release === '-') assert.deepEqual([r.external_sha256, r.basis_sha256], ['-', '-'])
    else {
      assert.match(r.external_sha256, digest)
      const basis = r.release.startsWith('review-') ? r.release.at(-1) : 'B'
      assert.equal(r.basis_sha256, seen.get(basis).receipt_sha256, 'wrong release basis')
    }
    if (closed) assert.match(r.entries_sha256, digest)
    else if (treatments.includes(name)) {
      assert.equal(r.entries_sha256, seen.get('predict-' + name).entries_sha256, 'wrong projection')
      assert.equal(r.external_sha256, forecastHash(r), 'wrong forecast')
    } else assert.equal(r.entries_sha256, '-')
    seen.set(name, r)
  }
  assert.equal(new Set(rows.map(r => r.receipt_sha256)).size, rows.length)
  const signatures = rows.filter(r => r.release !== '-').map(r => r.external_sha256)
  assert.equal(new Set(signatures).size, 6)
}

test('each clean projection precedes its forecast and all independent reviews refer to earlier stages', () => {
  releases(stages)
  const forecasts = stages.filter(r => r.release.startsWith('forecast-'))
  assert.equal(new Set(forecasts.map(r => r.entries_sha256)).size, 1)
  assert.equal(new Set(forecasts.map(r => r.external_sha256)).size, 3)
  const swapped = stages
    .with(4, { ...stages[4], external_sha256: stages[6].external_sha256 })
    .with(6, { ...stages[6], external_sha256: stages[4].external_sha256 })
  assert.throws(() => releases(swapped), /wrong forecast/)
  const crossed = stages.with(6, { ...stages[6], basis_sha256: stages[4].receipt_sha256 })
  assert.throws(() => releases(crossed), /wrong release basis/)
  const other = stages.with(8, { ...stages[8], entries_sha256: stages[8].receipt_sha256 })
  assert.throws(() => releases(other), /wrong projection/)
})

function expectedFloat32Credits(total, count) {
  const result = [0]
  const step = Math.fround(total / count)
  let cumulative = 0
  for (let i = 0; i < count; i++) {
    cumulative = Math.fround(cumulative + step)
    result.push(Number(cumulative.toPrecision(9)))
  }
  return result
}

function economy(rows) {
  const remaining = plan.base.inventory.slice(1)
  const n = sum(remaining)
  assert.equal(rows.length, n)
  const mass = expectedFloat32Credits(20, n)
  const energy = expectedFloat32Credits(160, n)
  assert.deepEqual(observed.splitOffer, [mass[n], energy[n]])
  for (const [i, r] of rows.entries()) {
    const type = +r.loss_type
    assert.equal(r.child, 'Q' + String(i + 1).padStart(2, '0'))
    assert.equal(+r.creation_type, type, 'birth and loss types')
    assert(remaining[type - 1] > 0)
    remaining[type - 1]--
    assert.deepEqual(values(r, 's1 s2 s3'), remaining, 'inventory after loss')
    assert.equal(+r.erase, previous.cleanE.erasures[i])
    assert.equal(+r.credit, +r.erase + 1, 'credit tick')
    assert.deepEqual(values(r, 'mass_offer energy_offer'), [mass[n - i - 1], energy[n - i - 1]])
    assert.deepEqual(values(r, 'mass_total energy_total'), [mass[i + 1], energy[i + 1]])
  }
  assert.deepEqual(remaining, [0, 0, 0])
  assert.deepEqual(observed.finalCredit, values(rows.at(-1), 'mass_total energy_total'))
}

test('each observed inventory loss has the same creation type and two credits on the following tick', () => {
  assert.equal(observed.samples, plan.base.stop - plan.base.warp + 1)
  assert.deepEqual(observed.moving, [134, 229])
  assert.deepEqual(observed.work, [230, 271])
  assert.deepEqual(observed.finalStores, plan.base.finalStores)
  assert.deepEqual(observed.finalCredit, plan.base.finalCredit)
  economy(queue)
  const swapped = queue.with(0, { ...queue[0], creation_type: queue[1].creation_type })
    .with(1, { ...queue[1], creation_type: queue[0].creation_type })
  assert.throws(() => economy(swapped), /birth and loss types/)
  assert.throws(() => economy(queue.with(6, { ...queue[6], credit: '252' })), /credit tick/)
})

function predict(rows, changed, beat) {
  const child = rows.find(r => +r.erase === beat)
  if (!child) return { member: 0, any: 0 }
  return { member: Number(changed.has(child.child)), any: Number(changed.size > 0) }
}

test('the changed sets score all 24 checks against both alternatives and all five split predictions', () => {
  assert.deepEqual(queue.filter(r => checks.some(c => c.beat === r.erase)).map(r => r.child), ['Q07'])
  assert.deepEqual(rules, { none: [0, 0, 0], allEdits: [1, 1, 1], labelOnly: [1, 0, 0],
    bothPositionEdits: [0, 1, 1], extent: [0, 1, 0] })
  const outcomes = []
  const results = []
  for (const arm of treatments) {
    const changed = new Set(queue.filter(r => +r[arm]).map(r => r.child))
    const byType = [1, 2, 3].map(t => total(queue.filter(r => +r.loss_type === t), arm))
    assert.deepEqual(byType, [0, 0, 0])
    assert.deepEqual(split[arm], { children: byType, state: 0, view: 0, partial: 0, discordant: 0 })
    const pair = pairs.find(p => p.left === 'B-clean' && p.right === arm + '-clean')
    assert.deepEqual(values(pair, 'diff_state diff_view diff_entry'), [0, 0, 0])
    outcomes.push(split[arm].state)
    for (const row of checks) {
      const { member, any } = predict(queue, changed, +row.beat)
      assert.equal(+row['predict_' + arm], member)
      const actual = +row['actual_' + arm]
      assert.equal(actual, 0)
      results.push({ member, any, actual })
    }
    assert.equal(total(checks, 'actual_' + arm), +pair.diff_check)
  }
  const names = Object.keys(rules)
  const surviving = names.filter(name => rules[name].every((v, i) => v === outcomes[i]))
  assert.deepEqual(held, Object.fromEntries(names.map(name => [name, rules[name][2]])))
  assert.deepEqual(surviving, ['none'])
  assert.deepEqual(scores, {
    split: surviving, positive: results.filter(r => r.member).length, checkCount: results.length,
    misses: results.filter(r => r.member !== r.actual).length,
    anyMisses: results.filter(r => r.any !== r.actual).length,
    equalMisses: results.filter(r => r.actual).length,
    membershipVsAny: results.filter(r => r.member !== r.any).length
  })
  assert.deepEqual([scores.checkCount, scores.positive, scores.membershipVsAny], [24, 0, 0])
})

test('an equal check would disprove a positive forecast in a synthetic changed set', () => {
  const missed = new Set(['Q07'])
  const outside = new Set(['Q06'])
  assert.deepEqual(predict(queue, missed, 250), { member: 1, any: 1 })
  assert.deepEqual(predict(queue, outside, 250), { member: 0, any: 1 })
  const disagreement = checks.filter(r => predict(queue, missed, +r.beat).member !== +r.actual_M)
  assert.deepEqual(disagreement.map(r => +r.beat), [250])
})

test('all ten readers kept the registry, timing, mount winners and data operation counts', () => {
  const common = receipt.readers
  const registration = records(read('../T02/registry.tsv'))
  assert.equal(registration.length, common.registrations)
  assert.equal(sha(registration.map(r => r.ordinal + ' ' + r.identifier + '\r\n').join('')), common.registrySHA256)
  assert.equal(common.stateSHA256, previous.cleanE.stateSHA256)
  assert.equal(common.checkSHA256, live.checkSHA256)
  assert.equal(common.statesThroughStop, live.states)
  assert.equal(common.entriesAt113, 33)
  assert.equal(common.checkTail, 0)
  assert.deepEqual(readers.map(r => r.reader),
    arms.flatMap(arm => plan.readersPerArm.map(mode => arm + '-' + mode)))
  for (const sub of [access.data, access.scripts, access.readerLocal, access.listing]) {
    assert.equal(sub.rows, sub.distinct + sub.repeats)
    assert.match(sub.sha256, digest)
  }
  assert.equal(access.read + access.open + access.map, access.data.rows + access.scripts.rows + access.readerLocal.rows)
  assert.equal(access.list + access.listed, access.listing.rows)
  for (const r of readers) {
    assert.equal(r.children, r.reader.startsWith('E-') ? 'installed' : 'extra')
    assert.deepEqual(values(r, 'group_reads s1_reads s2_reads s3_reads'), [1, 1, 1, 1])
    assert.equal(+r.samples, r.reader.endsWith('-observed') ? observed.samples : 0)
    assert.deepEqual(values(r, 'states checks warnings exit'), [recording.advances + 3, live.checks, 7, 0])
    assert.equal(+r.packets, +r.states + +r.extra_packets)
    assert.equal(+r.entries, common.entriesToLastState + +r.extra_entries)
    assert.equal(+r.extra_entries, 2 * r.extra_packets)
    assert.equal(+r.stats, access.statDistinct + +r.repeats)
    assert.equal(+r.repeats, 6 + +r.stat_A + +r.stat_B)
    if (+r.packets === previous.cleanE.packets) {
      assert.equal(r.view_sha256, previous.cleanE.viewSHA256)
      assert.equal(r.entry_sha256, previous.cleanE.entrySHA256)
    }
  }
  assert.equal(total(readers, 'samples'), 5 * 351)
})

function compare(a, b) {
  const packets = Math.min(a.packets, b.packets)
  const entries = Math.min(a.entries, b.entries)
  const changed = (a.children === b.children ? 0 : 6) + Number(a.stat_A !== b.stat_A) + Number(a.stat_B !== b.stat_B)
  assert.equal(a.stat_sha256 === b.stat_sha256, changed === 0)
  assert.equal(a.view_sha256 === b.view_sha256, a.packets === b.packets)
  assert.equal(a.entry_sha256 === b.entry_sha256, a.entries === b.entries)
  const row = [a.reader, b.reader, packets, entries, packets - a.states, 0, 0, 0, 0,
    a.packets === b.packets ? '-' : packets, a.packets - packets, a.entries - entries,
    b.packets - packets, b.entries - entries, changed]
  return row.map(String)
}

test('the 45 pairs account for every shared row, unpaired tail and metadata difference', () => {
  const expected = readers.flatMap((b, i) => readers.slice(0, i).map(a => compare(a, b)))
  assert.equal(expected.length, 45)
  assert.deepEqual(pairs.map(r => Object.values(r)), expected)
  assert.equal(total(pairs, 'packets'), 16935)
  assert.equal(total(pairs, 'entries'), 66945)
  assert.equal(total(pairs, 'extra_shared'), 105)
  assert.equal(total(pairs, 'left_packets') + total(pairs, 'right_packets'), 105)
  assert.equal(total(pairs, 'left_entries') + total(pairs, 'right_entries'), 210)
  assert.equal(pairs.filter(r => r.first_unpaired === '-').length, 11)
  assert.equal(pairs.filter(r => +r.stat_keys > 0).length, 33)
  const moved = pairs.filter(r => r.left.startsWith('E-') !== r.right.startsWith('E-'))
  assert.equal(moved.length, 16)
  assert.equal(moved.filter(r => +r.stat_keys === 7).length, 12)
  assert.equal(moved.filter(r => +r.stat_keys === 6).length, 4)
})
