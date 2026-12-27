import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const tables = ['desktops', 'writers', 'commands', 'reports', 'readers', 'providers', 'differences', 'helpers']
const data = tables.map(name => read(name + '.tsv'))
const [desktops, writers, commands, reports, readers, providers, differences, helpers] = data.map(text => {
  const [keys, ...rows] = text.trimEnd().split('\n').map(line => line.split('\t'))
  return rows.map(fields => {
    assert.equal(fields.length, keys.length)
    for (const [i, key] of keys.entries()) if (key.endsWith('Sha256') && fields[i] !== '-') assert.match(fields[i], /^[0-9a-f]{64}$/)
    return Object.fromEntries(keys.map((key, i) => [key, /^-?\d{1,9}$/.test(fields[i]) ? Number(fields[i]) : fields[i]]))
  })
})
const writer = id => writers.find(w => w.id === id)
const desktop = id => desktops.find(d => d.id === id)
const echoes = row => row.echoLines === '-' ? [] : row.echoLines.split('.').map(Number)
const results = row => [row.defeated, row.lossBeat, row.lossPoints, row.winner, row.winBeat, row.winPoints, row.built1, row.built2]
const grid = sha(reports.map(r => r.beat + '\t' + r.checkSha256 + '\n').join(''))
const end = readers[0].firstEnd

test('L40 keeps the screened receipts and both independent writers', () => {
  assert.equal(sha(data.join('')), 'cb92e890ce018aa082555cdb65dda506fd99338f5f568461c9f94673bdf08b9e')
  assert.deepEqual(writers.map(w => w.id), ['W32', 'W34'])
  const t01 = JSON.parse(read('../T01/settings.json'))
  const rules = { GameSpeed: 'fast', PrebuiltUnits: 'On', CheatMult: '3.0', BuildMult: '3.0' }
  const settings = t01.options.map(o => [o.key, rules[o.key] ?? o.default])
  assert.equal(settings.length, 33)
  for (const w of writers) {
    assert.equal(w.settingsSha256, sha(JSON.stringify(settings)))
    assert.deepEqual([w.seed, w.sources, w.faction1, w.team1, w.source1, w.faction2, w.team2, w.source2, w.cheats],
      [10393, 1, 1, 2, 0, 3, 3, 0, 0])
    assert.deepEqual(results(w), [1, 2301, -10, 2, 2353, 10, 10, 154])
    assert(w.lossLine < w.winLine && w.winLine < w.statsLine && w.statsLine < w.endLine)
    assert(w.endLine < desktop(w.id).scoreLine && w.winBeat < desktop(w.id).cap)
    for (const k of ['headerSha256', 'commandsSha256', 'fileSha256']) assert.equal(w[k], writers[0][k])
  }
})

test('L40 covers beat zero through the last scheduled beat and reconstructs physical EOF', () => {
  assert.equal(reports.length, Math.floor(end / 50) + 1)
  for (const [i, r] of reports.entries()) assert.deepEqual([r.source, r.beat, r.prior], [0, 50 * i, 50 * i])
  assert.deepEqual(commands.map(c => c.op), [1, 5, 11, 22, 22, 22, 22, 22, 22])
  const rows = [...commands, ...reports].sort((a, b) => a.offset - b.offset)
  for (const w of writers) {
    assert.deepEqual([w.gridSha256, w.checks], [grid, reports.length])
    let offset = w.header
    let prior = 0
    for (const row of rows) {
      assert(row.prior >= prior && row.source === 0)
      assert.equal(row.offset, offset + 7 * (row.prior - prior))
      offset = row.offset + (row.bytes ?? 23)
      prior = row.prior
    }
    assert.equal(w.advances - prior, 1)
    assert.equal(offset + 7, w.bytes)
    assert.equal(w.records, w.advances + rows.length)
    assert.deepEqual(commands.slice(4).map(c => c.prior), [w.lossBeat + 7, w.winBeat + 7, end + 2, end + 2, end + 3])
  }
})

test('L40 plays each file with both builds and retains two rows beyond the first end', () => {
  const entries = read('../T02/registry.tsv').trimEnd().split('\n').slice(1)
  const registry = sha(entries.map(row => row.replace(/\t[^\t]+\t/, ' ') + '\n').join(''))
  assert.deepEqual(readers.map(r => [r.input, r.build]), [['W32', 'sim-32'], ['W32', 'sim-34'], ['W34', 'sim-34'], ['W34', 'sim-32']])
  for (const r of readers) {
    assert.deepEqual([r.filesBefore, r.filesAfter], Array(2).fill(r.build === 'sim-32' ? 6481 : 6500))
    assert.deepEqual([r.focus, r.registrations, r.registrySha256], [-1, 5334, registry])
    assert.deepEqual([r.fileSha256, r.gridSha256, r.checks], [writer(r.input).fileSha256, grid, reports.length])
    assert.deepEqual([r.exit, r.ended, r.mismatches, r.crash, r.desyncs], [0, 1, 0, 0, 0])
    assert.deepEqual([r.ends, r.firstEnd, r.printedEnd, r.statsBeat, r.states, r.syncRows], [1, 2383, end, end, end + 3, end + 3])
    assert.equal(r.syncBytes, r.payloadBytes + 8 * r.syncRows)
    assert.deepEqual(results(r), results(writer(r.input)))
    assert.deepEqual([r.warnings, r.traces, echoes(r).length], [7, 1, 6])
    for (const k of ['stateSha256', 'syncSha256', 'laneSha256']) assert.equal(r[k], readers[0][k])
    assert.deepEqual([r.equal, r.unequal], [135, differences.length])
  }
  assert.equal(new Set(differences.map(d => d.army + '.' + d.field)).size, 18)
  for (const d of differences) {
    assert.notEqual(+d.live, +d.sync)
    assert.equal(Math.fround(+d.live.replace('.0', '.')), +d.sync)
  }
})

test('L40 distinguishes the data reads, their order and one metadata difference', () => {
  assert.deepEqual(providers.map(p => p.id), readers.map(r => r.id))
  for (const p of providers) {
    assert.deepEqual([p.open + p.map + p.read, p.packages, p.distinct, p.content, p.models], [9744, 7, 5116, 38, 22])
    assert.equal(p.physicalSha256, providers[0].physicalSha256)
    assert.equal(p.virtualSha256, providers[0].virtualSha256)
    assert.equal(p.stat, p.id === 'W34O' ? 9345 : 9346)
    assert.equal(p.statSha256 === providers[0].statSha256, p.id !== 'W34O')
  }
  assert.equal(new Set(providers.map(p => p.orderSha256)).size, 4)
})

test('L40 retains two forced live stops, an interrupted playback and two successful timer exits', () => {
  assert.deepEqual(desktops.map(d => d.id), ['W32', 'W34', 'P32a', 'P32b', 'P34'])
  for (const d of desktops) {
    assert.deepEqual([d.filesBefore, d.filesAfter], Array(2).fill(d.build === 'sim-32' ? 6481 : 6500))
    assert(d.elapsedMs > 0 && d.elapsedMs <= 2400000 && d.restore === 0 && d.diagnosticRows > 0)
    const forced = Number(d.stop !== 'timer')
    assert.deepEqual([d.requested, d.accepted, d.killed, d.ownerKilled, d.exit, d.ownerExit], [forced, forced, forced, 0, forced ? -1 : 0, forced ? -1 : 0])
  }
  for (const d of desktops.slice(0, 2)) {
    assert.deepEqual([d.stop, d.cap, d.sends, echoes(d).length, d.quitLine], ['result', 18000, 2, 6, '-'])
    assert(d.elapsedMs - d.resultMs >= 90000)
  }
  assert.deepEqual(helpers.map(h => h.id), ['P32a', 'P32b', 'P34'])
  for (const h of helpers) {
    const d = desktop(h.id)
    assert.notEqual(d.build, desktop(d.input).build)
    assert(d.cap === end && d.cap <= writer(d.input).advances)
    assert.deepEqual([d.sends, echoes(h).length, h.warnings], [0, 6, 8])
    if (h.id === 'P32a') {
      assert.deepEqual([d.stop, d.samples, d.echoLines, d.scoreLine, d.quitTick], ['interrupted', 0, '-', '-', '-'])
      assert.deepEqual([h.verified, h.exit, h.cleared, h.retained, h.retainedBytes], [0, '-', 0, 10, 26615622])
    } else {
      assert.deepEqual([d.stop, echoes(d).length, d.quitTick, d.scoreLine + 1], ['timer', 6, end, d.quitLine])
      assert(echoes(d).at(-1) < d.scoreLine && d.samples > 0 && h.samples > 0)
      assert.deepEqual([h.verified, h.exit, h.cleared, h.retained, h.closedInputSha256], [1, 0, 1, 0, writer(d.input).fileSha256])
    }
  }
})
