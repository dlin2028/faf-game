import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'
import test from 'node:test'
import { rosterGroupNames } from '../tools/neroxis-recheck.mjs'

function writers(set,name) {
  const path = new URL('../spec/reference/fixtures/'+set+'/'+name+'.json',import.meta.url)
  const record = JSON.parse(readFileSync(path))
  return [record.player.replay,record.reference.replay]
}

test('Neroxis groups keep both writers in the requested order',()=>{
  const [a,b] = writers('T531','default')
  const [c,d] = writers('T537','ffa')
  assert.deepEqual(rosterGroupNames([b,c,d,a]),['default-reference','ffa-player','ffa-reference','default-player'])
  assert.deepEqual(rosterGroupNames([a,b]),['default-player','default-reference'])
})

test('Neroxis groups reject a missing member, duplicate recording or unrecognized pin',()=>{
  const [a,b] = writers('T531','default')
  for(const list of [[],[a],[a,b,{...a}],[a,{...b,bytes:b.bytes+1}],[a,{...b,sha256:'0'.repeat(64)}]])
    assert.throws(()=>rosterGroupNames(list))
})

test('T698 reproduces four individual reads in two opposite writer orders',()=>{
  const rows=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const grouped=rows('T677','grouped')
  const prior=rows('T635','trial-readers').filter(t=>t.name==='default')
  assert.deepEqual(grouped.map(r=>[r.kit,+r.ordinal,r.source]),[
    ['player',1,'player'],['player',2,'reference'],
    ['independent',1,'reference'],['independent',2,'player']
  ])
  for(const r of grouped){
    const t=prior.find(p=>p.kit===r.kit&&p.source===r.source)
    assert.deepEqual([r.replay,r.manifest,r.stateSHA256,r.checksSHA256,r.lanesSHA256,r.syncSHA256,r.blueprintSHA256],
      [t.recording,t.manifest,t.states_sha256,t.checks_sha256,t.lanes_sha256,t.sync_sha256,t.registry_sha256])
    assert.deepEqual([+r.states,+r.checks,+r.stored,+r.desyncs],[6258,126,126,0])
  }
})
