import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from './helpers/weapon-models.mjs'
import { readerEdition } from '../tools/compare-replay.mjs'
import { edition } from '../tools/replay/selection.mjs'
import { arsenicProfile } from '../tools/evidence.mjs'

const pins=arsenicProfile('sim-107').pins

test('T506 admits the independent reader without changing production selection',()=>{
  assert.deepEqual(readerEdition(pins.independent),{build:'sim-107',launcher:'Independent'})
  assert.deepEqual(readerEdition(pins.production),{build:'sim-107',launcher:'Local'})
  assert.throws(()=>edition(pins.independent),/manifest/i)
  for(const hash of [pins.independent.toUpperCase(),pins.independent.slice(1),
    arsenicProfile('sim-106').pins.independent,'0'.repeat(64),null]) {
    assert.throws(()=>readerEdition(hash),/manifest/i)
  }
})

test('T506 reads both native writers with the recorded move and self-destruct order',()=>{
  const pairs=table('L39/pairs')
  const byGame=Map.groupBy(table('T505/orders'),r=>r.article)
  assert.deepEqual([...byGame.keys()],pairs.map(r=>r.article))
  assert.equal(pairs.length,6)
  for(const pair of pairs){
    const rows=byGame.get(pair.article)
    assert.deepEqual(rows.map(r=>r.writer),['host','guest'])
    for(const r of rows){
      assert.equal(r.file,pair[r.writer+'Sha256'])
      assert.equal(r.commands,pair.commandSha256)
      for(const key of ['move','toggle','end','reports','later'])assert.equal(r[key],pair[key])
      assert.deepEqual([+r.orders,+r.sources,+r.states,+r.checks],[1,2,+r.end+3,Math.floor(r.end/50)+1])
      assert.equal(+r.reports,2*r.checks)
      assert.equal(+r.reports-r.later,+pair.sameBeat)
      assert.deepEqual([+r.defeat,+r.victory],[r.end-82,r.end-30])
    }
    for(const k of ['stateSHA256','checksSHA256','syncSHA256','lanesSHA256']){
      assert(rows.every(r=>/^[a-f0-9]{64}$/.test(r[k])))
      assert.equal(rows[0][k],rows[1][k])
    }
  }
})

test('T506 distinguishes the historical Relay Plain result from agreement between new readers',()=>{
  const rows=table('T505/relay')
  assert.deepEqual(rows.map(r=>r.edition),['32','34','100','106','107','107'])
  assert.deepEqual(rows.slice(-2).map(r=>r.manifest),[pins.production,pins.independent])
  for(const r of rows){
    assert.deepEqual(readerEdition(r.manifest),{build:'sim-'+r.edition,launcher:r.reader})
    assert.equal(r.file,'18a12b2b4cf8efb8453738cfd3eec5731343d0299f834a3d7d9f96ebb5de10e1')
    assert.equal(r.commands,'2fb27ac9e4fa8ebf4e24b6b3b8ad7e6b91164c7b8d7a11749154f74c3728690b')
    assert.deepEqual([+r.orders,+r.sources,+r.checks],[0,1,48])
    const original=+r.edition<=34
    assert.deepEqual([+r.states,+r.matched,+r.different],original?[2386,48,0]:[2390,2,46])
    assert.deepEqual([r.firstState,r.firstCheck,r.end,r.defeat,r.victory],
      original?['-','-','2383','2301','2353']:['62','100','-','-','-'])
    for(const k of ['stateSHA256','checksSHA256']){
      assert.equal(r[k],rows[original?0:2][k])
      assert.notEqual(rows[0][k],rows[2][k])
    }
  }
})

test('T513 preserves all twelve L39 playback results and the older incompatible skirmish',()=>{
  const pair=arsenicProfile('sim-108').pins
  assert.throws(()=>edition(pair.independent),/manifest/i)
  assert.deepEqual(table('T513/orders'),table('T505/orders'))
  const earlier=table('T505/relay').slice(-2)
  const current=table('T513/relay')
  assert.deepEqual(current.map(r=>r.manifest),[pair.production,pair.independent])
  assert.deepEqual(current.map(r=>r.reader),['Player','Independent'])
  for(const [i,r] of current.entries()){
    assert.deepEqual(readerEdition(r.manifest),{build:'sim-108',launcher:r.reader})
    assert.deepEqual(r,{...earlier[i],edition:'108',manifest:r.manifest,reader:r.reader})
  }
})

test('T513 reads the current desktop skirmish with the same results and 50 scheduled checks',()=>{
  const pair=arsenicProfile('sim-108').pins
  const rows=table('T513/skirmish')
  assert.equal(rows.length,1)
  const [r]=rows
  assert.deepEqual([r.writer,r.reader],[pair.production,pair.independent])
  assert.equal(r.replay,'0f810de408aa9cd619fa2e90bf4ff99df8f0d3243f14756f02565c99bceda34b')
  assert.deepEqual([+r.seed,+r.orders,+r.sources,+r.advances,+r.records],[10393,0,1,2491,2550])
  assert.deepEqual([+r.end,+r.live,+r.states,+r.checks,+r.stored],[2487,2488,2490,50,50])
  assert.deepEqual([+r.defeated,+r.defeat,+r.winner,+r.victory],[1,2405,2,2457])
  const earlier=table('T505/relay')[0]
  for(const k of ['end','defeat','victory'])assert.equal(r[k]-earlier[k],104)
  for(const k of ['header','commands','stateSHA256','checksSHA256','syncSHA256','lanesSHA256']){
    assert.match(r[k],/^[a-f0-9]{64}$/)
  }
  assert.deepEqual([+r.previousState,+r.previousCheck],[62,100])
  const historical=table('T513/relay')[0]
  assert.notEqual(r.checksSHA256,historical.checksSHA256)
  assert.equal(+r.rerunState,2388)
  assert.equal(+r.rerunCheck,50*historical.checks)
})
