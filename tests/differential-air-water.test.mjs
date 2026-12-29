import assert from 'node:assert/strict'
import test from 'node:test'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents, commonDifference} from '../tools/differential/compare.mjs'
import {activation} from '../tools/differential/report.mjs'

const pilot=familyCases('airWaterPilot')
const {job}=generate(pilot[1])
const tick=(t,marker)=>({tick:String(t),marker})
const launch=[tick(5,'spawn|1|xsa0303|Air|128|12.5|192|12|4'),tick(5,'completion|1|1'),
  tick(5,'kill|1|Air|128|12.5|192')]
const end=[tick(250,'gone|1'),tick(449,'end')]
const script=(y=12.125,kind='Water',prior=0)=>[
  ...launch,tick(9,'impact|1|'+kind+'|'+prior),tick(11,'stage|StartSinking|0|0'),
  tick(11,'stage|SinkDestructionEffects|0|0'),tick(11,'random|1|GetRandomInt|0|6|2'),
  tick(11,'read|1|2|128|'+y+'|192|1'),tick(11,'pose|1|128|12|192|1|0|0|0|-|-|-'),
  tick(11,'point|1|0|128|12|192|0|0|1'),tick(11,'point|1|2|128|'+y+'|192|0|0|1'),
  tick(11,'offset|1|0|0|0|1'),...end]

test('T407 generates a pilot and eight distinct paired scout counts with no advance before kill',()=>{
  const options=[...pilot,...familyCases('airWaterScouts')]
  assert.equal(new Set(options.map(o=>o.id)).size,18)
  for(const [i,c] of options.entries()) {
    const {job,script}=generate(c)
    assert.equal(job.prelude,Math.floor(i/2))
    assert.equal(job.probe,i%2===1)
    assert.deepEqual(job.parents,[-1,0,0,0,0,0,0])
    const start=script.indexOf("CreateUnit('xsa0303'"),at=script.indexOf('unit:Kill()')
    assert(start>0&&at>start&&!script.slice(start,at).includes('WaitTicks'))
    assert.equal(script.includes("mark('impact'"),job.probe)
    assert.equal(script.includes("mark('prelude'"),job.prelude>0)
  }
  for(const change of [{unit:'xsa0402'},{field:'slope'},{seed:0},{prelude:9},{prelude:2.5},{prelude:-1}])
    assert.throws(()=>generate({...pilot[0],...change}))
})

test('A numeric timer choice can cross the waterline without changing the observed layer',()=>{
  const left=script(),right=script(11.75)
  assert.equal(commonDifference(job,[...launch,...end],left),null)
  const r=compareEvents(job,left,right)
  assert.equal(r.first.field,'y')
  assert.equal(r.first.slot,2)
  assert.equal(r.first.tick,11)
  assert.equal(r.water.firstImpact.water,true)
  assert.equal(r.waterline.samples.length,1)
  assert.equal(r.waterline.samples[0].state,'different')
  assert.equal(r.reads['xsa0303/2'].different,1)
  assert.equal(r.points['xsa0303/0'].different,0)
  assert.equal(r.points['xsa0303/2'].different,1)
  for(const rows of [script(12,'Water',1),script(12,'Terrain')]){
    const events=compareEvents(job,rows,rows)
    assert.equal(events.water.firstImpact.water,false)
    assert(!activation({job,events}).some(r=>r.scope==='unguarded water impact'))
  }
})

test('Detect malformed reads and ineligible starting conditions on either provider',()=>{
  const data=script()
  for(const bad of [
    data.with(0,tick(5,'spawn|1|xsa0303|Water|128|12.5|192|12|4')),
    data.with(1,tick(5,'completion|1|0.9')),
    data.with(2,tick(5,'kill|1|Air|128|12|192')),
    data.with(3,tick(9,'impact|1|Water|2')),
    data.toSpliced(9,1),data.toSpliced(10,1),
    data.with(10,tick(11,'point|1|2|128|11|192|0|0|1'))
  ]){
    assert.throws(()=>compareEvents(job,bad,data))
    assert.throws(()=>compareEvents(job,data,bad))
  }
})
