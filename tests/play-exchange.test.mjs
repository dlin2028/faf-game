import assert from 'node:assert/strict'
import { table } from './helpers/weapon-models.mjs'
import { resolve } from 'node:path'
import test from 'node:test'
import { arsenicBuilds, arsenicPeer, arsenicProfile, validateArsenic } from '../tools/evidence.mjs'
import { compareInstallations, exchangeArgs } from '../tools/independent-exchange.mjs'
import { readerEdition } from '../tools/compare-replay.mjs'
import { edition } from '../tools/replay/selection.mjs'

const request = {
  map:'/maps/arsenic_ford.v0001/arsenic_ford.scmap',seed:4165,players:[{},{}],limit:28000,focus:-1,
  matchSha256:'daa06065414fd6aaef812d8542e5c1c14ea2728d3a676e7545393f69530a98b1'
}
const name = 'sim-106'
const {pins,bytes} = arsenicProfile(name)

test('T497 binds each writer to one opposite installation within the same edition',()=>{
  assert.equal(arsenicProfile('sim-103').pins,arsenicBuilds)
  assert.equal(pins.independent,'d4d462bb1abbc5ad8393d2b0ec435a99a28e70e62775fd0705a85796f747d544')
  assert.equal(pins.production,'65865841e4812e48cb51d03f9dcd047b7457e20c5be030985ce16f946e9a619b')
  assert.deepEqual(edition(pins.production),{build:name,launcher:'Local'})
  assert.equal(arsenicPeer(pins.independent),pins.production)
  assert.equal(arsenicPeer(pins.production),pins.independent)
  assert.throws(()=>arsenicPeer('1b92a452ac3308a2901865c2ea3e456f2ede009d9d95616f6ee354d175737dc8'),/Unknown/)
  const manifests = [...Object.values(pins),...Object.values(arsenicBuilds)]
  assert.equal(new Set(manifests).size,4)
  for (const source of manifests) for (const target of manifests) {
    if (target===arsenicPeer(source)) continue
    const writer = {...request,manifestSha256:source}
    const reader = {...request,manifestSha256:target}
    assert.throws(()=>validateArsenic(writer,{}, {request:reader,stdout:''},{}),/Arsenic Ford peer/)
  }
})

test('T497 accepts an explicit edition and retains the T482 default',()=>{
  const args = ['A16 P','A16 I','report']
  const paths = args.map(p=>resolve(p))
  assert.deepEqual(exchangeArgs(args),[...paths,'sim-103'])
  assert.deepEqual(exchangeArgs(['--edition',name,...args]),[...paths,name])
  for (const bad of ['sim-105','sim-106 Local','toString','__proto__',''])
    assert.throws(()=>exchangeArgs(['--edition',bad,...args]),/Unknown/)
  for (const invalid of [[],args.slice(1),[...args,'--edition'],['--edition',name,'a'],['--edition',name,'a','b','']])
    assert.throws(()=>exchangeArgs(invalid))
})

test('T497 fixed file counts do not admit a T482-sized build or mismatched runtime',()=>{
  assert.equal(bytes,2691127329)
  const scenarios = Array.from({length:61},(_,id)=>({id}))
  const files = Array.from({length:6575},(_,n)=>({
    path:String(n),bytes:n===0?bytes-6369:1,sha256:'c'.repeat(64),source:n<6370?'models':'engine'
  }))
  const p = {scenarios,files}
  const i = {scenarios,files:files.slice(0,6561).map((f,n)=>n<6370?{...f,source:'reproduction'}:{...f})}
  const result = compareInstallations(p,i,name)
  assert.deepEqual([result.generated,result.bytes,result.runtime,result.additional.length],[6370,bytes,191,14])
  assert.throws(()=>compareInstallations(p,i))
  for (const index of [0,6369,6370,6560]) {
    const changed = structuredClone(i)
    changed.files[index].sha256='a'.repeat(64)
    assert.throws(()=>compareInstallations(p,changed,name),{message:String(index)})
  }
})

for(const [set,build] of [['T497','sim-106'],['T505','sim-107'],['T513','sim-108']]){
  test(set+' verifies both writers and all four playback identities through shutdown',()=>{
    const {pins}=arsenicProfile(build)
    const pair={P:pins.production,I:pins.independent}
    const runs=table(set+'/games'), readers=table(set+'/playback')
    assert.deepEqual(runs.map(r=>r.writer),['P','I'])
    assert.deepEqual(readers.map(r=>r.writer+r.reader),['PP','PI','II','IP'])
    assert.equal(new Set(runs.map(r=>r.replaySHA256)).size,2)
    for(const key of ['stateSHA256','checksSHA256']){
      assert.equal(new Set(runs.map(r=>r[key])).size,1)
    }
    for(const key of ['stateSHA256','checksSHA256','syncSHA256','lanesSHA256']){
      assert(readers.every(r=>/^[a-f0-9]{64}$/.test(r[key])))
      assert.equal(new Set(readers.map(r=>r[key])).size,1)
    }
    for(const r of readers){
      const w=runs.find(x=>x.writer===r.writer)
      assert.equal(r.sourceManifest,pair[r.writer])
      assert.equal(r.targetManifest,pair[r.reader])
      assert.equal(w.manifestSHA256,r.sourceManifest)
      assert.equal(w.matchSHA256,request.matchSha256)
      assert.equal(w.replaySHA256,r.replaySHA256)
      for(const k of ['states','checks','stored','models','advances'])assert.equal(r[k],w[k])
      assert.deepEqual([w.status,w.peer],['passed','passed'])
      assert.deepEqual([+r.states,+r.checks,+r.stored,+r.commands,+r.lastBeat],[3664,74,74,0,3663])
      assert.deepEqual([+r.readerStates,+r.readerChecks,+r.victory,+r.defeat],[3666,74,3633,3581])
      assert.deepEqual([+r.registrations,+r.models,+r.generatedPaths],[5334,35,59])
    }
  })
}

for(const [set,next,launcher,expectedBytes,production,independent] of [
  ['T505','sim-107','Local',2691157649,
    '07599d82a5fa55c8ade645b2243be32c5e14758b6d8e0014b772606b567469fa',
    '2018112035d69d56f5f5df6f1f66972e2ebc643e2e49369cf6d38fcd0cfff9b7'],
  ['T513','sim-108','Player',2692023545,
    '5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854',
    '64d8ea2ab0db4dd231ad1680a49433f3f3532e33d637da60444d5fed57b85156']
]){
  test(set+' keeps the independent reader on its designated '+next+' play installation',()=>{
    const {pins:pair,bytes:size}=arsenicProfile(next)
    assert.equal(size,expectedBytes)
    assert.deepEqual(pair,{production,independent})
    assert.deepEqual(edition(pair.production),{build:next,launcher})
    assert.deepEqual(readerEdition(pair.independent),{build:next,launcher:'Independent'})
    assert.equal(arsenicPeer(pair.production),pair.independent)
    assert.equal(arsenicPeer(pair.independent),pair.production)
    assert.throws(()=>arsenicPeer('899897790bdadee520213f0035a265c0bdea81a26b65267b1349bc453196d7f9'),/Unknown/)
    const args=['A16 P','A16 I','report']
    assert.deepEqual(exchangeArgs(['--edition',next,...args]),[...args.map(p=>resolve(p)),next])
    for(const build of ['sim-103','sim-106','sim-107','sim-108']){
      if(build===next)continue
      const other=arsenicProfile(build).pins
      for(const source of Object.values(pair))for(const target of Object.values(other)){
        const writer={...request,manifestSha256:source}
        const reader={...request,manifestSha256:target}
        assert.throws(()=>validateArsenic(writer,{}, {request:reader,stdout:''},{}),/Arsenic Ford peer/)
      }
    }
  })
}
