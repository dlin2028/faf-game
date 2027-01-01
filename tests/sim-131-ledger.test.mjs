import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T697',131)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T684',{
  set:'T697',
  scope:[2104,282,7142080],
  recovered:[0,5],
  missingReports:15,
  metrics:[[989986,0,0,0],[21654,0,0,0],[989986,0,0,14470],[14324036,0,0,120545]],
  exercises:[75,10090],
  operations:{matched:2595,different:0,blocked:100,untested:3438},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:93,
  actors:610,
  strictDelta:{matched:24,recovered:4,regressed:6,different:2070},
  deltas:{
    'water395-395-3-xas0306-a':[0,0,4,8],
    'fire-air-390-5-a':[-1,-12,0,0],
    'air-water-421-ura0401-14-a':[2,4,2,4],
    'carrier-444-ura0104-6-p':[0,0,0,0],
    'fire-coast-west-uab2205-p':[1,11,1,11],
    'power-562-uab-a':[9,108,9,108],
    'structure-618-a':[1,92,1,92],
    'structure-618-p':[0,0,2,184],
    'land-620-p':[1,518,0,0],
    'bands-646-reload-a':[0,0,0,0]
  },
  loaded:{},
  consumedSHA256:'9695758ec05b2f758aba24aa848360d070adab91841b8e1a8549f7259688baea',
  throughPlayback:[1018290,21768,1018290,14622940],
  verdicts:{strict:28,suffix:2063,missing:13},
  longer:6,
})

test('T697 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T697 resolves Aeon build and landing requests without changing any live outcome',()=>{
  const cases=rows('recordings').filter(r=>r.set!=='T684')
  const observations=rows('attachments'), loads=rows('attachments-loads')
  const changes=rows('changes'), first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [3810,80,80,123954,12970])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(observations,k)),[5606,0,0,0,0,0,70,560])
  assert.deepEqual([cases.length,observations.length,loads.length,first.length],[10,10,20,5])
  const tableAt=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const focus=rows('focus')
  assert.equal(focus.length,10)
  assert(focus.every(t=>t.live==='1'&&t.ordered==='1'&&+t.changedReads===2))
  const selection=['states','checks','stored','entries','markers','points','builds','effects','sources','requests']
  assert.deepEqual(selection.map(k=>sum(focus,k)),[3810,80,80,123954,12970,7230,10,5,5,30])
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
    assert.equal(loads.filter(t=>t.id===id).length,2)
  }
  const files=table(new URL('../spec/reproduction/sim-131-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
