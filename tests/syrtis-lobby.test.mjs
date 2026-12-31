import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { hostPlan } from '../tools/neroxis-player.mjs'
import { generatedName, syrtisPins } from '../tools/neroxis-field.mjs'
import { table } from '../tools/differential/tables.mjs'

const path = name => new URL('../spec/reference/fixtures/T533/' + name, import.meta.url)
const data = name => JSON.parse(readFileSync(path(name + '.json')))
const rows = name => table(path(name + '.tsv'))
const lobby = data('lobby')
const game = data('m02')

test('T533 distinguishes a selected commander from the first empty selection on both sides', () => {
  const incomplete = data('m01-interrupted')
  assert.equal(incomplete.completed, false)
  assert.equal(lobby.completed, true)
  assert.equal(lobby.manifest, syrtisPins.player)
  assert.equal(lobby.field, generatedName)
  assert.equal(game.field, generatedName)
  assert.deepEqual([game.version,game.seed,game.advances,game.end], [3840,23010780,276,267])
  assert.deepEqual(game.order, { source:0, priorAdvances:109 })
  assert.deepEqual(lobby.seats.map(s => [s.role,s.faction,s.army]), [['host','UEF',1],['guest','Cybran',2]])
  for (const seat of incomplete.seats) {
    assert.deepEqual(seat.action, {command:'ToggleSelfDestruct',source:0,afterAdvances:65,entities:[]})
    assert.equal(seat.gameEndedMs, null)
    assert.deepEqual(seat.results, [])
    assert.notEqual(incomplete.native[seat.role], lobby.native[seat.role])
  }
  for (const seat of lobby.seats) {
    assert(lobby.hostingMs <= seat.establishedMs && seat.establishedMs <= seat.readyMs)
    assert(seat.readyMs <= seat.launchingMs && seat.launchingMs < seat.gameEndedMs)
    assert(seat.gameEndedMs < seat.exitMs)
    assert.deepEqual(seat.action, {command:'ToggleSelfDestruct',source:0,afterAdvances:109,entities:[0]})
    assert.deepEqual(seat.results, [[1,'defeat -10'],[2,'victory 10']])
    assert.deepEqual([seat.exitCode,seat.forced,seat.desyncEvents],[0,false,0])
  }
})

test('T533 opposite-client playback uses the two unchanged local recordings', () => {
  assert.notEqual(lobby.native.host,lobby.native.guest)
  const copies = data('local-files')
  assert.equal(copies.ignored,true)
  assert.equal(copies.files.length,2)
  for (const pair of game.pairs) {
    const expected = lobby.native[pair.role]
    const copy = copies.files.find(f => f.name.toLowerCase() === pair.role+'.scfareplay')
    assert.deepEqual([pair.recorder.sha256,pair.recorder.fileUnchanged],[expected,true])
    assert.deepEqual([copy.bytes,copy.sha256],[13527,expected])
    assert.equal(copy.bytes,pair.recorder.bytes)
  }
  assert.deepEqual(game.desktop.map(d => [d.name,d.source]), [['cross-x64','guest'],['cross-peer','host']])
  for (const r of game.desktop) {
    assert.equal(r.digest,lobby.native[r.source])
    assert.deepEqual([r.revision,r.score,r.endEvents,r.receipt.code,r.receipt.forced],[true,true,2,0,false])
    assert.deepEqual([r.faults.errors,r.faults.desync],[0,0])
  }
  for (const d of data('m02-desktop').receipts) assert(d.nolauncher && d.muted)
  const post = data('postflight')
  assert.deepEqual([post.completed,post.interrupted,post.recordingIdentityChecks],[['m02'],['m01'],4])
})

test('T533 diagnostic reads account for every scheduled report, outcome and state', () => {
  assert.deepEqual(game.mismatches, [])
  assert.deepEqual(game.reports.map(r => r.beat), [0,50,100,150,200,250])
  assert.equal(game.readers.length,4)
  assert.equal(new Set(game.readers.map(r => r.profile + '/' + r.writer)).size,4)
  for (const r of game.readers) {
    assert.deepEqual([r.verdict,r.liveThroughEnd,r.checks,r.tails], [true,268,6,2])
    assert.deepEqual(r.outcomes.players, [
      {army:1,result:'defeat -10',beat:185}, {army:2,result:'victory 10',beat:237}
    ])
    assert.equal(r.outcomes.lastBeat,267)
    assert.deepEqual(r.hashes, game.readers[0].hashes)
  }
})

test('T533 logged one lobby choice through a failed lookup and a failed load', () => {
  const failures = rows('m02-requests').filter(r => ['lookup-failed','load-failed'].includes(r.op))
  assert.deepEqual(failures.map(r => [r.run,r.stage,+r.row,r.vpath]), [
    ['host','auto-lobby',310,'/textures/ui/uef/menus02/background-paint01_bmp.dds'],
    ['host','auto-lobby',311,'/menus02/background-paint01_bmp.dds']
  ])
  assert.throws(() => hostPlan(Buffer.from('{}')), /T529/)
})
