import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sevenFields, plateau, sixteen } from '../tools/neroxis-field.mjs'
import { fieldRecipe } from '../tools/neroxis.mjs'
import { neroxis118 } from '../tools/neroxis-library.mjs'
import match from '../spec/reference/fixtures/T533/m02.json' with { type:'json' }
import reads from '../spec/reference/fixtures/T603/playback.json' with { type:'json' }

const [host,guest,full] = reads
const independent = 'ec32011295a557afad488ed56ad129f01c36b99212d58fe2d18c95b9b9f99c6a'

test('T603 qualifies the installed pair, both raw containers and the full 16-seat field', () => {
  assert.deepEqual(reads.map(v => v.tag), ['host','guest','sixteen'])
  assert.equal(new Set(reads.map(v => v.receipt)).size, 3)
  for (const row of reads) {
    const { recording: r, readers, field, native, reports, states, checks, tail } = row
    assert.equal(r.version, 3840)
    assert.equal(r.file.bytes, r.header.bytes + r.commands.bytes)
    assert.deepEqual(readers.map(t => t.manifest), [neroxis118,independent])
    assert.deepEqual(readers.map(t => t.launcher), ['Neroxis Player','Neroxis Independent'])
    assert.equal(readers[0].registrations, 5334)
    assert.ok(readers.every(t => t.build === 'sim-118' && t.registrations === 5334))
    assert.equal(field, row === full ? sixteen.id : plateau.id)
    assert.ok(sevenFields.some(f => f.id === field))
    assert.deepEqual(row.files, fieldRecipe(field).files.map(({ path, bytes, sha256 }) =>
      ({ path:'content/maps/'+field+'/'+path,bytes,sha256 })))
    assert.equal(states, native.end + 1)
    assert.equal(tail, 2)
    assert.equal(native.beats, states + tail)
    assert.equal(native.digests, checks)
    assert.equal(native.desyncs + native.mismatches, 0)
    assert.equal(reports.covered, checks * r.sources)
    assert.equal(reports.same + reports.later, reports.covered)
    assert.equal(reports.through, native.end)
    assert.ok(reports.complete && !reports.failed)
    assert.deepEqual(reports.missing, [])
    assert.equal(row.outputs['sync.bin'].bytes,row.results.syncBytes + 8*row.results.frames)
    assert.equal(row.results.events.length,r.armies-2)
    assert.equal(row.fixes,'0x1F')
  }
})

test('T603 both loopback tapes reproduce all previous T533 result and stream digests', () => {
  assert.notEqual(host.recording.header.sha256,guest.recording.header.sha256)
  assert.deepEqual(host.outputs,guest.outputs)
  assert.deepEqual(host.reportRows,guest.reportRows)
  for (const {tag,recording:r,outputs,states,checks,reason,results,reports} of [host,guest]) {
    const source = match.pairs.find(p=>p.role===tag).recorder
    assert.equal(r.producer,'syrtis-peer')
    assert.deepEqual([r.file.sha256,r.file.bytes,r.header.sha256],
      [source.sha256,source.bytes,source.headerSha256])
    assert.equal(r.commands.sha256,match.commandsSha256)
    assert.deepEqual([r.sources,r.armies,r.playerArmies,r.seed],[2,4,[1,2],match.seed])
    assert.deepEqual([states,checks,reason,reports.same,reports.later],[268,6,'game version',6,6])
    assert.equal(match.readers.length,4)
    for (const prev of match.readers) {
      assert.deepEqual(results.players,prev.outcomes.players)
      for (const [name,key] of Object.entries({
        'state.txt':'state.txt','checks.txt':'ticks.txt','lanes.csv':'lanes.csv',
        'sync.bin':'sync.bin','blueprint.txt':'registry.txt'
      })) assert.equal(outputs[name].sha256,prev.hashes[key])
    }
  }
})

test('T603 distinguishes full field replay agreement from the shared AI faults', () => {
  const { recording:r,states,checks,reports,reason,results,warnings } = full
  assert.equal(r.producer,'local')
  assert.deepEqual([r.sources,r.armies,r.playerArmies.length],[1,18,16])
  assert.equal(r.file.sha256,'dfb4eeec9588c031bb6ad38a7f7991ac5ba37e425dac6e668024145b0c14ced8')
  assert.deepEqual([states,checks,reports.same,reports.later],[17720,355,4,351])
  assert.equal(reason,"the launch's record")
  assert.equal(warnings.discardedObject+warnings.locationLookup+warnings.otherFault,156)
  assert.equal(results.players.length,16)
  assert.equal(results.players.filter(p=>p.result==='victory 10').length,8)
})
