import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T674',129)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T667',{
  set:'T674',
  scope:[2088,277,7109025],
  recovered:[2,8],
  missingReports:15,
  metrics:[[983890,0,0,0],[21526,0,0,0],[983890,0,0,14444],[14122530,0,0,123139]],
  exercises:[52,56026],
  operations:{matched:2592,different:0,blocked:100,untested:3441},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:94,
  actors:610,
  strictDelta:{matched:23,recovered:8,regressed:5,different:2052},
  deltas:{
    'fire-air-390-5-a':[0,0,0,0],
    'route-446-uaa0107-a':[0,0,3,24],
    'turn463-p':[3,24,3,24],
    'fire-fleet-east-xes0102-a':[0,0,5,60],
    'industry-mobile-urs0303-move-p':[0,0,3,36],
    'plant-594-locks-p':[0,0,0,0],
    'structure-618-a':[9,828,1,92],
    'land-620-a':[0,0,1,558],
    'structure-622-p':[1,296,0,0],
    'bands-646-open-a':[2,248,1,124],
    'bands-646-open-p':[5,620,1,124],
    'bands-646-reload-a':[0,0,0,0],
    'incoming-665-uel0001-late-p':[0,0,1,67]
  },
  loaded:{},
  consumedSHA256:'a664edbc17655fcbc3f09b9b119f4c5f9645e51cb447e184637325bcca6dbc3e',
  throughPlayback:[1011977,21640,1011977,14419518],
  verdicts:{strict:31,suffix:2044,missing:13},
  longer:5,
})

test('T674 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T674 restores the Cybran arm target and both commanders’ landing paths',()=>{
  const cases=rows('recordings').filter(r=>r.set!=='T667')
  const observations=rows('attachments'), loads=rows('attachments-loads')
  const changes=rows('changes'), first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [6096,128,127,217826,60206])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(observations,k)),[10496,82,112,0,0,0,126,1069])
  assert.deepEqual([cases.length,observations.length,loads.length,first.length],[16,16,32,8])
  const tableAt=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const focus=rows('focus'),primary=focus.filter(t=>t.sample==='reference')
  assert.deepEqual([focus.length,primary.length],[18,16])
  assert(focus.every(t=>t.live==='1'&&t.ordered==='1'&&+t.changedReads===2))
  const selection=['states','checks','stored','entries','markers','points','targets','births']
  assert.deepEqual(selection.map(k=>sum(primary,k)),[6096,128,127,217826,60206,42297,4484,71])
  assert.deepEqual(selection.map(k=>sum(focus,k)),[6858,144,143,243636,67448,47370,5018,83])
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
    assert.equal(recovers,id.startsWith('incoming-672-url0001-laser-'),id)
    assert.equal(+readings.statesBefore,recovers?41:0)
    assert.equal(recovery?.live==='recovered',recovers)
    const changed=+readings.earlier>0
    assert.equal(changed,id.endsWith('-p'))
    assert.equal(recovery?.ordered==='recovered',changed)
    if(changed){
      const item=first.find(t=>t.case===id)
      assert.deepEqual([item.side,item.eventsUnequal],['prior',readings.earlier])
    }
    assert.deepEqual([landing.trial,landing.replay,landing.events],[set,replaySHA256,readings.sha256])
    assert.equal(loads.filter(t=>t.id===id).length,2)
  }
  const id='incoming-672-url0001-laser-p'
  const target=tableAt('T672','assignments').find(t=>t.id===id&&t.weapon==='2')
  const shot=tableAt('T672','shots').find(t=>t.id===id)
  assert.deepEqual([target.assignedTick,target.matchSlots,shot.tick,shot.matchSlots],['261','6','262','6'])
  assert.deepEqual(['X','Y','Z'].map(k=>shot['goal'+k]),['X','Y','Z'].map(k=>target['launch'+k]))
  const files=table(new URL('../spec/reproduction/sim-129-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
