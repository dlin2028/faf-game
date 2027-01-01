import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases,generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'
import { activateRear } from '../tools/differential/rear.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T640/'+name+'.tsv',import.meta.url))
const number=word=>['-','true','false'].includes(word)?word:Buffer.from(word,'hex').readFloatBE()
function event({tick,kind,args,bits}){
  const fields=args==='-'?[]:args.split(',')
  if (bits!=='-') fields.push(...bits.split(' ').map(number))
  return {tick,marker:[kind,...fields].join('|')}
}

for (const [pair,tower,counts,differences] of [
  ['rear-640',160,[2270,217,1751,107],[80,3,1,1,30,15,1]],
  ['rear-640b',183,[2191,176,1446,84],[110,0,1,1,5,0,1]]
]){
  const [entries,common,markers,poses]=counts
  const byPair=name=>rows(name).filter(r=>r.pair===pair)
  const jobs=familyCases('rear').filter(t=>t.id.startsWith(pair+'-'))
  const [ordinary,probe]=jobs.map(t=>generate(t).job)
  const observed=byPair('observations')
  const trace=observed.map(event),clean=commonEvents(probe,trace)
  const result=compareEvents(probe,trace,trace)
  const earlier=rows('earlier').filter(r=>r.id===probe.id)
  const prior=trace.slice()
  for(const row of earlier){
    const i=+row.ordinal-1,r=observed[i]
    assert.deepEqual([row.tick,row.kind,r.ordinal],[r.tick,r.kind,row.ordinal])
    prior[i]=event({...r,bits:row.observed})
  }
  const before=compareEvents(probe,trace,prior)

  test('T640 tower on '+tower+' pairs identical ordinary gameplay with the observed launches',()=>{
    const refs=rows('reference').filter(r=>r.id.startsWith(pair+'-'))
    assert.deepEqual([jobs.length,clean.length,trace.length],[2,common,markers])
    assert.equal(commonDifference(probe,clean,trace),null)
    assert.equal(compareEvents(ordinary,clean,clean).different,0)
    for(const [i,job]of [ordinary,probe].entries()){
      const r=refs[i]
      assert.deepEqual([job.id,job.digest,job.cap,job.field],[r.id,r.scriptSHA256,+r.cap,'beach'])
      assert.deepEqual([+r.seed,+r.state,+r.views,+r.checks,+r.stored,+r.entries,+r.markers,+r.common],
        [9821,253,253,6,6,entries,i?markers:common,common])
      const arms=rows('arms').filter(t=>t.id===job.id)
      assert.deepEqual(arms.map(t=>t.arm),['stable','lug','ordered'])
      for(const [k,a] of arms.entries()){
        assert.deepEqual([a.scriptSHA256,a.replaySHA256,a.eventsSHA256===r.eventsSHA256],
          [job.digest,r.replaySHA256,k>0||i===0])
        assert.deepEqual(['live','stateUnequal','checksUnequal','viewsUnequal','entriesUnequal','native']
          .map(key=>+a[key]),k?[1,0,0,0,0,0]:tower===160?[0,30,1,30,30,1]:[0,5,0,5,10,0])
      }
    }
    assert.deepEqual([result.different,result.rear.shots.length,result.rear.bodies.length],[0,8,poses])
    assert.deepEqual(result.rear.shots.map(t=>[t.serial,t.tick,t.entity,t.weapon,t.selector,t.target,t.projectile]),
      byPair('launch').map(r=>[+r.n,+r.tick,r.owner,+r.index,r.selector,r.target,r.entity]))
    assert.deepEqual(byPair('launch').filter(t=>t.sim125Mismatch==='1').map(t=>[t.consumer,t.shipSlot,t.tick]),
      tower===160?[['aim-point','44','194']]:[['exit','44','187']])
    for(const launch of byPair('launch')){
      const at=i=>observed[+i-1]
      const birth=at(launch.shot),aim=at(launch.aimRead)
      assert.deepEqual([birth.kind,birth.tick,birth.args,birth.bits],
        ['birth',launch.tick,launch.n+','+launch.entity,launch.birthXYZ_WXYZ+' '+launch.velocityAtReturn])
      assert.equal(aim.bits,launch.targetBody+' '+launch.targetPoint)
    }
  })

  test('T640 tower on '+tower+' retains the first unequal parent and operation sequence',()=>{
    assert.equal(before.different,earlier.length)
    assert.deepEqual(['point','aim','muzzle','birth','flight','goal','contact'].map(k=>before.byStage[k].different),
      differences)
    const {tick,stage,row,field,id,slot,input}=before.first
    assert.deepEqual([tick,stage,row,field,id,slot],[184,'point',tower===160?378:61,'y','urs0201',7])
    assert.deepEqual(input.clock.slice(0,3),[Math.fround(6.8),-2,7])
    const points=byPair('stages')
    assert.equal(points.length,poses*10)
    for(const p of points){
      const read=observed[+p.ord-1]
      assert.deepEqual([read.kind,read.args,read.bits],['point',p.n+','+p.slot,p.observedXYZForward])
    }
    const units=[]
    activateRear(probe,before,(id,mechanic,stage,scope,counts)=>units.push({id,stage,counts}))
    for(const id of ['urs0201','ueb2109']){
      const rows=units.find(r=>r.id===id&&r.stage==='birth').counts
      assert.deepEqual([rows.rows,rows.different],[4,+((tower===160)===(id==='ueb2109'))])
    }
    assert.throws(()=>generate({...jobs[0],probe:true}))
    const idx=observed.findIndex(r=>r.kind==='launch'&&r.args.includes('Muzzle_Back'))
    const swapped=trace.with(idx,{...trace[idx],marker:trace[idx].marker.replace('Muzzle_Back','Muzzle_Front')})
    assert.equal(compareEvents(probe,trace,swapped).first.field,'selector')
    for(const k of ['bind','aim','clock','birth','point']){
      const index=observed.findIndex(r=>r.kind===k)
      const short=trace.toSpliced(index,1)
      assert(compareEvents(probe,trace,short).different>0)
      if (k!=='clock') assert.throws(()=>compareEvents(probe,short,trace))
    }
  })
}

test('T640 counts known contacts separately from projectiles without an observed impact',()=>{
  const launches=rows('launch'),contacts=rows('contacts'),flight=rows('flight')
  assert.deepEqual([launches.length,contacts.length,flight.length],[16,16,243])
  assert.deepEqual(contacts.map(r=>[r.pair,r.n,r.entity,r.birthTick]),launches.map(r=>[r.pair,r.n,r.entity,r.tick]))
  assert.equal(contacts.filter(t=>t.kind!=='-').length,12)
  assert.equal(flight.filter(t=>t.matchingShipSlot!=='-').length,183)
  assert.equal(flight.filter(t=>t.mismatch==='1').length,3)
})
