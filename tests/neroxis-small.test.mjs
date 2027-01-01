import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { syrtis120Pins, threeFields } from '../tools/neroxis-field.mjs'
import { verifyRecheck, verifySmallInputs, verifySmallStates, writerReceipt } from '../tools/neroxis-recheck.mjs'
import { checkCommands } from './helpers/neroxis-commands.mjs'

const fixture = name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)
const json = name=>JSON.parse(readFileSync(fixture(name+'.json')))
const cases = ['T531/default','T537/ffa','T537/rematch','T541/five','T541/sixseed','T548/seven','T548/eight']
const installed = {scenarios:[
  {id:duel.id,title:duel.title,slots:duel.starts.length,scenarioFile:duel.expected.scenarioFile},...threeFields
]}

test('T619 binds both writers by exact authority, report offset and delivery beat',()=>{
  for(const [i,name] of cases.entries()) {
    const trial = json(name)
    const rows = table(fixture(name+'-reports.tsv'))
    for(const side of ['reference','player']) {
      const w = trial[side]
      const match = writerReceipt(w.replay)
      assert.equal(match.source,side)
      assert.equal(match.suite+'/'+match.name,name)
      assert.equal(w.players.length,i+2)
      assert.deepEqual(match.expected,trial.readers[side==='reference'?'refSelf':'playerOnRef'])
      const header = {
        scenario:{Options:w.options},sources:[{id:0}],
        armies:w.armies.map(a=>({id:a.id,sources:a.sources,setup:{
          ArmyName:a.name,PlayerName:a.player,Team:a.team,Faction:a.faction,
          StartSpot:a.start,Civilian:a.civilian,AIPersonality:a.personality
        }}))
      }
      const reports = checkCommands(side,w,rows).map((r,i)=>({...r,offset:+rows[i][side+'_offset']}))
      const check = (input,items)=>verifySmallInputs(match,installed,input,items)
      check(header,reports)
      assert.throws(()=>check({...header,sources:[{id:1}]},reports))
      assert.throws(()=>check(header,reports.slice(1)))
      for(const changed of [{source:1},{digest:'00'},{offset:0},{priorAdvances:0},{beat:151}])
        assert.throws(()=>check(header,reports.with(3,{...reports[3],...changed})))
    }
  }
  for(const side of ['reference','player']) assert.throws(()=>writerReceipt(json('T537/teams')[side].replay))
})

test('T619 retains shutdown checks separately and identifies the first changed state',()=>{
  for(const name of ['T537/rematch','T548/eight']) {
    const trial = json(name)
    const match = writerReceipt(trial.player.replay)
    const {writer:w,expected:e} = match
    const live = table(fixture(name+'-live.tsv'))
    const reports = checkCommands('player',w,table(fixture(name+'-reports.tsv')))
    const states = [...live.map(r=>r.beat+' '+r.player_state),...e.shutdown.map(r=>r.beat+' '+r.state)]
    const checks = [...reports.map(r=>r.beat+' '+r.digest),e.shutdown[0].beat+' '+e.shutdown[0].check]
    const check = (s,c)=>verifySmallStates(match,s.join('\r\n'),c.join('\r\n'))
    check(states,checks)
    assert.throws(()=>check(states.with(5,'5 changed'),checks),/State at 5/)
    assert.throws(()=>check(states.slice(0,-1),checks),/Shutdown state/)
    assert.throws(()=>check(states,checks.slice(0,-1)),/Shutdown check/)
    const files = Object.fromEntries(Object.entries({
      'state.txt':e.stateSHA256,'checks.txt':e.checkSHA256,'lanes.csv':e.lanesSHA256,
      'sync.bin':e.syncSHA256,'blueprint.txt':e.registrySHA256
    }).map(([name,sha256])=>[name,{sha256}]))
    const verify = (r,c,s)=>verifyRecheck(match,files,r,c.join('\n'),s,e.scriptFaults)
    verify(reports,checks,e.sync)
    assert.throws(()=>verify(reports.slice(0,-1),checks,e.sync))
    assert.throws(()=>verify(reports,checks.slice(0,-1),e.sync))
    assert.throws(()=>verify(reports,checks,{...e.sync,events:e.sync.events.toReversed()}))
  }
})

test('T619 compares each writer on both kits to its full opposite or self-read baseline',()=>{
  const rows = table(fixture('T619/trials.tsv'))
  assert.equal(rows.length,4*cases.length)
  for(const name of cases) {
    const trial = json(name)
    for(const side of ['reference','player']) for(const kit of ['player','independent']) {
      const selected = rows.filter(r=>r.fixture+'/'+r.case===name && r.writer===side && r.reader===kit)
      assert.equal(selected.length,1,name+' '+side+' on '+kit)
      const [r] = selected
      const w = trial[side], e = trial.readers[side==='reference'?'refSelf':'playerOnRef']
      assert.deepEqual([r.recording,r.manifest,r.reader_exe,r.init],
        [w.replay.sha256,syrtis120Pins[kit],e.exeSHA256,trial.readers.playerSelf.initSHA256])
      assert.deepEqual([r.states_sha256,r.checks_sha256,r.registry_sha256,r.lanes_sha256,r.sync_sha256],
        [e.stateSHA256,e.checkSHA256,e.registrySHA256,e.lanesSHA256,e.syncSHA256])
      assert.deepEqual([+r.occupied,+r.advances,+r.end,+r.states,+r.reports,+r.checks,+r.results,+r.desyncs],
        [w.players.length,w.advances,w.end,w.end+3,w.stored,Math.floor((w.end+2)/50)+1,w.players.length,0])
      assert.deepEqual([+r.warnings,+r.script_faults],
        [Object.values(e.faults).reduce((a,b)=>a+b),e.scriptFaults])
      for(const pin of [r.launch_sha256,r.log_sha256,r.access_sha256])assert.match(pin,/^[0-9a-f]{64}$/)
      assert.equal(r.changed_reads,{five:'12,0,0,0,0,1,1',seven:'8,0,0,0,0,0,0',eight:'23,0,0,0,0,1,1'}[r.case] ?? '0,0,0,0,0,0,0')
    }
  }
})
