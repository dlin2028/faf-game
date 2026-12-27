import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import cases from './cases.json' with { type: 'json' }

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n','\n')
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

test('L30 preserves both map-dependent games and no unassigned observation', () => {
  assert.deepEqual(cases.map(c => c.x64), roles)
  assert.equal(hash(read('cases.json')), '137fafe2e02e45126ef1e242c4d650572f25eb0ec1e1fb2e63cb36f74745a2cf')
  assert.equal(hash(read('events.tsv')), 'b3878edfa71bfe77d569dbb983447f37925addab200bb859e85d23a3d03e9c86')
  assert.equal(events.length, 64)
  assert.equal(states.length, 520)
})

for (const { x64, paired, live, desktop, reader } of cases) {
  test('L30 x64 ' + x64 + ' reconstructs both complete state and checksum streams', () => {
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

  test('L30 x64 ' + x64 + ' has both admissions, both results and both desktop directions', () => {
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
      assert.deepEqual(args('JsonStats'), [['<2390 bytes>']])
      assert.deepEqual(args('closeRequested True'), x64 === role ? [] : [[]])
      const position = command => rows.findIndex(e => e.command === command)
      assert(position('GameEnded') < position('exit 0'))
      if (x64 !== role) assert(position('GameEnded') < position('closeRequested True'))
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

const readers = table('readers.tsv')
const textures = table('textures.tsv')
const warnings = table('warnings.tsv')

test('the two data configurations reconstruct the same five measured streams per game', () => {
  assert.equal(hash(read('readers.tsv')), '4541f410a1cad9f6526a2325b895f419c9fa0803a9ff77e8dac3d7b2158abe54')
  const machines = JSON.parse(read('../../../reproduction/pins.json')).tools
  const exe = machines.find(t => t.name === 'headless_x64.exe')
  const registry = table('../T02/registry.tsv')
  const order = native(registry.map(row => {
    const [i,,path] = Object.values(row)
    return i + ' ' + path
  }))
  assert.equal(registry.length, 5334)
  assert.equal(readers.length, 8)
  assert.equal(new Set(readers.map(r => r.trace_sha256)).size, 8)
  for (const c of cases) {
    const rows = readers.filter(r => r.x64 === c.x64)
    assert.equal(rows.length, 4)
    assert.equal(new Set(rows.map(r => r.data_sha256)).size, 1)
    assert.equal(new Set(rows.map(r => r.mounts_sha256)).size, 2)
    for (const writer of roles) {
      const pair = rows.filter(r => r.writer === writer)
      assert.deepEqual(pair.map(r => r.profile), ['original', 'single-map'])
      for (const r of pair) {
        const single = r.profile === 'single-map'
        const streams = c.reader[writer].hashes
        assert.equal(r.recording_sha256, c.paired[writer].sha256)
        assert.equal(r.reader_sha256, exe.sha256)
        assert.equal(r.reg_sha256, order)
        assert.equal(r.state_sha256, streams['state.txt'])
        assert.equal(r.ticks_sha256, streams['ticks.txt'])
        assert.equal(r.sync_sha256, streams['sync.bin'])
        assert.equal(r.lanes_sha256, streams['lanes.csv'])
        assert.equal(+r.end, c.paired.end)
        assert.equal(+r.live, c.paired.end + 1)
        assert.equal(+r.tail, 2)
        assert.equal(+r.checks, c.paired.reports.length)
        assert.deepEqual([+r.warnings,+r.traces,+r.errors], [7,1,0])
        assert.deepEqual([+r.content_read,+r.content_map,+r.mod_map], [21,2,single ? 0 : 5])
        assert.deepEqual([+r.providers,+r.map_steps,+r.queries,+r.empty,+r.listed],
          [7,6,15,single ? 8 : 7,single ? 4741 : 4746])
        const categories = ['faf_stat','faf_map','content_stat','content_read','content_map',
          'mod_map','map_steps','queries','listed']
        assert.equal(+r.rows, categories.reduce((total,k) => total + Number(r[k]), 13))
      }
    }
  }
})

test('desktop outcome evidence retains all unresolved texture and receiver observations', () => {
  assert.equal(hash(read('textures.tsv')), '2552c7f46344e04653dd1d692e041f12f9417014ebae5bc65e27556a31977553')
  assert.equal(hash(read('warnings.tsv')), '142cd5a92ab588e65bc5d6f1066fb66c5de78739944932f07317319c38057120')
  assert.equal(warnings.length,10)
  assert.equal(textures.length,17)
  assert.equal(new Set(textures.map(r=>r.lookup)).size,17)
  assert.deepEqual(['ui','fallback','load'].map(k=>textures.filter(r=>r.kind===k).length),[11,5,1])
  for (const r of warnings) {
    const x = r.desktop === 'x64'
    const count = kind => x ? textures.filter(t=>t.kind===kind)
      .reduce((n,t) => n + Number(t[r.phase+'_'+r.x64_role]),0) : 0
    assert.equal(+r.ui_misses,count('ui'))
    assert.equal(+r.load_failures,count('load')+count('ui'))
    assert.equal(+r.fallback_attempts,count('fallback'))
    assert.equal(+r.receiver_106,Number(!x && r.x64_role==='guest' && r.phase==='live'))
    assert.equal(+r.warnings,Number(r.l27_warnings)+Number(r.receiver_106))
    assert.equal(+r.get_option_trace,Number(x))
    assert.equal(+r.move_warnings,x?5:3)
  }
})
