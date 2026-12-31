import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { sha256 } from '../tools/files.mjs'
import { threeFields } from '../tools/neroxis-field.mjs'
import { eightPin, eightPlan, install114, neroxis114, plan114, verify114 } from '../tools/neroxis-library.mjs'
import { base113, base114, plateauPlan } from '../tools/neroxis-player.mjs'
import { rosterPlan, runRoster } from '../tools/neroxis-rosters.mjs'

test('T552 keeps the T547 and sim-114 base and output pins separate', async t => {
  assert.equal(base114,'63c8109f91e9b61eec0f06379ff4eaa72f8c203d948d3d27a6ff9974e260e054')
  assert.equal(neroxis114,'770511f5e07204a2df14ad20bfd4d9b490c0e1b7c3b7d1214d9f27287ef6fe3f')
  const root = mkdtempSync(join(tmpdir(),'faf-114-'))
  t.after(() => rmSync(root,{recursive:true,force:true}))
  const output = root+'-unused'
  const text = JSON.stringify({scenarios:threeFields,files:[]})
  writeFileSync(join(root,'manifest.json'),text)
  for (const [plan,expected] of [[eightPlan,base113],[plan114,base114]]) {
    assert.throws(() => plan(root),{actual:sha256(text),expected})
  }
  for (const bad of [eightPin,neroxis114,sha256(text)]) {
    assert.throws(() => plateauPlan(root,bad),/Unsupported three-field base/)
  }
  const changed = /Installation manifest changed/
  assert.throws(() => install114(output,root,root+'-a',root+'-b',root+'-c'),changed)
  assert.throws(() => verify114(root),changed)
  await assert.rejects(runRoster(root,output,'eight'),changed)
  assert.equal(existsSync(output),false)
})

test('T552 refuses reused or nested roots before staging any files', () => {
  assert.throws(() => install114('dest','base','four','six'),/three generated roots/)
  for (const root of ['four','six/sub','base','dest/sub','..']) {
    assert.throws(() => install114('dest','base','four','six',root),/Overlapping installation paths/)
  }
})

test('T552 retains full-capacity requests and rejects crossed scenario slots', () => {
  const first = { id:duel.id, title:duel.title, slots:duel.starts.length, scenarioFile:duel.expected.scenarioFile }
  const scenarios = [first,...threeFields]
  for (const [i,variant] of ['teams','six','eight'].entries()) {
    const {request,match} = rosterPlan({scenarios},variant)
    const field = threeFields[i]
    assert.equal(request.players.length,field.slots)
    assert.equal(request.scenarioFile,field.scenarioFile)
    assert.equal(sha256(match),request.matchSha256)
    const bad = scenarios.with(i+1,{...field,slots:threeFields[(i+1)%3].slots})
    assert.throws(() => rosterPlan({scenarios:bad},variant),/Invalid Neroxis scenario/)
  }
})
