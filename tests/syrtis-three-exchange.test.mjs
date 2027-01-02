import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { diagnosePlayback } from '../tools/evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import { syrtis114Pins, syrtis116Pins, syrtis132Pins, threeFields, sevenFields } from '../tools/neroxis-field.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'
import { screenSyrtis, syrtisCase } from '../tools/syrtis-exchange.mjs'

const file = path => new URL('../spec/reference/fixtures/'+path,import.meta.url)
const read = path => JSON.parse(readFileSync(file(path+'.json')))
const prior = read('T534/default')
const profiles = ['player','independent']
// Native recording identities in writer order, before the extended screening pass.
const original = {
  default:['0d902ca5dab917e5627451396b946b7f316a9678b0b618b3e8f9496b09477e0b',
    '0d9d86aec4192a76d5f4b79fb49eef98c93df76c73ce62960ea738e47bd55b58'],
  sixseed:['29057356a08d3e5b91c91f78d33b7c5fe96e8c6863670abc1a3009f6f120288e',
    '9b633eb296b8307d6083fcc7da1ebcd1bc3322b0f94b62caabd09f2a81d427c0'],
  eight:['41ca7519f511ed3f33748240534f1e15a81c1dfce3dddec80026f8799eb5d175',
    '4bd57f18e86587d114ad97132e0fd251b5301bc938c60852caa581145eb96d71']
}
const updated = {
  default:['2a0bc51f3a0a88a9b08894c50e43b0a05a42db92d24a55fc0904dc3593c519f4',
    '8f6699b2509d0ff24d94dbeae58431bdfdc98ec4b7dc6f3836a6af91f3ddfe85'],
  sixseed:['f9cb15ec58244e9e188bb534738fac05d3a1a8989edb1f206bf9a31e0cc6acb1',
    '11ffef5c2ca57596481b4759c4cdb8b7b2a77ad6a7223d8ee7d0c67a8ac94dab'],
  eight:['94d2ed865be775ec9c63cf3d622ee5b618e71095a8fdfed3b31ff46f009f0f3d',
    'c9d515f0c1392627354bca7e0c4788eb5ed017547415a41b094b2bc7d934c260']
}
const sim132 = {
  default:['e545a565da5e02f9626f80c5155d16f3123b5c84916614f002125f16dddec433',
    '0a3dce9619291320524a231abd75d46d7b60721686b01984459c7c20a893587a'],
  sixseed:['2dfdebf606f2e6c22e49aa7c38daf0cdde84c1d6f9640bae26d117a563e1b409',
    '913229cbe576d8093ad2737c7b4e171554cfa7cace18ab3e04414ebaf2272ff2'],
  eight:['9a68a4f1ac0acfb156c5a7536e12bad04fe33b4323295e43b30f85c2e7bb42a9',
    'ac3a7c565ff886a2ba783f8e13583ff4df0d47fbf9d393e4ad03024c4cbdd95e']
}
const scenarios = [
  {id:duel.id,title:duel.title,slots:duel.starts.length,scenarioFile:duel.expected.scenarioFile}, ...threeFields
]
const traces = {'state.txt':'state','checks.txt':'check','sync.bin':'sync','lanes.csv':'lanes','blueprint.txt':'registry'}

function lanes(path,reference,reader) {
  const rows = table(file(path+'-live.tsv'))
  const states = rows.map(r => r.beat+' '+r.reference_state+'\r\n').join('')
  const digests = rows.filter(r => r.reference_check !== '-').map(r => r.beat+' '+r.reference_check+'\r\n').join('')
  assert.deepEqual([sha256(states),sha256(digests)],[reference.stateSHA256,reference.checkSHA256])
  const tail = reader.shutdown
  assert.deepEqual(tail.map(r => r.beat),[rows.length,rows.length+1])
  const playback = {
    states:states + tail.map(r => r.beat+' '+r.state+'\r\n').join(''),
    digests:digests + tail.filter(r => r.check).map(r => r.beat+' '+r.check+'\r\n').join('')
  }
  assert.deepEqual([sha256(playback.states),sha256(playback.digests)],[reader.stateSHA256,reader.checkSHA256])
  return [{states,digests,result:{beats:rows.length,ended:true}},playback]
}

function timing({writers,comparison,native},reference,moved,firstBeat) {
  const [left,right] = profiles.map(side => writers[side].live.reports)
  const changed = []
  for (const [i,row] of left.entries()) {
    const player = row.priorAdvances, independent = right[i].priorAdvances
    if (player !== independent) changed.push({beat:row.beat,player,independent})
  }
  assert.deepEqual(comparison.reportPlacement,changed)
  const first = changed[0]
  assert.deepEqual([changed.length,first.beat],[moved,firstBeat])
  // Source selection occupies four bytes, each advance seven and each prior check 23.
  const firstByte = reference.rawHeaderBytes + 4 + 7*Math.min(first.player,first.independent) + 23*(first.beat/50)
  assert.deepEqual(native,{header:reference.rawHeaderBytes,headerSHA256:reference.rawHeaderSHA256,firstByte})
}

const exchanges = [
  {set:'T555',pins:syrtis114Pins,captures:original,bytes:2739612706,
    times:[[[6268,6268],95,250],[[13340,13340],240,200],[[16900,16900],309,150]]},
  {set:'T581',pins:syrtis116Pins,captures:updated,bytes:2739622058,
    times:[[[6266,6269],96,150],[[13340,13340],182,150],[[16900,16900],278,150]]},
  {set:'T782',pins:syrtis132Pins,captures:sim132,bytes:2759423934,
    times:[[[6268,6268],87,150],[[13340,13340],193,150],[[16900,16900],226,150]]}
]

for (const {set,pins,captures,bytes,times} of exchanges) {
  for (const [variant,fixture,index,end,models,content] of [
    ['default','T531',0,6255,54,76],
    ['sixseed','T541',1,13339,165,245],
    ['eight','T548',2,16899,228,336]
  ]) {
    const [advances,moved,firstBeat] = times[index]
    test(set+' '+variant+' verifies both writers and all four reads against '+fixture, () => {
      const path = fixture+'/'+variant
      const {reference,field,readers:{refSelf}} = read(path)
      const receipt = read(set+'/'+variant)
      const {writers,readers,inputs,comparison,native} = receipt
      const installed = pins === syrtis132Pins ? [scenarios[0], ...sevenFields] : scenarios
      const {request} = rosterPlan({scenarios:installed},variant)
      const beats = end+1, samples = Math.ceil(beats/50), extra = variant === 'eight' ? 1 : 0
      assert.equal(receipt.variant,variant)
      assert.deepEqual(syrtisCase(pins.player,variant),{pins,fixture})
      assert.deepEqual(inputs,{generated:pins === syrtis132Pins ? 6461 : 6433,bytes,runtime:191,additional:prior.inputs.additional})
      assert.deepEqual([field,request.map,request.scenarioFile],[threeFields[index].id,'/maps/'+field+'/'+field+'.scmap',threeFields[index].scenarioFile])
      assert.deepEqual([request.matchSha256,request.seed],[reference.matchSHA256,reference.seed])
      const seats = list => list.map(({army,name,team}) => [army,name,team])
      assert.deepEqual(seats(request.players),seats(reference.players))
      assert.deepEqual([reference.end,reference.serverStates,reference.serverChecks,reference.stored],[end,beats,samples,samples])
      const equal = n => ({production:n,independent:n,differences:0,firstTick:null})
      assert.deepEqual([comparison.states,comparison.checks,comparison.advances],[equal(beats),equal(samples),advances])
      const [live,playback] = lanes(path,reference,refSelf)
      assert.deepEqual(refSelf.shutdown.filter(r => r.check).map(r => r.beat),extra ? [16900] : [])
      assert.deepEqual(Object.keys(writers),profiles)
      assert.equal(Object.keys(readers).length,4)
      for (const [i,source] of profiles.entries()) {
        const w = writers[source], count = advances[i]
        const {reports,stateSHA256,checkSHA256} = w.live
        assert.deepEqual([w.status,w.mounts,w.manifestSha256,w.matchSha256],[0,11,pins[source],request.matchSha256])
        assert.deepEqual([stateSHA256,checkSHA256],[reference.stateSHA256,reference.checkSHA256])
        assert.deepEqual(w.capture,{bytes:native.header+4+7*count+23*samples,sha256:captures[variant][i]})
        const diagnostic = diagnosePlayback(live,playback,{reports})
        assert.deepEqual(diagnostic,refSelf.verification)
        assert.deepEqual([reports.length,diagnostic.reports.covered],[samples,samples])
        assert(reports.every((r,j) => r.source === 0 && r.beat === 50*j && r.priorAdvances < count &&
          (!j || r.priorAdvances >= reports[j-1].priorAdvances)))
        assert.deepEqual(w.verified,{beats,lastBeat:end,winner:2,built:reference.players.map(p => p.built),
          advances:count,commands:0,extraAdvances:count-beats,samples,states:beats,
          sameBeatReports:reports.filter(r => r.beat === r.priorAdvances).length})
        for (const target of profiles) {
          const r = readers[source+'-to-'+target]
          assert.deepEqual([r.status,r.mounts,r.sourceManifest,r.targetManifest,r.replaySHA256],
            [0,11,pins[source],pins[target],w.capture.sha256])
          assert.deepEqual([r.replayStates,r.replaySamples,r.registry.registrations],[beats+2,samples+extra,5334])
          assert.deepEqual([r.access.models,r.access.content],[models,content])
          assert.deepEqual(r.access.packages,prior.readers['player-to-player'].access.packages)
          assert.equal(r.access.generation,prior.readers['player-to-player'].access.generation)
          assert.deepEqual(r.logs,{server:reference.faults,reader:refSelf.faults})
          assert.deepEqual(r.diagnostic,diagnostic)
          assert.deepEqual(r.outcomes,{lastBeat:end,readerBeats:beats+2,frames:beats+2,
            syncBytes:refSelf.sync.syncBytes,players:refSelf.sync.players})
          assert.deepEqual(r.trace,readers['player-to-player'].trace)
          assert.equal(r.trace['sync.bin'].bytes,r.outcomes.syncBytes + 8*r.outcomes.frames)
          for (const [name,key] of Object.entries(traces)) assert.equal(r.trace[name].sha256,refSelf[key+'SHA256'])
          assert.deepEqual([r.trace['state.txt'].bytes,r.trace['checks.txt'].bytes],[playback.states.length,playback.digests.length])
        }
      }
      timing(receipt,reference,moved,firstBeat)
    })
  }

  test(set+' screening rejects an incomplete writer, failed read or swapped recording', () => {
    const expected = read(set+'/default')
    const raw = structuredClone(expected)
    for (const w of Object.values(raw.writers)) {
      w.server = {status:w.status}
      w.serverMounts = {count:w.mounts}
      w.identity = {manifestSha256:w.manifestSha256,matchSha256:w.matchSha256,replaySha256:w.capture.sha256}
    }
    for (const r of Object.values(raw.readers)) {
      const {sourceManifest,targetManifest,replayStates,replaySamples} = r
      r.reader = {status:r.status}
      r.mounts = Array(r.mounts)
      r.passed = true
      r.verified = {sourceManifest,targetManifest,replayStates,replaySamples}
    }
    assert.deepEqual(screenSyrtis(raw),expected)
    for (const change of [
      r => r.writers.independent.live.reports.pop(),
      r => r.writers.player.identity.replaySha256 = r.writers.independent.capture.sha256,
      r => r.readers['independent-to-player'].passed = false,
      r => r.readers['player-to-independent'].replaySHA256 = r.writers.independent.capture.sha256,
    ]) {
      const altered = structuredClone(raw)
      change(altered)
      assert.throws(() => screenSyrtis(altered))
    }
  })
}

test('T782 distinguishes report placement from a wrong digest or issuing seat', () => {
  const fixture = read('T531/default')
  const {reference, readers:{refSelf}} = fixture
  const [live, playback] = lanes('T531/default', reference, refSelf)
  const {writers, comparison} = read('T782/default')
  const {beat} = comparison.reportPlacement[0]
  const probe = (edit) => {
    const reports = structuredClone(writers.independent.live.reports)
    edit(reports.find(r => r.beat === beat))
    return diagnosePlayback(live, playback, {reports}).reports
  }
  const baseline = probe(() => {})
  assert.equal(baseline.covered, 126)
  const changed = probe(r => { r.digest = (r.digest[0] === '1' ? '0' : '1') + r.digest.slice(1) })
  const wrong = probe(r => { r.source = 1 })
  assert.deepEqual(changed.different, [beat])
  assert.deepEqual(wrong.wrongSource, [beat])
  assert.deepEqual([changed.covered, wrong.covered], [125, 125])
})
