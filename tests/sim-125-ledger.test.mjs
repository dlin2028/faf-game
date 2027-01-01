import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'
import { verifyPlayback } from './helpers/playback-ledger.mjs'

const ledger=differentialLedger('T639',125)
const {rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
verifyPlayback(ledger,'T633',{
  set:'T639',
  scope:[1940,256,6869143],
  recovered:[0,3],
  metrics:[[935190,0,0,0],[20476,0,0,0],[935190,0,0,13309],[12326396,0,0,110110]],
  exercises:[25,2275],
  operations:{matched:2428,different:0,blocked:100,untested:3605},
  structural:{groups:170,paths:199,'t246Groups':0,'t246Models':0},
  actions:98,
  actors:610,
  strictDelta:{matched:24,recovered:3,regressed:7,different:1906},
  deltas:{
    'water-3840-uas0103-p':[6,12,5,10],
    'air-water-421-xsa0304-13-a':[0,0,0,0],
    'cargo-424-url0306-4-a':[2,4,2,4],
    'turn463-p':[3,24,3,24],
    'fire-coast-east-urb2205-a':[1,10,1,10],
    'industry-advance-shield-a':[0,0,1,10],
    'water503-395-5-xss0302-a':[8,16,8,16],
    'air-water-507-xea0002-1-p':[2,4,2,4],
    'aim514-p':[0,0,4,48],
    'structure-618-a':[1,92,1,92]
  },
  loaded:{},
  consumedSHA256:'e967a37cc9dfe6b030052af81b9ded8b7ae130851da93f83a1fe236a5ae53856',
  throughPlayback:[961269,20590,961269,12592063],
  verdicts:{strict:27,suffix:1903,missing:10},
  longer:4,
})

test('T639 retains the shared XRL0302 activation faults',()=>checkRiderFault(ledger))

test('T639 restores creation points and both destruction branches at the actual consumers',()=>{
  const cases=rows('recordings').filter(r=>['T636','T637','T638'].includes(r.set))
  const direct=rows('attachments'),loads=rows('attachments-loads')
  const changes=rows('changes'),first=rows('first')
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(cases,k)),
    [1010,24,24,68844,8730])
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(direct,k)),[1057,0,0,0,0,0,37,907])
  assert.deepEqual([cases.length,direct.length,loads.length,first.length],[6,6,14,3])
  for(const {id,set,scriptSHA256,replaySHA256,markers} of cases){
    const source=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
    const ref=source('reference').find(t=>t.id===id)
    const arm=set==='T636'?'stable':'base'
    const prior=source('arms').find(t=>t.id===id&&t.arm===arm)
    const after=direct.find(t=>t.id===id)
    assert.deepEqual([scriptSHA256,replaySHA256,markers,after.markers,after.sha256],
      [ref.scriptSHA256,ref.replaySHA256,ref.markers,ref.markers,ref.eventsSHA256])
    assert.equal(after.earlier,prior.unequal)
    assert.equal(prior.live,'1')
    const delta=changes.find(t=>t.case===id)
    if(id.endsWith('-p')){
      const earliest=first.find(t=>t.case===id)
      assert.equal(delta.ordered,'recovered')
      assert.deepEqual([earliest.side,earliest.tick,earliest.row,earliest.field],
        ['prior',prior.tick,prior.row,prior.field])
    }
    const files=loads.filter(t=>t.id===id)
    assert(files.every(t=>t.reads==='1'))
    assert.deepEqual(files.map(t=>t.path).sort(),set==='T636'?
      ['/units/ueb4203/ueb4203_lod0.scm','/units/xsb1104/xsb1104_lod0.scm','/units/xsl0402/xsl0402_lod0.scm']:
      ['/units/xsl0401/xsl0401_adeath0'+(set==='T637'?1:2)+'.sca','/units/xsl0402/xsl0402_lod0.scm'])
  }
  const files=table(new URL('../spec/reproduction/sim-125-changes.tsv',import.meta.url))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})
