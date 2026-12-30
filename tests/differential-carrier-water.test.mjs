import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { familyCases,generate } from '../tools/differential/cases.mjs'
import { commonEvents,describeProbe,waterline } from '../tools/differential/observations.mjs'

const pilot=familyCases('carrierPilot')
test('T444 carrier observers preserve the paired orders for all 34 losses',()=>{
  const ids=new Set()
  for(const [name,count,pin] of [
    ['carrierPilot',8,'7fe2ecda61afdd8c46a597f35cd52b6db687872d0b25aba7cb02d193e0927728'],
    ['carrierReverse',30,'ae38bad7b93fdb518b005da55bd1461a3fb9612b43a52a8f6e3a8dbac4dfda60'],
    ['carrierLand',30,'0049246e7d51749e05ecdcffec629f435a875953a77839982be92c9dee8858b7']
  ]){
    const plans=familyCases(name)
    assert.equal(plans.length,count)
    const jobs=plans.map(p=>generate(p).job)
    assert.equal(hash('sha256',JSON.stringify(jobs.map(j=>[j.id,j.digest]))),pin)
    for(let i=0;i<count;i+=2){
      const {id,digest,probe,...first}=jobs[i]
      const {id:watch,digest:other,probe:instrumented,...second}=jobs[i+1]
      assert.deepEqual([probe,instrumented],[false,true])
      assert.equal(watch,id.slice(0,-1)+'p')
      assert.notEqual(digest,other)
      assert.deepEqual(first,second)
      assert.equal(first.parents.length,18)
      assert.equal(first.carrierParents.length,first.carrier==='ura0104'?59:76)
      ids.add(first.carrier+'/'+first.prelude)
      const prior=[...familyCases('foldPilot'),...familyCases('foldTimers')]
        .find(p=>p.prelude===first.prelude&&!p.probe)
      const script=generate(prior).script.replaceAll('ura0104',first.carrier)
      assert.equal(script,generate(plans[i]).script)
    }
  }
  assert.equal(ids.size,34)
  for(const changes of [{carrier:'uea0104'},{unit:'uel0303'},{subject:'aircraft'},
    {field:'beach'},{seed:445},{prelude:17},{probe:true},{id:'carrier-444-ura0104-18-a'}])
    assert.throws(()=>generate({...pilot[0],...changes}))
})

test('T444 keeps the rider controls separate from a carrier water selection',()=>{
  const {job}=generate(pilot[1])
  const rows=[
    'kill|1|Air|112|25|204|1|12|7',
    'control|2|13|0|0|0|0|0|1',
    'random|12|GetRandomInt|0|58|27',
    'read|2|27|112|12.5|204|12',
    'pose|2|112|12|204|1|0|0|0|-|-|-',
    'flight|1|2|2|1|2|2.25|1.5|4.8333334922790527',
    ...[0,6,19,27].map(n=>'point|2|'+n+'|112|12.5|204|0|0|1'),
    'offset|2|0|0|0|12'
  ].map(marker=>({tick:'265',marker}))
  const describe=describeProbe(job,rows)
  assert.deepEqual(describe(1).path,[0,4,9,13])
  assert.equal(describe(1).entity,'2')
  assert.equal(describe(2).entity,'1')
  const read=describe(3)
  assert.equal(read.entity,'1')
  assert.deepEqual(read.input.path,[0,6,19,27])
  assert.equal(read.input.clocks[3],'2.25')
  assert.equal(commonEvents(job,rows).length,1)
  const other=structuredClone(rows)
  other[3].marker=other[3].marker.replace('12.5','11.5')
  const samples=waterline(job,rows,other).samples
  assert.equal(samples.length,1)
  assert.equal(samples[0].state,'different')
  other[2].marker=other[2].marker.replace('0|58|27','0|58|24')
  assert.equal(waterline(job,rows,other).samples[0].state,'unobserved')
})
