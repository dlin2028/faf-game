import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const pins = {
  readers: 'db77293512f704a4a3c6ece775a6da1c7384dada3093f9fe927177d3a8489dc9',
  streams: 'fef8d168cb18c7d9d23bf98a0b04028d57dcbaf3e76cd3f0205fefc171eab63d',
  access: 'ddf427def6df6630d1e4a8227ca802c097039fb6eccee1a6ece4f7e2165077e3',
  generated: '625e379125c08af4e7c0eda89d9374852ed8c16a144659febc1e6fcb4a49ce69',
  '../L27/states': '0af5c234e93b893ba4db8b98d8f3857328362e0893bf13e2b0d12e964717b85f'
}
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n','\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const native = rows => sha(rows.join('\r\n') + '\r\n')
function table(name) {
  const raw = read(name + '.tsv')
  if (Object.hasOwn(pins, name)) assert.equal(sha(raw), pins[name])
  const [header, ...rows] = raw.trimEnd().split('\n').map(row => row.split('\t'))
  return rows.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((k, i) => [k, row[i]]))
  })
}
const casesText = read('../L27/cases.json')
const cases = JSON.parse(casesText)
const states = table('../L27/states')
const roles = ['host', 'guest']
const readers = table('readers'), streams = table('streams'), access = table('access')

test('four distinct recordings retain the same reader, package, registration order and warning profile', () => {
  assert.equal(sha(casesText),'7799dedfa9cc6a003632c6f2a5bd27abf7ce3877a99d01010eb4768eba26c3f8')
  const tools = JSON.parse(read('../../../reproduction/pins.json')).tools
  const reader = tools.find(t => t.name === 'headless_x64.exe')
  const edition = JSON.parse(read('../../../forms/sim-32/edition.json'))
  const registry = table('../T02/registry')
  assert.equal(registry.length, 5334)
  const order = native(registry.map((r, i) => {
    assert.equal(+r.ordinal, i)
    return r.ordinal + ' ' + r.identifier
  }))
  for (const rows of [readers, streams, access]) {
    assert.deepEqual(rows.map(r => [r.x64, r.writer]), roles.flatMap(x => roles.map(w => [x, w])))
  }
  assert.equal(new Set(readers.map(r => r.init_sha256)).size, 1)
  for (const field of ['receipt_sha256','replay_sha256']) assert.equal(new Set(readers.map(r => r[field])).size, 4)
  for (const r of readers) {
    const { paired } = cases.find(c => c.x64 === r.x64)
    assert.equal(paired.version, 3840)
    assert.equal(r.replay_sha256, paired[r.writer].sha256)
    assert.equal(r.reader_sha256, reader.sha256)
    assert.equal(r.manifest_sha256, edition.manifest_sha256)
    assert.equal(r.registry_sha256, order)
    assert.deepEqual([+r.exit,+r.ended,+r.mismatches,+r.crash,+r.client_ends], [0,1,0,0,2])
    assert.deepEqual([+r.warnings,+r.preference_faults,+r.tracebacks,+r.errors,+r.asset_warnings],[7,1,1,0,0])
  }
})

for (const {x64, paired, reader} of cases) {
  test('x64 ' + x64 + ' reproduces both L27 writers through the end and both later rows', () => {
    const {end, reports, order, advances} = paired
    const state = states.filter(s => s.x64 === x64).map((s, i) => {
      assert.equal(+s.beat, i)
      assert.equal(s.interval, i < end ? 'live' : i === end ? 'end' : 'post')
      return i + ' ' + s.state
    })
    assert.equal(state.length, end + 3)
    const checks = reports.map(({beat, digest, positions}, i) => {
      assert.equal(beat, 50 * i)
      assert.equal(positions.length, 2)
      for (const n of positions) assert(Number.isInteger(n) && n >= beat && n < beat + 128 && n < advances)
      return beat + ' ' + digest
    })
    assert.equal(checks.length, 6)
    for (const s of streams.filter(s => s.x64 === x64)) {
      const {result, hashes} = reader[s.writer]
      assert.equal(+s.game_end, end)
      assert.equal(+s.through_end, end+1)
      assert.equal(+s.post, 2)
      assert.equal(s.through_end_sha256, native(state.slice(0,end+1)))
      assert.equal(s.post_sha256, native(state.slice(end+1)))
      assert.equal(s.state_sha256, native(state))
      assert.equal(s.ticks_sha256, native(checks))
      for (const k of ['checks','source0','source1']) assert.equal(+s[k], checks.length)
      for (const [k, file] of Object.entries({state:'state.txt', ticks:'ticks.txt', sync:'sync.bin', lanes:'lanes.csv'}))
        assert.equal(s[k + '_sha256'], hashes[file])
      assert.equal(+s.lanes, state.length)
      assert.equal(+s.frames, state.length)
      assert.equal(+s.defeat_army, order.source + 1)
      assert(order.priorAdvances < +s.defeat_beat && +s.defeat_beat < +s.victory_beat && +s.victory_beat <= end)
      assert.deepEqual({
        lastBeat:end, readerBeats:+s.lanes, frames:+s.frames, syncBytes:+s.payload_bytes,
        players:[
          {army:+s.defeat_army, result:'defeat -10',beat:+s.defeat_beat},
          {army:+s.victory_army,result:'victory 10',beat:+s.victory_beat}
        ].sort((a,b) => a.army-b.army)
      }, result)
    }
  })
}

test('all generated operations resolve to independent published file digests', () => {
  const edition = new Map([...table('../../../forms/reproduction/results'), ...table('../../../forms/sim-32/results')]
    .map(r => [r.path.toLowerCase(), r.sha256]))
  const prop = table('../T11/pins').find(r => r.file === 'defaultwreckage_prop.bp')
  const inputs = table('generated')
  assert.equal(inputs.length, 22)
  assert.equal(new Set(inputs.map(r => r.file)).size, 22)
  for (const r of inputs) {
    if (r.op === 'map') assert.deepEqual(r, {op:'map', file:prop.file, sha256:prop.sha256, count:'2'})
    else {
      assert.equal(r.op, 'read')
      assert.equal(+r.count, 1)
      assert.match(r.file, /^[a-z0-9_]+\.scm$/)
      assert([...edition].some(([path, digest]) => path.endsWith('/'+r.file) && digest === r.sha256))
    }
  }
  for (const op of ['map','read']) {
    const count = inputs.reduce((n, r) => n + (r.op === op ? +r.count : 0), 0)
    assert.equal(count, op === 'map' ? 2 : 21)
    for (const a of access) assert.equal(+a['generated_'+op], count)
  }
})

test('three map operations, no stock archive access and complete accounting for metadata', () => {
  const disjoint = ['stat_faf','stat_generated','stat_map','stat_reader','queries','listed','faf_map',
    'generated_map','generated_read','original_open','original_map','recording_open','reader_map','reader_read']
  assert.equal(new Set(access.map(a => a.trace_sha256)).size, 4)
  assert.equal(new Set(access.map(a => a.data_sha256)).size, 2)
  for (const a of access) {
    assert.equal(+a.rows, disjoint.reduce((n,k) => n + +a[k], 0))
    assert.deepEqual([+a.queries,+a.empty,+a.listed], [15,8,4741])
    assert.deepEqual([+a.stat_generated,+a.stat_map,+a.stat_reader], [3272,3,5])
    assert.deepEqual([+a.original_open,+a.original_map,+a.scd], [1,2,0])
    assert.deepEqual([+a.recording_open,+a.reader_map,+a.reader_read], [1,6,1])
    assert.equal(+a.packages,7)
    assert.equal(+a.faf_map,a.x64 === 'host' ? 9506 : 9504)
    assert.equal(a.data_sha256, access.find(b => b.x64 === a.x64).data_sha256)
  }
  assert.deepEqual(access.map(a => +a.stat_faf), [6753,6754,6750,6750])
})
