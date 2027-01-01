import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T706',132)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T697',{
  set:'T706',
  scope:[2180,297,7256255],
  recovered:[0,4],
  markerDifferences:{'turn-701-p':2949},
  missingReports:15,
  metrics:[[1018542,0,0,0],[22292,0,0,0],[1018542,0,0,14924],[14743162,0,0,124355]],
  exercises:[67,16031],
  operations:{matched:2673,different:0,blocked:100,untested:3360},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:91,
  actors:610,
  strictDelta:{matched:25,recovered:7,regressed:3,different:2145},
  deltas:{
    'crash405-uaa0310-3-p':[0,0,2,8],
    'water395-395-3-xas0306-a':[4,8,4,8],
    'fire-air-390-5-a':[0,0,0,0],
    'pods-419-xeb0104-replace-a':[0,0,2,22],
    'dive-426-xss0201-p':[0,0,9,54],
    'cargo-422-ual0111-4-a':[0,0,8,16],
    'plant-594-locks-p':[0,0,1,89],
    'structure-618-p':[1,92,4,368],
    'bands-646-reload-a':[4,496,2,248],
    'incoming-670-url0001-early-p':[0,0,4,36]
  },
  loaded:{},
  consumedSHA256:'f34fdd599acf595d935821eaad504d068597afe2faa48921eba5b0df80c9073c',
  throughPlayback:[1047902,22406,1047902,15052213],
  verdicts:{strict:32,suffix:2134,missing:13,markers:1},
  longer:8,
})

test('T706 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T706 restores build emitters and the release turn with two shared actions',()=>{
  const observations=rows('attachments'), loads=rows('attachments-loads')
  const cases=rows('recordings').filter(r=>r.set==='T699'||r.set==='T717')
  const changes=rows('changes'), first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [3048,64,64,98028,18022])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(observations,k)),[12516,0,0,0,0,0,63,438])
  assert.deepEqual([cases.length,observations.length,loads.length,first.length],[8,8,16,6])
  const tableAt=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const focus=rows('focus')
  assert.equal(focus.length,4)
  assert(focus.every(t=>t.live==='1'&&t.ordered==='1'&&+t.changedReads===2))
  const selection=['states','checks','stored','entries','markers','points','builds','effects','sources','requests']
  assert.deepEqual(selection.map(k=>sum(focus,k)),[1524,32,32,49512,8920,6578,4,2,2,10])
  const paths=tableAt('T717','trials')
  const prior=paths.filter(t=>t.arm==='sim131'), corrected=paths.filter(t=>t.arm==='sim132')
  assert.deepEqual([sum(prior,'treads'),sum(corrected,'treads')],[52,1])
  const files=table(new URL('../spec/reproduction/sim-132-changes.tsv',import.meta.url))
  for(const {id,set,scriptSHA256,replaySHA256,markers,stored} of cases){
    const sample=observations.find(t=>t.id===id)
    const expected=[scriptSHA256,replaySHA256,markers,stored,sample.sha256]
    if(set==='T699'){
      const ref=tableAt(set,'reference').find(t=>t.id===id)
      const landing=focus.find(t=>t.id===id)
      assert.deepEqual(expected,[ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.stored,ref.eventsSHA256])
      assert.deepEqual([landing.trial,landing.replay,landing.events],[set,replaySHA256,sample.sha256])
    }else{
      const ref=tableAt(set,'arms').find(t=>t.id===id)
      const arm=corrected.find(t=>t.id===id)
      assert.deepEqual(expected,[ref.script,ref.replay,ref.events,ref.stored,arm.sha256])
      assert.deepEqual([arm.live,arm.unequal,arm.events],['1','0',ref.events])
      assert.equal(sample.earlier,prior.find(t=>t.id===id).unequal)
    }
    const recovery=changes.find(t=>t.case===id),changed=+sample.earlier>0
    assert.equal(changed,id.endsWith('-p'))
    assert.equal(recovery?.ordered==='recovered',changed)
    if(changed){
      const item=first.find(t=>t.case===id)
      assert.deepEqual([item.side,item.eventsUnequal],['prior',sample.earlier])
    }
    const bound=loads.filter(t=>t.id===id)
    assert.equal(bound.length,2)
    assert(bound.every(t=>t.reads==='1'))
    assert.deepEqual(new Set(bound.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
  }
})

test('T706 retains the observed URS0201 leg discrepancy and its source identity',()=>{
  const id='turn-701-p'
  const points=table(new URL('../spec/reference/fixtures/T701/first.tsv',import.meta.url))
  const ref=table(new URL('../spec/reference/fixtures/T701/reference.tsv',import.meta.url)).find(r=>r.id===id)
  const leg=rows('recordings').find(x=>x.id===id)
  assert.deepEqual([leg.set,leg.replaySHA256,leg.scriptSHA256,leg.live,leg.ordered,leg.strict],
    ['T701',ref.replaySHA256,ref.scriptSHA256,'1','0','0'])
  assert.deepEqual([points.length,sum(points,'rows')],[18,2949])
  const marker=points.toSorted((a,b)=>+a.ord-b.ord)[0]
  assert.deepEqual([marker.group,marker.tick,marker.ord,marker.slot],['273','6','57','2'])
  for(const run of rows('first').filter(t=>t.case===id)){
    assert.deepEqual([run.tick,run.row,run.field,run.slot,run.eventsUnequal],[marker.tick,marker.ord,'x',marker.slot,'2949'])
  }
})
