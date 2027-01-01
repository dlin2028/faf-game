import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T684',130)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T674',{
  set:'T684',
  scope:[2094,280,7129110],
  recovered:[0,3],
  missingReports:15,
  metrics:[[986176,0,0,0],[21574,0,0,0],[986176,0,0,14494],[14200082,0,0,122037]],
  exercises:[24,19851],
  operations:{matched:2595,different:0,blocked:100,untested:3438},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:94,
  actors:610,
  strictDelta:{matched:24,recovered:6,regressed:7,different:2057},
  deltas:{
    'air-water-421-ura0401-14-a':[0,0,2,4],
    'carrier-444-ura0104-6-p':[-2,-4,0,0],
    'route-446-uaa0107-a':[3,24,3,24],
    'fire-coast-west-uab2205-p':[0,0,1,11],
    'fire-fleet-east-xes0102-a':[5,60,2,24],
    'industry-mobile-urs0303-move-p':[3,36,3,36],
    'power-562-uab-a':[0,0,9,108],
    'plant-594-locks-p':[1,89,2,178],
    'structure-618-a':[0,0,1,92],
    'structure-622-p':[0,0,1,296],
    'bands-646-open-a':[0,0,2,248],
    'bands-646-reload-a':[2,248,2,248],
    'incoming-665-uel0001-late-p':[1,67,2,134]
  },
  loaded:{},
  consumedSHA256:'653e9108ef04eb00e82b0e49bd30bd8da9e24b3b0cfe39ed129f782b2ba72c5e',
  throughPlayback:[1014344,21688,1014344,14497772],
  verdicts:{strict:30,suffix:2051,missing:13},
  longer:5,
})

test('T684 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T684 resolves support-commander points without changing any live outcome',()=>{
  const cases=rows('recordings').filter(r=>r.set!=='T674')
  const observations=rows('attachments'), loads=rows('attachments-loads')
  const changes=rows('changes'), first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [2286,48,48,77552,20085])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(observations,k)),[3596,0,0,0,0,0,42,201])
  assert.deepEqual([cases.length,observations.length,loads.length,first.length],[6,6,6,3])
  const tableAt=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const focus=rows('focus')
  assert.equal(focus.length,6)
  assert(focus.every(t=>t.live==='1'&&t.ordered==='1'&&+t.changedReads===1))
  const selection=['states','checks','stored','entries','markers','points','targets','births']
  assert.deepEqual(selection.map(k=>sum(focus,k)),[2286,48,48,77552,20085,12808,2076,11])
  for(const {id,set,scriptSHA256,replaySHA256,markers,stored} of cases){
    const ref=tableAt(set,'reference').find(t=>t.id===id)
    const readings=observations.find(t=>t.id===id)
    assert.deepEqual([scriptSHA256,replaySHA256,markers,stored,readings.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.stored,ref.eventsSHA256])
    const landing=focus.find(t=>t.id===id)
    const recovery=changes.find(t=>t.case===id)
    assert.equal(+readings.statesBefore,0)
    assert.equal(recovery?.live==='recovered',false)
    const changed=+readings.earlier>0
    assert.equal(changed,id.endsWith('-p'))
    assert.equal(recovery?.ordered==='recovered',changed)
    if(changed){
      const item=first.find(t=>t.case===id)
      assert.deepEqual([item.side,item.eventsUnequal],['prior',readings.earlier])
    }
    assert.deepEqual([landing.trial,landing.replay,landing.events],[set,replaySHA256,readings.sha256])
    assert.equal(loads.filter(t=>t.id===id).length,1)
  }
  const files=table(new URL('../spec/reproduction/sim-130-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
