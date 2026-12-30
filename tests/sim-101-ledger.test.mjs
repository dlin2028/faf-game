import test from 'node:test'
import assert from 'node:assert/strict'
import { differentialLedger } from './helpers/differential-ledger.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T461',101)

test('Sim-101 recovers two observer cases, preserving the T460 live failure and all older inputs',()=>{
  const cases=checkTrials('T452')
  assert.equal(cases.length,1354)
  assert.deepEqual(cases.filter(r=>!+r.live).map(r=>r.id),['plume-460-a','plume-460-p'])
  assert.deepEqual(cases.filter(r=>!+r.ordered).map(r=>r.id),['plume-460-p'])
  assert.equal(report.comparison.nativeMismatches,4)
  assert.equal(report.comparison.missingReports,6)
  assert.deepEqual(report.delta.ordered,{matched:1351,recovered:2,regressed:0,different:1})
  const first=rows('first')
  assert.deepEqual(first.map(r=>[r.set,r.side,+r.tick,r.field,+r.slot,+r.eventsUnequal]),[
    ['T454','prior',10,'forwardY',15,462],
    ['T457','prior',5,'x',6,589],
    ['T460','prior',66,'x',0,573],
    ['T460','current',66,'x',0,573]
  ])
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.statesUnequal,+all.checksUnequal,+all.entriesUnequal],[216,4,850])
})

test('Sim-101 separates incomplete coverage and post-limit rows from the live result',()=>{
  assert.equal(report.exercisedIds,408)
  assert.deepEqual(report.operations.counts,{matched:1734,different:1,blocked:100,untested:4298})
  assert.deepEqual([report.structural.paths,report.structural.groups],[628,434])
  assert.deepEqual(report.delta.strict,{matched:13,recovered:5,regressed:21,different:1315})
  assert(rows('tails').every(r=>+r.firstTick>+r.cap))
})

test('Sim-101 matches 69 distinct ordinary transport recordings and 20 observer runs',checkTransport)
