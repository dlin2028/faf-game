import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T667',128)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T645',{
  set:'T667',
  scope:[2072,275,7048819],
  recovered:[24,15],
  missingReports:14,
  metrics:[[977794,0,0,0],[21398,0,0,0],[977794,0,0,14254],[13904704,0,0,122113]],
  exercises:[368,198611],
  operations:{matched:2591,different:0,blocked:100,untested:3442},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:94,
  actors:610,
  strictDelta:{matched:23,recovered:5,regressed:5,different:2039},
  deltas:{
    'fire-air-390-5-a':[-3,-36,-4,-48],
    'fire-air-390-8-a':[2,24,7,84],
    'turn463-p':[0,0,3,24],
    'fire-fleet-east-urs0203-p':[5,50,5,50],
    'industry-mobile-ues0401-still-p':[6,84,2,28],
    'structure-618-a':[0,0,5,460],
    'land-620-p':[0,0,1,518],
    'bands-646-open-a':[0,0,0,0],
    'bands-646-open-p':[0,0,0,0],
    'bands-646-reload-a':[1,124,0,0]
  },
  loaded:{},
  consumedSHA256:'59794c1dfca9f6e8e2f4d9c5cbe44abaa8d981704749950698b37c61fc73012c',
  throughPlayback:[1005669,21512,1005669,14199397],
  verdicts:{strict:28,suffix:2032,missing:12},
  longer:8,
})

test('T667 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T667 restores the landing intervals and the three incorrect directions during sinking',()=>{
  const cases=rows('recordings').filter(r=>r.set!=='T645')
  const observations=rows('attachments'), loads=rows('attachments-loads')
  const changes=rows('changes'), first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [39476,844,841,1475160,157687])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(observations,k)),[20171,1894,2614,0,0,0,877,9932])
  assert.deepEqual([cases.length,observations.length,loads.length,first.length],[116,116,58,15])
  const tableAt=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const focus=rows('focus'),primary=focus.filter(t=>t.sample==='reference')
  assert.deepEqual([focus.length,primary.length],[31,28])
  assert(focus.every(t=>t.live==='1'&&t.ordered==='1'&&+t.changedReads===2))
  const selection=['states','checks','stored','entries','markers','points','targets','births']
  assert.deepEqual(selection.map(k=>sum(primary,k)),[10668,224,222,390804,67939,42577,6126,120])
  assert.deepEqual(selection.map(k=>sum(focus,k)),[11811,248,246,442925,73186,45544,6646,124])
  for(const r of focus){
    const ref=tableAt(r.trial,r.sample).find(t=>t.id===r.id)
    assert.deepEqual([r.replay,r.events,r.stored],[ref.replaySHA256,ref.eventsSHA256,ref.stored])
  }
  for(const {id,set,scriptSHA256,replaySHA256,markers,stored} of cases){
    const ref=tableAt(set,'reference').find(t=>t.id===id)
    const readings=observations.find(t=>t.id===id)
    assert.deepEqual([scriptSHA256,replaySHA256,markers,stored,readings.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.stored,ref.eventsSHA256])
    const landing=primary.find(t=>t.id===id)
    const recovery=changes.find(t=>t.case===id)
    const recovers=+readings.statesBefore>0
    assert.equal(recovers,!!landing && (set!=='T665'||id.includes('-late-')),id)
    assert.equal(recovery?.live==='recovered',recovers)
    const changed=+readings.earlier>0
    assert.equal(recovery?.ordered==='recovered',changed)
    if(changed){
      const item=first.find(t=>t.case===id)
      assert.deepEqual([item.side,item.eventsUnequal],['prior',readings.earlier])
      if(!landing)assert.deepEqual([set,readings.earlier],['T648','3'])
    }
    if(landing){
      assert.deepEqual([landing.trial,landing.replay,landing.events],[set,replaySHA256,readings.sha256])
      assert.equal(loads.filter(t=>t.id===id).length,2)
    }
  }
  const files=table(new URL('../spec/reproduction/sim-128-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
