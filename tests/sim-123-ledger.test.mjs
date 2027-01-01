import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T630',123)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T625',{
  set:'T630',
  scope:[1930,251,6849858],
  recovered:[4,4],
  metrics:[[933356,0,0,0],[20432,0,0,0],[933356,0,0,13281],[12241034,0,0,108595]],
  exercises:[42,6004],
  operations:{matched:2425,different:0,blocked:100,untested:3608},
  structural:{groups:170,paths:202,'t246Groups':0,'t246Models':0},
  actions:98,
  actors:610,
  strictDelta:{matched:25,recovered:4,regressed:3,different:1898},
  deltas:{
    'fire-1-p':[8,376,4,188],
    'pods-419-xeb0104-replace-a':[2,22,2,22],
    'plume-460-p':[0,0,0,0],
    'land-gap-3840-11-2d0d5ca553e4-a':[0,0,1,4],
    'fire-fleet-east-xes0102-a':[0,0,5,60],
    'plant-594-locks-p':[2,178,0,0],
    'structure-622-p':[0,0,0,0]
  },
  loaded:{},
  consumedSHA256:'cffabdda26ea2b6639833143ef2275f83266b4d9bf5028c334bf46920ea6e84c',
  throughPlayback:[959299,20546,959299,12503100],
  verdicts:{strict:29,suffix:1891,missing:10},
  longer:2,
})

test('T630 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T630 recovers the measured torpedo launches and both ordinary games',()=>{
  const runs=rows('attachments'),loads=rows('attachments-loads')
  const cases=rows('recordings').filter(r=>['T626','T629'].includes(r.set))
  const changed=rows('changes').filter(r=>r.live==='recovered')
  const first=rows('first')
  for(const sample of [cases,changed,first,runs,loads]){
    assert.equal(sample.length,4)
    assert.equal(new Set(sample.map(r=>r.case??r.id)).size,4)
  }
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [920,22,22,12806,5764])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[2073,390,3754,0,0,0,32,272])
  for(const [set,beat,path,reads] of [
    ['T626','187','/units/urs0201/urs0201_atransform02.sca','2'],
    ['T629','78','/units/xrl0403/xrl0403_awake.sca','1']
  ]){
    const source=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
    const stable=source('arms').filter(r=>r.arm==='stable')
    const refs=source('reference')
    assert.equal(refs.length,2)
    for(const r of refs){
      const item=cases.find(v=>v.id===r.id&&v.set===set)
      const run=runs.find(t=>t.id===r.id)
      const base=stable.find(t=>t.id===r.id)
      const change=changed.find(t=>t.case===r.id)
      const earliest=first.find(t=>t.case===r.id)
      assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers,run.markers,run.sha256],
        [r.scriptSHA256,r.replaySHA256,r.markers,r.markers,r.eventsSHA256])
      assert.deepEqual([change.priorLiveTick,base.stateTick,change.ordered],[beat,beat,'recovered'])
      assert.deepEqual([run.earlier,run.statesBefore,run.entriesBefore],[base.unequal,base.stateDiff,base.entriesDiff])
      assert.deepEqual([earliest.side,earliest.tick,earliest.row,earliest.field],['prior',base.tick,base.row,base.field])
      assert.deepEqual(loads.find(t=>t.id===r.id),{id:r.id,path,reads})
    }
  }
  const files=table(new URL('../spec/reproduction/sim-123-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
