import assert from 'node:assert/strict'
import test from 'node:test'
import probe from '../spec/reference/fixtures/T535/diagnostic.json' with {type:'json'}
import game from '../spec/reference/fixtures/T533/m02.json' with {type:'json'}
import lobby from '../spec/reference/fixtures/T533/lobby.json' with {type:'json'}
import { hostPlan, verifyPlayer } from '../tools/neroxis-player.mjs'

test('T535 admits only the pinned host profile and correct native input', () => {
  assert.throws(() => hostPlan(Buffer.from('{}')), /T529 Player/)
  assert.throws(() => verifyPlayer('.', '0'.repeat(64)))
  assert.equal(probe.manifest, '1a8bdb90eff79c46720794c6491de7bd649ed0bdf2dd76eec65ca8f5315f1e34')
  assert.deepEqual([probe.files,probe.bytes,probe.manifestStable],[6624,3530048041,true])
  assert.deepEqual([probe.recording,probe.recordingOpens,probe.fileStable],[lobby.native.guest,1,true])
  assert.deepEqual([probe.gameVersion,probe.fixes,probe.seed,probe.commands,probe.field,probe.priorDiagnosticTerminalBeat],
    [3840,'0x1F',game.seed,game.commandsSha256,game.field,game.end])
  for (const seat of ['host','guest']) {
    const events = probe.events.filter(e => e.seat === seat)
    assert.deepEqual(events.map(e => [e.event,e.value]),
      [['GameResult','1,defeat -10,'],['GameResult','2,victory 10,'],['GameEnded','']])
    assert(events.every(e => e.line < probe.score))
  }
})

test('T535 the directed post-score request maps only the common image', () => {
  const expected = '/textures/ui/common/menus02/background-paint01_bmp.dds'
  assert(probe.score < probe.stop && probe.stop < probe.begin && probe.begin < probe.end)
  assert.deepEqual(probe.lookup.map(([value]) => value),['SKIN=uef','SHORT=false','SPECIFIC=false','RESULT='+expected])
  assert(probe.lookup.every(([,line]) => line > probe.begin && line < probe.end))
  assert.deepEqual(probe.mounts[9],[10,'content','/'])
  assert.deepEqual(probe.selected,['stat','stat','map'].map((op,i) => ({row:32833+i,mount:10,op,vpath:expected})))
  assert.equal(probe.texture,'b1628922dec74bdabf8dcaa4a4f9be25c7bcea8504d516225d9fe4dbf31fd776')
  assert.deepEqual([probe.outsideReads,probe.faults,probe.exit,probe.forced,probe.restored],[0,[],0,false,0])
  assert.equal(probe.warningRows.filter(w => w.stage === 'replay').length,7)
  assert.deepEqual(probe.warningRows.filter(w => w.stage === 'probe').map(w => w.kind),['circular-layout','circular-layout'])
})
