import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T641',126)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T639',{
  set:'T641',
  scope:[1946,259,6874907],
  recovered:[6,3],
  metrics:[[936708,0,0,0],[20512,0,0,0],[936708,0,0,13285],[12357554,0,0,108237]],
  exercises:[78,4654],
  operations:{matched:2429,different:0,blocked:100,untested:3604},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:96,
  actors:610,
  strictDelta:{matched:24,recovered:11,regressed:3,different:1908},
  deltas:{
    'fire-air-390-5-a':[0,0,0,0],
    'dock-410-uel0401-ura0203-generator-a':[0,0,3,36],
    'air-water-421-xsa0304-13-a':[1,2,1,2],
    'fire-coast-west-xsb2205-a':[0,0,1,10],
    'industry-advance-naval-p':[0,0,1,10],
    'industry-advance-shield-a':[1,10,1,10],
    'fire-fleet-east-uas0202-a':[0,0,5,50],
    'fire-fleet-east-ues0305-a':[0,0,7,77],
    'aim514-p':[7,84,2,24],
    'cargo-422-ual0111-1-a':[0,0,8,16],
    'plant-594-locks-p':[0,0,1,89],
    'structure-618-a':[0,0,0,0],
    'structure-618-p':[0,0,1,92],
    'structure-622-p':[0,0,0,0]
  },
  loaded:{},
  consumedSHA256:'1f74da7ebbacb4302c4ee53ebffe9544f8a74caf0d4e0352d88728ccd2fdbdce',
  throughPlayback:[962863,20626,962863,12624195],
  verdicts:{strict:35,suffix:1901,missing:10},
  longer:8,
})

test('T641 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T641 restores the moving rear control on both sides of the water transition',()=>{
  const cases=rows('recordings').filter(r=>['T640','T642'].includes(r.set))
  const direct=rows('attachments'),loads=rows('attachments-loads')
  const changes=rows('changes'),first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [1518,36,36,31158,5764])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(direct,k)),[1483,84,128,0,0,0,49,508])
  assert.deepEqual([cases.length,direct.length,loads.length,first.length],[6,6,6,3])
  for(const {id,set,scriptSHA256,replaySHA256,markers} of cases){
    const source=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
    const ref=source('reference').find(t=>t.id===id)
    const prior=source('arms').find(t=>t.id===id&&t.arm===(set==='T640'?'stable':'base'))
    const after=direct.find(t=>t.id===id)
    assert.deepEqual([scriptSHA256,replaySHA256,markers,after.markers,after.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.markers,ref.eventsSHA256])
    assert.deepEqual([after.earlier,after.statesBefore,after.entriesBefore,after.now],
      [prior.unequal,prior.stateUnequal,prior.entriesUnequal,'0'])
    const delta=changes.find(t=>t.case===id)
    assert.equal(prior.live,'0')
    assert.equal(delta.live,'recovered')
    assert.equal(delta.ordered,id.endsWith('-p')?'recovered':'matched')
    if(id.endsWith('-p')){
      const earliest=first.find(t=>t.case===id)
      assert.deepEqual([earliest.side,earliest.tick,earliest.row,earliest.field],
        ['prior',prior.tick,prior.row,prior.field])
    }
    const files=loads.filter(t=>t.id===id)
    assert.deepEqual(files.map(t=>[t.path,+t.reads]),[['/units/urs0201/urs0201_atransform02.sca',2]])
  }
  const files=table(new URL('../spec/reproduction/sim-126-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
