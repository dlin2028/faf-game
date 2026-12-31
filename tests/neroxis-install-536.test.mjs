import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import host from '../spec/reference/fixtures/T535/diagnostic.json' with { type: 'json' }
import runs from '../spec/reference/fixtures/T536/cases.json' with { type: 'json' }
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { playerLauncher } from '../tools/local-launcher.mjs'
import { syrtisPins } from '../tools/neroxis-field.mjs'
import { playWithField } from '../tools/neroxis-launcher.mjs'
import { install112, neroxis112, playerPlan, verifyPlayer } from '../tools/neroxis-player.mjs'
import { playScript } from '../tools/package.mjs'

const spec = name => new URL('../spec/' + name, import.meta.url)
const runtime = name => readFileSync(new URL('../runtime/' + name, import.meta.url))

test('T536 projects exactly twelve action replacements onto the T535 inventory', () => {
  const ledger = n => table(spec('reproduction/sim-' + n + (n === 24 ? '' : '-changes') + '.tsv'))
  const rows = table(spec('reference/fixtures/T536/projection.tsv'))
  const updates = [109,110,111,112].flatMap(n => ledger(n).map(r => [r.path,n,+r.bytes]))
  assert.deepEqual(rows.map(r => [r.path,+r.edition,+r.bytes]), updates)
  assert.equal(new Set(rows.map(r => r.path)).size, 12)
  for (const r of rows) {
    const prior = ledger(+r.prior_edition).find(p => p.path === r.path)
    assert.equal(prior.bytes, r.prior_bytes)
    assert.equal(+r.bytes - +prior.bytes, +r.delta)
  }
  const delta = rows.reduce((sum,r) => sum + +r.delta, 0)
  assert.deepEqual([host.files,delta,host.bytes + delta], [6624,151652,3530199693])
  assert.equal(neroxis112, 'bc4e8fc9fb2480a20e3c0bb8f2b718324efa7574b2ae5983db5a0d95862168af')
})

test('T536 verifies the historical launcher before applying the native Player recipe', () => {
  const source = runtime('Play.ps1')
  const historical = playScript(source, false)
  assert.equal(sha256(historical), '7036014e323b9a102234be18b8c68af82e139b0637b60a0bb142004f588a96d0')
  assert.throws(() => playerLauncher('Play.ps1', historical), /Unexpected player launcher/)
  assert.throws(() => playScript(source.subarray(1), false), /Changed native launcher/)
  const play = playWithField(playerLauncher('Play.ps1', source))
  assert.equal(sha256(play), 'f10cdb8d637ae21ed85ba39ed90589bd607d01854d3a0ce8cb50e19599c1535d')
  assert.equal(sha256(playerLauncher('Play.cmd', runtime('Play.cmd'))),
    'eb57f20f284850e327e0b0f939802f000d54187b99cf02c3c0c01dc72a5771d7')
})

test('T536 rejects a changed input before publication and keeps prior profiles selectable', t => {
  const base = mkdtempSync(join(tmpdir(),'faf-112-'))
  t.after(() => rmSync(base, { recursive:true, force:true }))
  const output = join(base,'unused')
  writeFileSync(join(base,'manifest.json'), '{}')
  const changed = /Installation manifest changed/
  assert.throws(() => install112(output,base,base), changed)
  assert.equal(existsSync(output), false)
  assert.throws(() => playerPlan(base), /Unexpected Player input manifest/)
  const controls = 'fab74f6f9e4456a63fe70a68a5036e7138501f7ee3f9a0dbe5e7d76849c93bb4'
  for (const pin of [controls,syrtisPins.player,host.manifest,neroxis112]) {
    assert.throws(() => verifyPlayer(base,pin), changed)
  }
  assert.throws(() => verifyPlayer(base,syrtisPins.independent), { code:'ERR_ASSERTION' })
})

test('T536 candidate writers and self-readers agree with the T531 state and outcome receipts', () => {
  assert.deepEqual(runs.map(r => r.id), ['default','norush'])
  for (const run of runs) {
    const {reference,player,readers} = JSON.parse(readFileSync(spec('reference/fixtures/T531/'+run.id+'.json')))
    assert.equal(run.manifest, neroxis112)
    for (const writer of [reference,player]) {
      for (const key of ['seed','matchSHA256','serverStates','serverChecks','stateSHA256','checkSHA256','end','rawHeaderSHA256']) {
        assert.equal(run[key], writer[key], run.id+' '+key)
      }
      assert.deepEqual(run.built, writer.players.map(p => p.built))
      assert.notEqual(run.replay.sha256, writer.replay.sha256)
    }
    assert.equal(run.advances - run.advancesBeyondEnd, run.end + 1)
    assert.equal(run.storedReports, run.serverChecks)
    assert.deepEqual([run.reader.states,run.reader.checks], [run.serverStates + 2,run.serverChecks])
    for (const reader of Object.values(readers)) {
      for (const key of ['stateSHA256','checkSHA256','syncSHA256','lanesSHA256','registrations','registrySHA256']) {
        assert.equal(run.reader[key], reader[key], run.id+' '+key)
      }
      assert.deepEqual(run.reader.players, reader.sync.players)
    }
  }
})
