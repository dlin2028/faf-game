import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import cases from './cases.json' with { type: 'json' }

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const native = rows => hash(rows.join('\r\n') + '\r\n')
const roles = ['host', 'guest']
function table(name) {
  const [header, ...lines] = read(name).trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  return lines.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((field, i) => [field, row[i]]))
  })
}

const events = table('events.tsv')
const states = table('states.tsv')

test('L27 preserves both original-data controls and no unassigned observation', () => {
  assert.deepEqual(cases.map(c => c.x64), roles)
  assert.equal(hash(read('cases.json')), '7799dedfa9cc6a003632c6f2a5bd27abf7ce3877a99d01010eb4768eba26c3f8')
  assert.equal(hash(read('events.tsv')), 'f0b9ee4f07405e3e61a928136885a523562113482cd9df999d39bb041de27e4f')
  assert.equal(events.length, 60)
  assert.equal(states.length, 520)
})

for (const { x64, paired, live, desktop, reader } of cases) {
  test('L27 x64 ' + x64 + ' reconstructs both complete state and checksum streams', () => {
    const { end, advances, reports, order, host, guest } = paired
    assert.equal(paired.version, 3840)
    assert.equal(paired.playbackAuthorized, false)
    assert.equal(order.source, roles.indexOf(x64))
    assert(order.priorAdvances < end && end <= advances && advances <= end + 98)
    assert.equal(host.bytes, guest.bytes)
    assert.notEqual(host.sha256, guest.sha256)
    assert.notEqual(host.headerSha256, guest.headerSha256)
    assert.equal(paired.reorderedTables, 6)
    assert.match(paired.commandsSha256, /^[a-f0-9]{64}$/)
    assert.deepEqual(reader.host, reader.guest)
    const { result, hashes } = reader.host
    assert.equal(result.lastBeat, end)
    assert.equal(result.readerBeats, end + 3)
    assert.equal(result.frames, result.readerBeats)
    const rows = states.filter(row => row.x64 === x64)
    assert.equal(rows.length, result.readerBeats)
    const lines = rows.map(({ beat, state, interval }, i) => {
      assert.equal(beat, String(i))
      assert.equal(interval, i < end ? 'live' : i === end ? 'end' : 'post')
      assert.match(state, /^[a-f0-9]{16}$/)
      return beat + ' ' + state
    })
    assert.equal(native(lines), hashes['state.txt'])
    assert.equal(reports.length, Math.floor(end / 50) + 1)
    const checks = reports.map(({ beat, digest, positions }, i) => {
      assert.equal(beat, i * 50)
      assert.match(digest, /^[a-f0-9]{32}$/)
      assert.equal(positions.length, 2)
      for (const n of positions) assert(Number.isInteger(n) && n >= beat && n < beat + 128 && n < advances)
      return beat + ' ' + digest
    })
    assert.equal(native(checks), hashes['ticks.txt'])
  })

  test('L27 x64 ' + x64 + ' has both admissions, both results and both desktop directions', () => {
    const timeline = events.filter(e => e.x64 === x64)
    timeline.forEach((e, i) => assert.equal(e.seq, String(i)))
    const result = reader.host.result.players.toSorted((a, b) => a.beat - b.beat)
    assert.deepEqual(result.map(p => p.result), ['defeat -10', 'victory 10'])
    assert.deepEqual(result.map(p => p.army), [paired.order.source + 1, 2 - paired.order.source])
    assert(result.every(p => p.beat > paired.order.priorAdvances && p.beat <= paired.end))
    for (const [i, role] of roles.entries()) {
      const rows = timeline.filter(e => e.role === role)
      const args = command => rows.filter(e => e.command === command).map(e => JSON.parse(e.args))
      assert.deepEqual(args('GameState'), [['Idle'], ['Lobby'], ['Launching']])
      assert.deepEqual(args('CreateLobby'), [[1, '<local UDP>', i ? 'South' : 'North', 101 * (i + 1), 1]])
      assert.deepEqual(args('EstablishedPeer'), [[i ? '101' : '202']])
      assert.deepEqual(args('GameResult'), result.map(p => [p.army, p.result]))
      assert.equal(args('JsonStats').length, 1)
      assert.deepEqual(args('GameEnded'), [[]])
      assert.deepEqual(args('exit 0'), [[]])
      assert.deepEqual(args('helperExit'), [[0]])
      assert.equal(args('udpAny').length, Number(x64 !== role))
      assert.equal(live[role].udpAny, x64 !== role)
      const playback = desktop[role === x64 ? 'installed' : 'x64']
      assert.equal(playback.source, role)
      assert.equal(playback.endEvents, 2)
      assert.equal(playback.score, true)
      assert.equal(playback.exit, 0)
    }
  })
}
