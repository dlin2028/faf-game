import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T625',122)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T621',{
  set:'T625',
  scope:[1926,249,6844094],
  recovered:[0,1],
  metrics:[[932436,0,0,0],[20410,0,0,0],[932436,0,0,13236],[12228228,0,0,107244]],
  exercises:[45,5729],
  operations:{matched:2420,different:0,blocked:100,untested:3613},
  structural:{groups:170,paths:202,'t246Groups':0,'t246Models':0},
  actions:98,
  actors:610,
  strictDelta:{matched:23,recovered:5,regressed:3,different:1895},
  deltas:{
    'water-3840-ues0201-a':[9,18,9,18],
    'fire-1-p':[0,0,7,329],
    'dock-410-uab5202-uea0102-a':[0,0,0,0],
    'pods-419-xeb0104-replace-a':[0,0,2,22],
    'ferry-445-ura0107-p':[0,0,0,0],
    'fire-coast-east-urb2205-a':[-5,-50,1,10],
    'fire-coast-west-uab2205-p':[1,11,-1,-11],
    'plant-594-locks-p':[0,0,1,89]
  },
  loaded:{},
  consumedSHA256:'4182fad7ff846c8955c0e37deb9f818de6ac081e10dfe774d0467cf3a5b1aa2f',
  throughPlayback:[958334,20524,958334,12489845],
  verdicts:{strict:28,suffix:1888,missing:10},
  longer:5,
})

test('T625 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T625 restores the T622 observations without changing the ordinary result',()=>{
  const added=rows('recordings').filter(r=>r.set==='T622')
  const runs=rows('attachments'),index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,2)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [126,4,4,34674,13930])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const changes=rows('changes')
  assert(changes.every(r=>r.live==='matched'&&+r.priorStatesUnequal===0&&+r.currentStatesUnequal===0))
  const first=rows('first')
  assert.equal(first.length,1)
  assert.deepEqual(first.map(r=>r.case),changes.filter(r=>r.ordered==='recovered').map(r=>r.case))
  assert.deepEqual(Object.values(first[0]),[
    'T622','structure-622-p','prior','9','point','1052','x','17','uab2301','5','621','621'
  ])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[621,0,0,0,13930,0,0,1,296])
  const source=name=>table(new URL('../spec/reference/fixtures/T622/'+name+'.tsv',import.meta.url))
  const refs=source('reference'),base=source('arms').filter(t=>t.arm==='base')
  assert.equal(refs.length,base.length)
  assert.deepEqual(new Set(refs.map(r=>r.id)),new Set(index.keys()))
  for(const r of refs){
    const item=index.get(r.id),previous=base.find(v=>v.id===r.id),run=runs.find(t=>t.id===r.id)
    assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers],
      [r.scriptSHA256,r.replaySHA256,run.markers])
    assert.equal(run.sha256,r.eventsSHA256)
    assert.equal(run.earlier,previous.unequal)
    if(run.earlier==='0')continue
    assert.deepEqual([first[0].tick,first[0].row,first[0].field],[previous.tick,previous.row,previous.field])
  }
  const files=table(new URL('../spec/reproduction/sim-122-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,26)
  for(const id of index.keys()){
    const selected=loads.filter(r=>r.id===id)
    assert(selected.every(r=>r.reads==='1'))
    assert.deepEqual(new Set(selected.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
  }
})
