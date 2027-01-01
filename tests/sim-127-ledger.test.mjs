import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T645',127)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T641',{
  set:'T645',
  scope:[1956,261,6891132],
  recovered:[0,5],
  metrics:[[938318,0,0,0],[20554,0,0,0],[938318,0,0,13288],[12429544,0,0,112094]],
  exercises:[90,9566],
  operations:{matched:2429,different:0,blocked:100,untested:3604},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:94,
  actors:610,
  strictDelta:{matched:25,recovered:3,regressed:11,different:1917},
  deltas:{
    'fire-air-390-8-a':[0,0,6,72],
    'dock-410-uel0401-ura0203-generator-a':[3,36,3,36],
    'fire-coast-west-xsb2205-a':[1,10,1,10],
    'industry-advance-naval-p':[1,10,1,10],
    'fire-fleet-east-uas0202-a':[1,10,5,50],
    'fire-fleet-east-ues0305-a':[4,44,7,77],
    'fire-fleet-east-urs0203-p':[0,0,5,50],
    'industry-mobile-ues0401-still-p':[0,0,6,84],
    'cargo-422-ual0111-1-a':[8,16,8,16],
    'plant-594-locks-p':[7,623,2,178],
    'structure-618-a':[8,736,9,828],
    'structure-618-p':[1,92,1,92],
    'land-620-a':[2,1116,1,558],
    'land-620-p':[3,1554,0,0]
  },
  loaded:{},
  consumedSHA256:'4ef525827774c79bfdf49e129a0fa664934c5b784e2bdd2c53ff5e72f4827567',
  throughPlayback:[964605,20668,964605,12703815],
  verdicts:{strict:28,suffix:1918,missing:10},
  longer:3,
})

test('T645 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T645 restores the two launcher controls without changing the 138 observed projectile births',()=>{
  const cases=rows('recordings').filter(r=>['T644','T646'].includes(r.set))
  const direct=rows('attachments'),loads=rows('attachments-loads')
  const changes=rows('changes'),first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [1610,42,42,71990,16225])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(direct,k)),[3432,0,0,0,0,0,40,1198])
  assert.deepEqual([cases.length,direct.length,loads.length,first.length],[10,10,20,5])
  for(const {id,set,scriptSHA256,replaySHA256,markers} of cases){
    const source=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
    const ref=source('reference').find(t=>t.id===id)
    const prior=source('arms').find(t=>t.id===id&&t.arm==='base')
    const after=direct.find(t=>t.id===id)
    assert.deepEqual([scriptSHA256,replaySHA256,markers,after.markers,after.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.markers,ref.eventsSHA256])
    assert.deepEqual([after.earlier,after.statesBefore,after.entriesBefore,after.now],
      [prior.unequal,'0','0','0'])
    const delta=changes.find(t=>t.case===id)
    assert.equal(prior.live,'1')
    const now=cases.find(t=>t.id===id)
    assert.deepEqual([now.live,now.ordered],['1','1'])
    if(id.endsWith('-a'))assert.equal(delta,undefined)
    else{
      assert.deepEqual([delta.live,delta.ordered],['matched','recovered'])
      const earliest=first.find(t=>t.case===id)
      assert.deepEqual([earliest.side,earliest.tick,earliest.row,earliest.field],
        ['prior',prior.tick,prior.row,prior.field])
    }
    const files=loads.filter(t=>t.id===id)
    assert.deepEqual(files.map(t=>t.path).sort(),['/units/xel0306/xel0306_aload.sca','/units/xel0306/xel0306_aopen.sca'])
    const focus=rows('focus').find(t=>t.id===id)
    assert.deepEqual([focus.trial,focus.live,focus.ordered,focus.events],[set,'1','1',ref.eventsSHA256])
  }
  assert.deepEqual(['states','checks','entries','markers','slots','points','sites','births']
    .map(k=>sum(rows('focus'),k)),[1610,42,71990,16225,8610,422,188,138])
  const files=table(new URL('../spec/reproduction/sim-127-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
