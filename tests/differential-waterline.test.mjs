import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { sha256 } from '../tools/files.mjs'
import { table } from './helpers/weapon-models.mjs'

const ship=name=>table('T503/'+name)
const air=name=>table('T507/'+name)
const sum=(rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)
const ships=['navalLosses','navalLossesMore'].flatMap(k=>familyCases(k))
const aircraft=['airLosses','airGuard','airShells','airShellSearch'].flatMap(k=>familyCases(k))
const recorded=aircraft.filter(r=>r.prelude<=7)

for(const [family,rows,definitions] of [['T503',ship,ships],['T507–510',air,recorded]]){
  test(family+' regenerates both scripts of all sixteen recorded pairs',()=>{
    const native=new Map(rows('native').map(r=>[r.id,r]))
    const receipts=new Map(rows('identity').map(r=>[r.id,r]))
    assert.equal(definitions.length,32)
    assert.equal(native.size,32)
    for(const item of definitions){
      const {job,script}=generate(item)
      const n=native.get(item.id)
      assert(n,item.id)
      assert.equal(sha256(Buffer.from(script)),n.scriptSHA256)
      assert.equal(job.digest,n.scriptSHA256)
      assert.deepEqual([job.cap,n.writerStates,n.writerChecks,n.changedStates,n.changedChecks,n.wrong],
        [450,'451','10','0','0','0'])
      assert.equal(n.missing,item.id==='water503-395-7-urs0201-p'?'450':'-')
      const r=receipts.get(item.id)
      if(/^air-water-507-xea3204-/.test(item.id)){
        assert(!r)
      }else{
        assert.equal(r.recordingSHA256,n.nativeSHA256)
        assert.equal(r.scriptSHA256,n.scriptSHA256)
        receipts.delete(item.id)
      }
      native.delete(item.id)
    }
    assert.equal(receipts.size+native.size,0)
    const pairs=rows('paired')
    assert.equal(pairs.length,16)
    for(const pair of pairs){
      assert.deepEqual([+pair.cap,+pair.states,+pair.views,+pair.checks,pair.differences],[450,451,451,10,'-'])
    }
  })
}

test('T504 distinguishes query returns, diagnostic observations and unchanged branches',()=>{
  const reads=ship('union-reads')
  assert.equal(reads.length,64)
  assert.equal(reads.filter(t=>t.sameXYZ==='0').length,4)
  assert(reads.every(r=>r.derivedSide===r.sim106Side && r.matchedBranch==='1'))
  const byLayer=Map.groupBy(ship('trials'),t=>t.layer)
  for(const [key,n,read,point] of [
    ['sim106',32,4,34],['sim107',32,4,34],['slot2',2,0,4],['xyz',8,0,15],
    ['subset',32,0,0],['union',32,0,0]
  ]){
    const rows=byLayer.get(key)
    assert.deepEqual([rows.length,sum(rows,'live'),sum(rows,'readDiff'),sum(rows,'pointDiff')],[n,n,read,point])
    if(n===32){
      assert.equal(sum(rows,'reads'),2308)
      assert.equal(sum(rows,'ordered'),read===0?32:23)
    }
  }
  const kinds=Map.groupBy(ship('union-bindings'),t=>t.status)
  assert.deepEqual(['query-path','diagnostic-path','observed-no-difference','not-in-query-chain'].map(k=>kinds.get(k).length),
    [9,23,16,143])
  assert.equal(ship('union-chosen').length,32)
  assert.equal(ship('tested-bindings').length,26)
})

test('T508 guards an absent impact listener and preserves both T507 ordinary commands',()=>{
  const base=familyCases('airLosses'),guard=familyCases('airGuard')
  for(const t of air('guard')){
    const a=generate(base.find(o=>o.id===t.old)),b=generate(guard.find(o=>o.id===t.new))
    assert.equal(t.nextFaults,'1')
    assert.equal(+t.priorFaults,t.old.endsWith('-0-p')?3:1)
    if(t.new.endsWith('-a'))assert.equal(a.script,b.script)
    else{
      assert.notEqual(a.script,b.script)
      assert(b.script.includes("if type(impact)=='function' then"))
      assert.equal(b.script.match(/local impact=unit[.]OnImpact/g).length,1)
    }
  }
  assert.equal(familyCases('airShellSearch').length,22)
  assert.equal(aircraft.length-recorded.length,18)
  for(const change of [{seed:509},{field:'flat'},{unit:'uaa0101'},{id:'wrong'},{prelude:17}]){
    assert.throws(()=>generate({...guard[0],...change}))
  }
})

test('T509 and T510 restore the observed aircraft paths and isolate the final change at slot 15',()=>{
  const trials=air('trials')
  for(const layer of ['sim100','sim107']){
    const baseline=trials.filter(r=>r.layer===layer)
    assert.equal(baseline.length,28)
    assert.deepEqual(['live','ordered','nativeDiff','stateDiff','checkDiff','markerDiff'].map(k=>sum(baseline,k)),
      [10,10,130,4108,130,348])
  }
  const branches=air('branch-107')
  assert.equal(branches.length,10)
  assert.equal(branches.filter(b=>b.firstState==='-').length,1)
  for(const r of branches){
    assert.notEqual(r.side,r.priorSide)
    assert.equal(r.helper,r.side==='submerged'?'GetRandomInt':'GetRandomFloat')
    assert.notEqual(r.helper,r.priorHelper)
    if(r.firstState!=='-')assert(+r.tick<+r.firstState && +r.firstCheck===50)
  }
  const last=air('branch-shell12')
  assert.deepEqual(last.map(r=>[+r.slot,+r.tick,+r.unequalDraw,+r.value]),[[15,17,15,116]])
  const penultimate=trials.filter(r=>r.layer==='shell12')
  assert.deepEqual(penultimate.filter(r=>!+r.live).map(r=>r.case).sort(),['air-water-508-xea0002-7-a','air-water-508-xea0002-7-p'])
  const final=trials.filter(r=>['observed','small','wing'].includes(r.layer)||r.layer==='sim107'&&r.case.includes('xea3204'))
  const ids=new Set(air('identity').map(r=>r.id))
  assert.deepEqual(new Set(final.map(r=>r.case)),ids)
  assert.deepEqual(['live','ordered','nativeDiff','states','checks','entries','markers'].map(k=>sum(final,k)),
    [28,28,0,12628,280,96326,902])
})
