import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T633',124)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T630',{
  set:'T633',
  scope:[1934,253,6860413],
  recovered:[2,2],
  metrics:[[934180,0,0,0],[20452,0,0,0],[934180,0,0,13251],[12257552,0,0,109760]],
  exercises:[26,8355],
  operations:{matched:2426,different:0,blocked:100,untested:3607},
  structural:{groups:170,paths:202,'t246Groups':0,'t246Models':0},
  actions:98,
  actors:610,
  strictDelta:{matched:24,recovered:7,regressed:5,different:1898},
  deltas:{
    'water-3840-uas0103-p':[0,0,6,12],
    'fire-air-390-5-a':[-1,-12,0,0],
    'cargo-424-url0306-4-a':[0,0,2,4],
    'plume-460-p':[1,4,1,4],
    'turn463-p':[0,0,0,0],
    'land-gap-3840-11-2d0d5ca553e4-a':[1,4,1,4],
    'fire-coast-east-urb2205-a':[0,0,-2,-20],
    'fire-fleet-east-xes0102-a':[5,60,1,12],
    'water503-395-5-xss0302-a':[0,0,8,16],
    'air-water-507-xea0002-1-p':[0,0,2,4],
    'structure-618-a':[0,0,1,92],
    'structure-622-p':[6,1776,0,0]
  },
  loaded:{},
  consumedSHA256:'30fb2003896374b28a045d595a18fd12bf3a59453949903105cd88b8c8d7cf67',
  throughPlayback:[960177,20566,960177,12520824],
  verdicts:{strict:31,suffix:1893,missing:10},
  longer:3,
})

test('T633 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T633 restores deployment and construction controls at the actual consumers',()=>{
  const cases=rows('recordings').filter(r=>['T631','T632'].includes(r.set))
  const direct=rows('attachments'),loads=rows('attachments-loads')
  const changes=rows('changes'),first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [824,20,20,16518,10555])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(direct,k)),[1646,14,44,0,0,0,29,586])
  assert.deepEqual([cases.length,direct.length,loads.length,first.length],[4,4,6,2])
  for(const item of cases){
    const {set,id}=item
    const source=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
    const ref=source('reference').find(t=>t.id===id)
    const prior=source('arms').find(t=>t.id===id&&t.arm==='stable')
    const after=direct.find(t=>t.id===id)
    assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers,after.markers,after.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.markers,ref.eventsSHA256])
    assert.deepEqual([after.earlier,after.statesBefore,after.entriesBefore],
      [prior.unequal,prior.stateUnequal??'0',prior.entriesUnequal??'0'])
    const deployments=set==='T632',probe=id.endsWith('-p')
    const delta=changes.find(t=>t.case===id)
    if(deployments){
      assert.deepEqual([delta.live,delta.priorLiveTick,delta.priorStatesUnequal,delta.priorChecksUnequal],
        ['recovered','43','7','1'])
    }
    if(probe){
      const earliest=first.find(t=>t.case===id)
      assert.equal(delta.ordered,'recovered')
      assert.deepEqual([earliest.side,earliest.tick,earliest.row,earliest.field],
        ['prior',prior.tick,prior.row,prior.field])
    }
    assert.deepEqual(loads.filter(t=>t.id===id).map(t=>[t.path,t.reads]),deployments?
      [['/units/xeb2402/xeb2402_aopen.sca','2'],['/units/xeb2402/xeb2402_aopen01.sca','1']]:
      [['/units/xel0209/xel0209_afold.sca','1']])
  }
  const focus=rows('focus')
  assert.equal(focus.length,4)
  for(const [fixture,calls,emissions]of [['T631','3','202'],['T632','24','522']]){
    const pair=focus.filter(t=>t.fixture===fixture)
    assert.deepEqual(pair.map(t=>[t.view,t.calls,t.emissions]),[['lockstep',calls,emissions],['client',calls,emissions]])
    for(const t of pair){
      assert.equal(t.pin,'04e38cc55f80db16eac4316e6ebc465514ae78f7d83fb737f407a54749274974')
      assert.match(t.rows,/^[0-9a-f]{64}$/)
    }
    assert.equal(pair[0].rows,pair[1].rows)
  }
  const files=table(new URL('../spec/reproduction/sim-124-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
