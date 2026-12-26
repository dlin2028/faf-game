import assert from 'node:assert/strict'
import test from 'node:test'
import { classify } from './classify.mjs'

const sample = [
  "warning: GetLocationCoords'",
  'warning: string expected but got nil',
  'warning: unrelated',
  '   EngineerTryRepair',
  'warning: ACU kill detected',
  'info: server: Test2: defeat',
  'warning: string expected but got nil',
  '   in function `EngineerTryRepair\'',
  "warning: GetLocationCoords'",
  "warning: GetLocationCoords'",
  'info: server: Army stats: 50',
  'warning: Failed to run OnNotAdjacentTo script in Entity abc0000 table index is nil',
  'warning: unrecognized',
].join('\r\n')

const ordinary = block => ({otherWarning:block.match(/^warning:/gm).length})

test('a repair belongs to its own warning and unrelated warnings remain visible', () => {
  const {counts, events} = classify(sample,'server',ordinary)
  assert.equal(counts.repair,1)
  assert.equal(counts.other,3)
  assert.equal(counts.total,9)
  assert.equal(counts.trial_otherWarning,9)
  assert.equal(events.find(e=>e.kind==='repair').line,7)
})

test('an early location and two later lookups belong to different intervals', () => {
  const {counts, events} = classify(sample,'server',ordinary)
  assert.equal(counts.firstKill,5)
  assert.equal(counts.earlyLocations,1)
  assert.equal(counts.locationIntervals,1)
  assert.equal(counts.separatedAfterStats,1)
  assert.equal(counts.nonUebAdjacency,1)
  const late=events.find(e=>e.line===9)
  assert.equal(late.previousKill,5)
  assert.equal(late.previousDefeat,6)
})

import { checkSource, readTables, validate } from './first.mjs'

test('a preceding kill does not force a later disband to be an early one', () => {
  const {counts}=classify("warning: ACU kill detected\nwarning: PlatoonDisband'",'reader',ordinary)
  assert.equal(counts.disband,1)
  assert.equal(counts.earlyDisbands,0)
})

test('a replay must select just its original server source', () => {
  const original={producer:'local',counts:{SetCommandSource:1},
    header:{sources:[{id:0,name:'server',timeoutBudget:-1}]},stream:{selected:[0]},
    records:[{source:0,name:'SetCommandSource'},{source:0,name:'Advance'}]}
  checkSource(original)
  const crossed=structuredClone(original)
  crossed.records[1].source=1
  assert.throws(()=>checkSource(crossed),assert.AssertionError)
  original.stream.selected=[1]
  assert.throws(()=>checkSource(original),assert.AssertionError)
})

const saved=readTables()
test('the fixed first sample contains 44 entire pairs', () => {
  validate(saved)
  assert.equal(saved.pairs.length,44)
})
const corruptions={
  'crossed case':s=>s.pairs[0].case=s.pairs[1].case,
  'different provider':s=>s.pairs[0].provider='sim-17',
  'wrong field':s=>s.pairs[0].field=s.pairs[1].field,
  'crossed replay':s=>s.pairs[0].replay=s.pairs[1].replay,
  'changed strict report coverage':s=>s.pairs.find(p=>p.missing===7400).missing='-',
  'missing role':s=>s.warnings.shift(),
  'duplicate role':s=>s.warnings[1]=s.warnings[0],
  'lost uncategorized warning':s=>s.warnings[1].other--,
  'ordinary count mismatch':s=>s.warnings[0].trial_otherWarning--,
  'incorrect timeline count':s=>s.warnings[0].locationIntervals++,
  'different first kill':s=>s.warnings[0].firstKill++,
  'earlier kill misattributed':s=>s.events.find(e=>e.kind==='location').previousKill='-',
  'earlier defeat misattributed':s=>s.events.find(e=>e.kind==='location'&&e.previousDefeat!=='-').previousDefeat='-',
  'lost separation after statistics':s=>s.warnings.find(w=>w.separatedAfterStats>0).separatedAfterStats--,
  'cache sequence truncated':s=>s.warnings[0].navalCache='64',
  'duplicate line':s=>s.events[1].line=s.events[0].line,
  'an event belongs to the wrong role':s=>s.events[0].role='reader',
}
for(const [problem,change] of Object.entries(corruptions)){
  test('rejects '+problem,()=>{
    const altered=structuredClone(saved)
    change(altered)
    assert.throws(()=>validate(altered),assert.AssertionError)
  })
}
