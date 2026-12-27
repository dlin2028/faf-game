import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const hashes = {
  starts: '884a84f091fb8e3ec6ab52f46d5467cd56f2bfb34184ef386d5e8e215942a49e',
  readers: 'b4141e7c573fcc91dc572b4ff81944f2a04e79962387713de72c7f2834cd096e',
  checks: 'fad426e055e29e87276639516f51a44eb86e4d723c70cc68c480526015dbcb92',
  desktops: '0fd6943d7cc5d52cfa67e66f703bb5d7ac238d0c1b98757376ec53d7be7a5e44',
}

function table(name) {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  assert.equal(createHash('sha256').update(text).digest('hex'), hashes[name], name)
  const [keys, ...rows] = text.trimEnd().split('\n').map(line => line.split('\t'))
  return rows.map(fields => {
    assert.equal(fields.length, keys.length)
    return Object.fromEntries(fields.map((v, i) => [keys[i], /^-?\d{1,8}$/.test(v) ? Number(v) : v]))
  })
}

const starts = table('starts')
const readers = table('readers')
const reports = table('checks')
const desktops = table('desktops')

test('L35 keeps interrupted starts separate from the two private games', () => {
  assert.deepEqual(starts.map(s => [s.id, s.launcher, s.appExit, s.watchExit, s.advances, s.checks]), [
    ['guard-1', 'online', -1, 1, 83, 2],
    ['guard-2', 'online', -1, 1, '-', '-'],
    ['early', 'skipped', 0, 0, 279, 6],
    ['local', 'skipped', 0, 'unknown', 327, 7],
  ])
  assert.equal(starts[1].bytes, 0)
  assert.deepEqual(starts.map(s => [s.move, s.toggle, s.sends]), [
    ['-', '-', 0], ['-', '-', 0], ['-', 116, 4], [119, 163, 4],
  ])
  assert.deepEqual(readers.map(r => r.id), ['early', 'local'])
  assert.equal(reports.length, 13)
})

for (const r of readers) {
  const writer = starts.find(s => s.id === r.id)
  test('L35 ' + r.id + ' covers every single-source report at its original position', () => {
    const rows = reports.filter(t => t.id === r.id)
    assert.equal(rows.length, Math.floor(r.end / 50) + 1)
    assert.equal(writer.checks, rows.length)
    assert.equal(r.checks, rows.length)
    for (const [i, check] of rows.entries()) {
      const beat = 50 * i
      assert.deepEqual([check.source, check.prior, check.beat, check.readerBeat], [0, beat, beat, beat])
      assert.match(check.writerSha256, /^[0-9a-f]{64}$/)
      assert.equal(check.readerSha256, check.writerSha256)
      assert(check.offset + 23 <= writer.bytes)
      if (i) assert(check.offset >= rows[i - 1].offset + 23 + 50 * 7)
    }
  })

  test('L35 ' + r.id + ' distinguishes reader outcomes, stored echoes and final advances', () => {
    assert.deepEqual([r.loss, r.win, r.end], r.id === 'local' ? [241, 293, 323] : [193, 245, 275])
    assert(writer.toggle < r.loss)
    assert.deepEqual([r.lossEcho, r.winEcho, r.statsEcho, r.endEcho],
      [r.loss + 7, r.win + 7, r.end + 2, r.end + 2])
    assert.equal(r.states, r.end + 3)
    assert.equal(writer.advances, r.states + 1)
    assert.deepEqual([r.equal, r.numericDifferences], [140, 10])
    assert.deepEqual([writer.warnings, writer.traces, r.warnings, r.traces, r.exit], [8, 2, 7, 1, 0])
  })
}

test('L35 accounts for all nine timed desktop exits and retains diagnostics', () => {
  assert.deepEqual(desktops.map(d => d.id), Array.from({ length: 9 }, (_, i) => 'desktop0' + (i + 1)))
  assert.deepEqual(desktops.map(d => d.ticks), [125, 115, 151, 221, 169, 103, 271, 275, 323])
  const playback = desktops.filter(d => d.kind === 'recording')
  assert.deepEqual(playback.map(d => [d.source, d.ticks, d.echoes, d.score]), [
    ['early', 221, 2, 'absent'], ['early', 271, 6, 'after'],
    ['early', 275, 6, 'before'], ['local', 323, 6, 'before'],
  ])
  for (const d of desktops) {
    assert.deepEqual([d.exit, d.stopped, d.restored, d.sends], [0, 0, 0, 0])
    const custom = Number(d.kind === 'custom')
    assert.deepEqual([d.discard, d.traces], [custom, 1 + custom])
    if (d.kind === 'recording') {
      assert.deepEqual([d.warnings, d.advances, d.checks], [7, '-', '-'])
      const reader = readers.find(r => r.id === d.source)
      if (d.score === 'before') assert.equal(d.ticks, reader.end)
      else assert(d.ticks < reader.end)
    } else {
      assert.deepEqual([d.warnings, d.echoes, d.score, d.source], [8, 0, 'absent', '-'])
      assert.equal(d.advances, d.ticks + 7)
      assert.equal(d.checks, Math.ceil(d.advances / 50))
    }
  }
})
