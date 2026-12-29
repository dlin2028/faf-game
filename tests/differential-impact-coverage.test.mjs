import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { generate, familyCases } from '../tools/differential/cases.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const names = ['impactPilot','impactXsa','impactUra']
const sources = ['pilot','xsa','ura']
const plan = names.flatMap(name=>familyCases(name))
const jobs = plan.map(x=>generate(x).job)
const digest = jobs=>hash('sha256', JSON.stringify(jobs.map(j=>[j.id,j.digest])))
const data = name=>table('T421/'+name)

test('T421 covers every prelude twice per model and preserves the T407 scripts',()=>{
  const old = ['airWaterPilot','airWaterScouts'].flatMap(n=>familyCases(n)).map(x=>generate(x).job)
  assert.equal(digest(old),'dddc661ddc57913daa4ed41987ea01ec191df6cfee969f75f28ce822bbadaf01')
  assert.equal(digest(jobs),'69c858fa10dbe06a0b4ef0b4b5b16bb41eef872d65dee17b08ce175763d929ba')
  assert.equal(new Set(jobs.map(j=>j.id)).size,68)
  for(const unit of ['xsa0304','ura0401'])for(let k=0;k<=16;k++){
    const pair=jobs.filter(j=>j.unit===unit && j.prelude===k)
    assert.deepEqual(pair.map(j=>j.probe),[false,true])
    for(const j of pair) {
      assert.equal(j.parents.length,unit==='xsa0304'?6:41)
      assert.deepEqual([j.at,j.x,j.y,j.z,j.heading,j.cap],[5,128,12.5,192,0,450])
    }
  }
  for(const change of [{unit:'xsa0303'},{field:'flat'},{seed:407},{id:'bad'},{probe:0},
      {prelude:-1},{prelude:17},{prelude:0.1}])assert.throws(()=>generate({...plan[0],...change}))
})

test('The screened T421 jobs bind the native recordings, scripts and intervention files',()=>{
  const mapping=new Map([['phase421','pilot'],['phase421a','xsa'],['phase421b','ura']])
  const index=data('index')
  assert.equal(index.length,30)
  for(const {phase,output,sha256} of index) {
    const dir=['coverage.tsv','providers.tsv','waits.tsv'].includes(output)?'':mapping.get(phase)+'/'
    const file=new URL('../spec/reference/fixtures/T421/'+dir+output,import.meta.url)
    assert.equal(hash('sha256',readFileSync(file,'utf8').replaceAll('\r\n','\n')),sha256)
  }
  const layers=Map.groupBy(data('layers'),r=>r.arm)
  for(const [pin,rows] of layers) {
    const files=rows.map(r=>[r.path,+r.bytes,r.sha256]).sort()
    assert.equal(hash('sha256',JSON.stringify(files)+'\n'),pin)
  }
  const results=data('sim-96')
  const ref=sources.flatMap(x=>data(x+'/native'))
  assert.equal(ref.length,68)
  for(const job of jobs){
    const recording=ref.find(r=>r.id===job.id)
    assert.equal(recording.scriptSHA256,job.digest)
    assert.equal(recording.nativeSHA256.length,64)
    const rows=results.filter(r=>r.id===job.id)
    assert.equal(rows.length,job.prelude<2?4:2)
    for(const row of rows){
      assert.equal(row.script,job.digest)
      assert.equal(row.native,recording.nativeSHA256)
      assert.equal(+row.missing,0)
      assert.equal(+row.reports,10)
      if(row.arm==='sim-96') assert.equal(row.layer,'-')
      else assert(layers.has(row.layer))
    }
  }
})

test('All measured aircraft paths compose from signed local XYZ and WXYZ without an action',()=>{
  let points=0
  for(const prefix of sources){
    const anchors=Map.groupBy(data(prefix+'/anchors'),r=>r.unit)
    for(const r of data(prefix+'/stages')){
      const rig=anchors.get(r.id.split('-')[3])
      const path=[]
      for(let slot=+r.slot;slot!==-1;){
        const a=rig.find(row=>+row.slot===slot)
        assert(a && +a.parent<slot)
        const [scale]=decode(a.scaleBits)
        const local=decode(a.restXYZ_WXYZ).map((x,i)=>i<3?Math.fround(x*scale):x)
        assert.deepEqual(local,decode(a.scaledXYZ_WXYZ))
        path.unshift(local)
        slot=+a.parent
      }
      const world=path.reduce((body,local)=>join(local,body),decode(r.bodyXYZ_WXYZ))
      assert.deepEqual(world,decode(r.composedRestXYZ_WXYZ))
      assert.deepEqual(world.slice(0,3),decode(r.worldXYZ))
      assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ))
      assert.equal(r.deathClock,'- - -')
      points++
    }
  }
  assert.equal(points,387)
  const waits=data('waits')
  assert.equal(waits.length,136)
  assert.equal(waits.filter(r=>r.derivedSide==='submerged').length,10)
  for(const row of waits)assert.equal(row.observedLifetimeDraw!=='-',row.derivedSide==='submerged')
  const coverage=data('coverage')
  assert.equal(coverage.length,47)
  const different=coverage.filter(r=>r.sameRestAndParent==='0')
  assert.equal(different.length,18)
  for(const r of different)assert(+r.timerCount + +r.parentCount > 0)
  assert.deepEqual(coverage.filter(r=>+r.timerCount + +r.parentCount + +r.incidentalCount===0)
    .map(r=>r.unit+'/'+r.slot),['ura0401/37','ura0401/38','ura0401/39','ura0401/40'])
})

test('The two diagnostic aircraft corrections separate state recovery from event recovery',()=>{
  const groups=Map.groupBy(data('sim-96'),r=>r.arm)
  for(const [arm,expected] of Object.entries({
    'sim-96':[68,40,26,6970,200,11512,200,0],
    exhaust05:[8,6,3,344,6,416,6,0],
    water304:[8,8,6,0,0,0,0,0],
    complete:[68,68,68,0,0,0,0,0]
  })){
    const trials=groups.get(arm)
    const sum=key=>trials.reduce((n,r)=>n+Number(r[key]),0)
    assert.deepEqual([trials.length,...['live','ordered','badStates','badChecks','badEntries','desyncs','strict'].map(sum)],expected)
  }
  const first=groups.get('sim-96').find(r=>r.id==='air-water-421-xsa0304-0-p')
  assert.deepEqual([first.firstEvent,first.stage,first.slot,first.firstState],['11','read','5','19'])
})
