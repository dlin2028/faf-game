import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { arsenicBuilds, arsenicPeer, checkArsenicPlan, relayPair, validateArsenic } from '../tools/evidence.mjs'
import { compareInstallations, compareLiveRows } from '../tools/independent-exchange.mjs'
import { targetFor } from '../tools/transfer.mjs'

const data=name=>table(new URL('../spec/reference/fixtures/T482/'+name+'.tsv',import.meta.url))
const pins={P:arsenicBuilds.production,I:arsenicBuilds.independent}
const request={
  map:'/maps/arsenic_ford.v0001/arsenic_ford.scmap',seed:4165,players:[{},{}],limit:28000,focus:-1,
  matchSha256:'daa06065414fd6aaef812d8542e5c1c14ea2728d3a676e7545393f69530a98b1'
}

test('T482 admits only the two builds and the measured A16 plan',()=>{
  checkArsenicPlan(request)
  for(const [key,value] of Object.entries({map:'relay_plain',seed:4166,players:[{}],limit:28001,focus:0,matchSha256:'x'}))
    assert.throws(()=>checkArsenicPlan({...request,[key]:value}),/Arsenic Ford plan/)
  assert.equal(arsenicPeer(pins.P),pins.I)
  assert.equal(arsenicPeer(pins.I),pins.P)
  assert.throws(()=>arsenicPeer('0'.repeat(64)),/Unknown sim-103/)
  for(const id of Object.values(pins)){
    assert.throws(()=>relayPair(id),/Unknown local/)
    assert.throws(()=>targetFor(id),/Unknown installation/)
    const writer={...request,manifestSha256:id}
    assert.throws(()=>validateArsenic(writer,{}, {request:writer,stdout:''},{}),/Arsenic Ford peer/)
  }
})

test('T482 rejects a changed reconstruction even when the file counts are unchanged',()=>{
  const scenarios=Array.from({length:61},(_,id)=>({id}))
  const files=Array.from({length:6575},(_,n)=>({
    path:String(n),bytes:n===0?2690731057-6369:1,sha256:'a'.repeat(64),source:n<6370?'models':'engine'
  }))
  const p={scenarios,files}
  const i={scenarios,files:files.slice(0,6561).map((f,n)=>n<6370?{...f,source:'reproduction'}:{...f})}
  assert.equal(compareInstallations(p,i).generated,6370)
  for(const change of [{bytes:4},{sha256:'b'.repeat(64)},{path:'other'}]){
    const copy=structuredClone(i)
    Object.assign(copy.files[10],change)
    assert.throws(()=>compareInstallations(p,copy),{message:copy.files[10].path})
  }
})

test('The comparison reports the first unequal or missing tick on either side',()=>{
  assert.deepEqual(compareLiveRows('a\nb\nc','a\nx\nc',1),{production:3,independent:3,differences:1,firstTick:1})
  assert.deepEqual(compareLiveRows('a\nb','a\nb\nc',50),{production:2,independent:3,differences:1,firstTick:100})
  assert.deepEqual(compareLiveRows('a\nb','a',1),{production:2,independent:1,differences:1,firstTick:1})
  assert.equal(compareLiveRows('a\r\n','a',1).firstTick,null)
})

test('Both writers retain the first audit rejection and the fresh four-reader exchange',()=>{
  const games=data('games'),readers=data('playback')
  assert.deepEqual(games.map(r=>[r.attempt,r.writer,r.status,r.peer]),[
    ['1','P','passed','unopened'],['1','I','audit-rejected','unopened'],
    ['2','P','passed','passed'],['2','I','passed','passed']
  ])
  assert.equal(new Set(games.map(r=>r.replaySHA256)).size,4)
  for(const g of games){
    assert.equal(g.matchSHA256,request.matchSha256)
    assert.equal(g.manifestSHA256,pins[g.writer])
    assert.deepEqual([+g.states,+g.checks,+g.stored,+g.models],[3664,74,74,35])
    assert.equal(g.stateSHA256,games[0].stateSHA256)
    assert.equal(g.checksSHA256,games[0].checksSHA256)
  }
  assert.deepEqual(readers.map(r=>r.writer+r.reader),['PP','PI','II','IP'])
  for(const r of readers){
    const g=games.find(g=>g.attempt==='2' && g.writer===r.writer)
    assert.equal(r.replaySHA256,g.replaySHA256)
    assert.equal(r.sourceManifest,pins[r.writer])
    assert.equal(r.targetManifest,pins[r.reader])
    assert.equal(r.checksSHA256,g.checksSHA256)
    assert.equal(r.advances,g.advances)
    assert.deepEqual([+r.states,+r.lastBeat,+r.readerStates,+r.checks,+r.readerChecks,+r.stored,+r.commands],
      [3664,3663,3666,74,74,74,0])
    assert.deepEqual([+r.registrations,+r.generatedPaths,+r.models,+r.defeat,+r.victory],[5334,59,35,3581,3633])
    for(const key of ['stateSHA256','syncSHA256','lanesSHA256']){
      assert.match(r[key],/^[0-9a-f]{64}$/)
      assert.equal(r[key],readers[0][key])
    }
  }
})
