import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { catalog, libraryCatalog } from '../spec/reproduction/syrtis.mjs'
import { generatedName, syrtisPins, syrtis114Pins, threeFields } from '../tools/neroxis-field.mjs'
import { compareSyrtis, compareSyrtisWriters, syrtisCase } from '../tools/syrtis-exchange.mjs'

const read = path => JSON.parse(readFileSync(new URL('../spec/reference/fixtures/' + path + '.json',import.meta.url)))
const profiles = ['player','independent']
const digest = /^[0-9a-f]{64}$/

test('T534 compares all shared content, runtime inputs and the precise set of Player additions', () => {
  const kit = catalog()
  const inputs = read('T534/default').inputs
  const player = {scenarios:kit.scenarios, files:[...kit.files, ...inputs.additional.map(path => ({path}))]}
  assert.deepEqual(compareSyrtis(player,kit),inputs)
  const map = row => row.path.includes('/' + generatedName + '/') && row.path.endsWith('.scmap')
  for (const change of [
    m => m.files.find(map).sha256 = 'e'.repeat(64),
    m => m.files[0].bytes++,
    m => m.files.splice(m.files.findIndex(r => r.source !== 'reproduction'),1),
    m => m.files.pop(),
    m => m.scenarios.reverse(),
  ]) {
    const changed = structuredClone(player)
    change(changed)
    assert.throws(() => compareSyrtis(changed,kit))
  }
})

test('T555 restricts launch requests and rejects a mixed inventory or extra launch file', () => {
  const kit = libraryCatalog()
  const {additional} = read('T534/default').inputs
  const player = {scenarios:kit.scenarios,files:[...kit.files,...additional.map(path => ({path}))]}
  const expected = {generated:6433,bytes:2739612706,runtime:191,additional}
  assert.deepEqual(compareSyrtis(player,kit),expected)
  for (const [variant,fixture] of [['default','T531'],['sixseed','T541'],['eight','T548']]) {
    assert.deepEqual(syrtisCase(syrtis114Pins.player,variant),{pins:syrtis114Pins,fixture})
  }
  assert.throws(() => syrtisCase(syrtisPins.player,'eight'))
  assert.throws(() => syrtisCase(syrtis114Pins.player,'norush'))
  assert.throws(() => syrtisCase(syrtis114Pins.independent,'default'))
  assert.throws(() => syrtisCase(syrtis114Pins.player,'toString'))
  assert.throws(() => compareSyrtis(player,{...kit,revision:'reproduction-sim-108-syrtis'}))
  assert.throws(() => compareSyrtis({...player,files:player.files.concat({path:'extra'})},kit))
  for (const {id} of threeFields) {
    const altered = structuredClone(player)
    altered.files.find(r => r.path.endsWith('/'+id+'.scmap')).sha256 = '0'.repeat(64)
    assert.throws(() => compareSyrtis(altered,kit))
  }
})

test('T534 locates the first missing state or check and rejects changed orders or results', () => {
  const baseline = {
    live:{ states:'0 a\n1 b\n', digests:'0 c\n50 d\n', result:{players:[{army:1,result:'victory 10'}],lastBeat:1} },
    stream:{ records:[{name:'SetCommandSource'}, {name:'Advance',source:0,delta:1}],
      counts:{SetCommandSource:1,Advance:1,VerifyChecksum:1},
      reports:[{beat:0,source:0,digest:'c',priorAdvances:0}] }
  }
  const altered = structuredClone(baseline)
  altered.live.states = '0 a\n'
  altered.live.digests = '0 c\n50 e\n'
  const clocks = compareSyrtisWriters(baseline,altered)
  assert.deepEqual([clocks.states.firstTick,clocks.checks.firstTick],[1,50])
  for (const change of [
    q => q.stream.records[1].delta++,
    q => q.stream.counts.IssueCommand = 1,
    q => q.stream.reports[0].source++,
    q => q.stream.reports[0].digest = 'd',
    q => q.live.result.players[0].result = 'defeat -10',
    q => q.live.result.lastBeat++,
  ]) {
    const q = structuredClone(baseline)
    change(q)
    assert.throws(() => compareSyrtisWriters(baseline,q))
  }
})

for (const [variant, advances, moved, firstBeat, firstByte, models] of [
  ['default',[6267,6268],96,50,3999,54], ['norush',[6643,6641],108,150,4666,56],
]) {
  test('T534 ' + variant + ' reconciles both writers and every playback with T531', () => {
    const {reference,readers:{refSelf}} = read('T531/' + variant)
    const {writers,readers,inputs,comparison,native} = read('T534/' + variant)
    assert.deepEqual([inputs.generated,inputs.bytes,inputs.runtime,inputs.additional.length],[6418,2729275552,191,14])
    for (const [field,count] of [['states',reference.serverStates],['checks',reference.serverChecks]]) {
      assert.deepEqual(comparison[field],{production:count,independent:count,differences:0,firstTick:null})
    }
    assert.deepEqual(native,{header:reference.rawHeaderBytes,headerSHA256:reference.rawHeaderSHA256,firstByte})
    assert.deepEqual(comparison.advances,advances)
    const rows = comparison.reportPlacement
    assert.deepEqual([rows.length,rows[0].beat],[moved,firstBeat])
    let last = -1
    for (const {beat,player,independent} of rows) {
      assert(beat > last && beat % 50 === 0 && beat <= reference.end)
      assert(player !== independent && Math.min(player,independent) >= beat)
      assert(player <= advances[0] && independent <= advances[1])
      last = beat
    }
    assert.notEqual(writers.player.capture.sha256,writers.independent.capture.sha256)
    assert.equal(Object.keys(readers).length,4)
    for (const [i,source] of profiles.entries()) {
      const w = writers[source]
      assert.deepEqual([w.status,w.mounts,w.manifestSha256,w.matchSha256],[0,11,syrtisPins[source],reference.matchSHA256])
      assert.match(w.capture.sha256,digest)
      assert.equal(w.capture.bytes,native.header + 4 + 7 * advances[i] + 23 * reference.stored)
      const {states,samples,winner,lastBeat,commands,built,extraAdvances} = w.verified
      assert.deepEqual([states,samples,winner,lastBeat,commands,built,extraAdvances],
        [reference.end+1,reference.stored,2,reference.end,0,variant === 'default' ? [409,109] : [426,114],advances[i]-states])
      for (const target of profiles) {
        const r = readers[source+'-to-'+target]
        assert.deepEqual([r.status,r.mounts,r.sourceManifest,r.targetManifest,r.registry.registrations],
          [0,11,syrtisPins[source],syrtisPins[target],5334])
        assert.deepEqual([r.replayStates,r.replaySamples,r.access.models],[states+2,samples,models])
        assert.deepEqual(r.outcomes.players,refSelf.sync.players)
        assert.equal(r.outcomes.lastBeat,lastBeat)
        assert.deepEqual(r.diagnostic,refSelf.verification)
        for (const role of ['server','reader']) assert.deepEqual(r.logs[role],{otherWarning:7,preferences:1})
        for (const [file,key] of [['state.txt','state'],['checks.txt','check'],['sync.bin','sync'],
          ['lanes.csv','lanes'],['blueprint.txt','registry']]) {
          assert.equal(r.trace[file].sha256,refSelf[key+'SHA256'])
        }
      }
    }
  })
}
