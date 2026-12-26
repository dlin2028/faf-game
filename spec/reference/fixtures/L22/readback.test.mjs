import assert from 'node:assert/strict'
import test from 'node:test'
import build from './reader-build.json' with {type:'json'}
import receipt from './readback.json' with {type:'json'}
import {inspect} from './inspect.mjs'

test('the diagnostic read completed but failed eleven checks without a result',()=>{
  assert.equal(typeof inspect,'function')
  const {checks,events}=receipt
  assert.equal(receipt.binary,build.binary)
  assert.equal(receipt.exit,1)
  assert.equal(receipt.crash,false)
  assert.equal(receipt.registrations,3778)
  assert.deepEqual(receipt.access,{mounts:20,archives:10,mapFiles:3,operations:{
    map:8260,read:22,open:2,stat:7764,list:10,listed:4073
  }})
  assert.equal(receipt.warnings,18)
  const different=Array.from({length:11},(_,i)=>50*(i+1))
  assert.deepEqual(checks,{
    checkFile:true,stateFile:true,stored:12,computed:12,equal:1,different,
    missing:[],extra:[],withoutState:[],firstDifference:50,startup:'equal',
    observedStates:586,lastState:585,absentStates:0,firstAbsentState:null,
    exactCheckCoverage:true,allChecksEqual:false,expectedStateSpan:true
  })
  assert.deepEqual(events.commands,{added:[[256,1]],updated:[[256,1]],removed:[[344,1]],released:[[344,1]]})
  assert.deepEqual(events.desyncs,different.map(b=>[b+1,1]))
  assert.equal(events.beats,586)
  assert.equal(events.frames,586)
  assert.equal(events.syncBytes+8*events.frames,80054)
  assert.deepEqual(events.gameEnded,[])
  assert.deepEqual(events.results,[])
  assert.equal(receipt.gameOver,true)
  assert.equal(receipt.ended,false)
})
