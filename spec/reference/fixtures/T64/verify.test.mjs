import assert from 'node:assert/strict'
import {test} from 'node:test'
import {facing,load,verify} from './verify.mjs'

const evidence=load()

test('the observer preserves playback and brackets all 23 reported failures',()=>{
  assert.deepEqual(verify(evidence),{warnings:23,intervals:17,withContainment:10,withoutContainment:7})
  const shifted=evidence.windows.filter(w=>w.contained==='0')
  assert.equal(shifted.flatMap(w=>w.warnings.split(',')).length,10)
  const sameType=evidence.windows[3]
  assert.deepEqual([sameType.contained,sameType.possible_receivers,sameType.possible_partners],['1','2','2'])
})

test('a partial edge differs from a contained edge even with no gap',()=>{
  assert.equal(facing(6,6,6,0).containment,true)
  assert.deepEqual(facing(6,6,2,-6),{axis:'z',gap:0,span:4,containment:false})
  assert.deepEqual(facing(8,1,2,5),{axis:'z',gap:0.5,span:1,containment:true})
  assert.equal(facing(8,6,1,-7).containment,true)
  assert.equal(facing(6,6,6,6),null)
  assert.equal(facing(6,6,7,0),null)
})

for(const [name,edit] of [
  ['different observer',d=>d.observer+=' '],
  ['different recording',d=>d.readers[1].recording='0'.repeat(64)],
  ['other edition',d=>d.readers[0].edition='sim-29'],
  ['changed manifest',d=>d.readers[1].manifest=d.readers[1].match],
  ['observer skipped',d=>d.readers[1].overlay_reads='0'],
  ['changed result',d=>d.readers[1].result='18372'],
  ['changed sync bytes',d=>d.readers[1].sync=d.readers[1].lanes],
  ['missing reference',d=>d.comparisons.pop()],
  ['state mismatch',d=>d.comparisons.find(r=>r.reference==='plain' && r.stream==='state').changed='1'],
  ['missing shutdown state',d=>d.comparisons[0].added='1'],
  ['changed check',d=>d.comparisons[1].changed='1'],
  ['false server warning identity',d=>d.comparisons[2].changed='0'],
  ['hidden observer warning difference',d=>d.comparisons.at(-1).changed='1'],
  ['missing observation method',d=>d.sampling[0].missing='1'],
  ['duplicated handle',d=>d.sampling[0].duplicate='1'],
  ['gap in sampling',d=>d.sampling[0].missed='1'],
  ['omitted window',d=>d.windows.pop()],
  ['duplicate observation',d=>d.windows[1]=d.windows[0]],
  ['unbounded warning',d=>d.windows[0].right='8515'],
  ['shutdown attribution',d=>{d.windows.at(-1).left='18371';d.windows.at(-1).right='18372'}],
  ['missing second warning',d=>d.windows[2].warnings='30'],
  ['multiple completions',d=>d.windows[3].finished='2'],
  ['unjustified single receiver',d=>d.windows[3].possible_receivers='1'],
  ['unjustified single neighbor',d=>d.windows[7].possible_partners='1'],
  ['suppress partial edges',d=>d.windows[4].shifted='0'],
  ['unverified contact',d=>d.contacts[1].containment='true'],
  ['same-type direction inferred',d=>d.contacts[6].type_fit='finisher'],
  ['incomplete neighbor treated as completed',d=>d.contacts.find(c=>c.stage==='building').stage='standing'],
  ['placement changed but same dimensions',d=>d.contacts[0].dx='2'],
  ['missing alternative',d=>d.contacts.shift()],
  ['new field claiming a cause',d=>d.contacts[0].cause='unknown'],
  ['new field with a private identifier',d=>d.contacts[0].id='1'],
  ['changed skirt placement',d=>d.shapes[0].offset='-1']
])test('reject '+name,()=>{
  const changed=structuredClone(evidence)
  edit(changed)
  assert.throws(()=>verify(changed),{name:'AssertionError'})
})
