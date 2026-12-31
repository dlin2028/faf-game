import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fieldName, fieldRecipe } from '../tools/neroxis.mjs'
import { table } from '../tools/differential/tables.mjs'

const data = path => new URL('../spec/reference/fixtures/T526/' + path, import.meta.url)
const json = name => JSON.parse(readFileSync(data(name + '.json')))
const rows = name => table(data(name + '.tsv'))
const game = fieldRecipe(fieldName)
const path = '/maps/' + game.mapName + '/' + game.mapName
const trials = rows('summary')

test('T526 distinguishes the selected peer from the other installed executable', () => {
  const inputs = rows('inputs')
  assert.equal(inputs.filter(row => row.status === 'match').length, 49)
  assert.deepEqual(inputs.filter(row => row.status !== 'match').map(r => [r.input,r.scope,r.pin]),
    [['ForgedAlliance.exe','system','L02-installed']])
  for (const r of inputs) assert.equal(r.observed_sha256 === r.required_sha256, r.status === 'match')
  for (const owner of ['player','vault']) {
    const selected = inputs.filter(r => r.scope === 'Neroxis-' + owner)
    assert.equal(selected.length, 7)
    for (const f of game.files) {
      const r = selected.find(r => r.input === f.path)
      assert.deepEqual([+r.bytes, r.observed_sha256], [f.bytes, f.sha256])
    }
  }
})

test('T526 compares both native writers in both roles through the same terminal state', () => {
  assert.deepEqual(trials.map(t => t.trial), ['b01','b02','m01','m03'])
  const counts = { states:0, tails:0, reports:0, opposite:0 }
  for (const t of trials) {
    const id = t.trial
    const mixed = id.startsWith('m')
    const control = json(id)
    const map = json(id + '-map')
    const desktop = json(id + '-desktop')
    const side = t.role === 'host' ? 0 : 1
    assert.deepEqual([control.version,control.seed,control.x64,control.advances,control.end],
      [3840,+t.seed,t.role,+t.finalAdvances,+t.lastBeat])
    assert.deepEqual(control.order, {source:side,priorAdvances:+t.priorAdvances})
    assert.deepEqual(control.mismatches, [])
    assert.deepEqual(control.reports.map(r => r.beat), [0,50,100,150,200,250])
    for (const report of control.reports) {
      assert.match(report.digest, /^[a-f0-9]{32}$/)
      assert.equal(report.positions.length, 2)
    }
    assert.deepEqual([map.version,map.mapSeed,map.field,map.canvas,map.mapVersion],
      [game.version,game.parameters.seed,fieldName,[1024,1024],1])
    assert.equal(map.settings.ScenarioFile, path + '_scenario.lua')
    assert.equal(map.scenario,map.settings.ScenarioFile)
    assert.equal(map.terrain, path + '.scmap')
    assert.deepEqual(map.armies.map(r => r.army), ['ARMY_1','ARMY_2','ARMY_17','NEUTRAL_CIVILIAN'])
    assert.deepEqual(map.native,desktop.recordings)
    assert.equal(control.pairs.length,2)
    for (const seat of control.pairs) {
      assert.equal(seat.recorder.sha256, map.native[seat.role])
      assert.deepEqual([seat.revision,seat.score,seat.recorder.fileUnchanged,seat.exit,seat.forced,seat.faults.desync],
        [true,true,true,0,false,0])
    }
    assert.deepEqual(control.readers.map(r=>[r.profile,r.writer]),
      [['original','host'],['original','guest'],['player','host'],['player','guest']])
    for (const r of control.readers) {
      assert.equal(r.verdict,true)
      assert.deepEqual(r.hashes,control.readers[0].hashes)
      assert.deepEqual([r.liveThroughEnd,r.checks,r.tails,r.outcomes.lastBeat],[control.end+1,6,2,control.end])
      const results = r.outcomes.players.map(p => ['army'+p.army+'@'+p.beat,p.result])
      assert.deepEqual(results.sort(),[[t.defeat,'defeat -10'],[t.victory,'victory 10']].sort())
      if (mixed) {
        counts.states+=r.liveThroughEnd
        counts.tails+=r.tails
        counts.reports+=r.checks
      }
    }
    assert.deepEqual(map.readers.map(r=>r.provider),['vault','vault','generated','generated'])
    for (const r of map.readers) {
      assert(r.fieldOperations.some(([,op,file]) => op === 'open' && file === map.terrain))
      for (const file of [map.save,map.script]) assert(r.fieldOperations.some(([,op,p]) => op === 'map' && p === file))
    }
    assert.equal(control.desktop.length, +t.desktop)
    for (const play of control.desktop) {
      assert.equal(play.digest, map.native[play.source])
      assert.deepEqual([play.score,play.endEvents,play.receipt.code,play.receipt.forced,play.faults.desync],
        [true,2,0,false,0])
      if (mixed) {
        assert.equal(play.source, play.name === 'cross-x64' ? (side ? 'host' : 'guest') : t.role)
        counts.opposite++
      }
    }
  }
  assert.deepEqual(counts,{states:2112,tails:16,reports:48,opposite:4})
})

test('T526 preserves the interrupted game and the observed image failures', () => {
  const stopped = json('m02-interrupted')
  assert.deepEqual(stopped.sessions.map(r => [r.score,r.advances,r.finalAdvance,r.exit]),
    [[true,276,true,null],[true,276,true,null]])
  const expected = new Set(table(data('../T525/b01-fallbacks.tsv')).map(r=>r.vpath))
  for (const t of trials) {
    const requests = rows(t.trial+'-requests')
    const failed = requests.filter(r => r.op === 'fallback')
    assert.equal(failed.length, +t.fallbacks)
    assert.deepEqual(new Set(failed.map(r=>r.vpath)), expected)
    assert.equal(requests.filter(r=>r.op==='load-failed').length, +t.load_failures)
  }
})
