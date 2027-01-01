import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { syrtis129Pins, threeFields } from '../tools/neroxis-field.mjs'
import { rosterGroupNames, verifySmallInputs, verifySmallStates, writerReceipt } from '../tools/neroxis-recheck.mjs'
import { checkCommands } from './helpers/neroxis-commands.mjs'

const fixture = name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)
const json = name=>JSON.parse(readFileSync(fixture(name+'.json')))
const installed = {scenarios:[
  {id:duel.id,title:duel.title,slots:duel.starts.length,scenarioFile:duel.expected.scenarioFile},...threeFields
]}
const settings = [
  ['T531/norush','1','Off','explored','1000',6631,133],
  ['T541/open','Off','On','none','250',18275,366]
]

test('T742 binds no rush and prebuilt options to the right writer and offsets',()=>{
  const pins = []
  for(const [path,noRush,built,fog,cap,end,count] of settings) {
    const sample = json(path)
    const rows = table(fixture(path+'-reports.tsv'))
    const live = table(fixture(path+'-live.tsv'))
    assert.equal(rows.length,count)
    for(const side of ['reference','player']) {
      const w = sample[side]
      const match = writerReceipt(w.replay)
      assert.deepEqual([match.suite+'/'+match.name,match.source,w.end,w.stored],[path,side,end,count])
      pins.push(w.replay)
      const {NoRushOption,PrebuiltUnits,FogOfWar,UnitCap} = w.options
      assert.deepEqual([NoRushOption,PrebuiltUnits,FogOfWar,UnitCap],[noRush,built,fog,cap])
      const header = {
        scenario:{Options:w.options},sources:[{id:0}],
        armies:w.armies.map(a=>({id:a.id,sources:a.sources,setup:{
          ArmyName:a.name,PlayerName:a.player,Team:a.team,Faction:a.faction,
          StartSpot:a.start,Civilian:a.civilian,AIPersonality:a.personality
        }}))
      }
      const reports = checkCommands(side,w,rows).map((r,i)=>({...r,offset:+rows[i][side+'_offset']}))
      const check = (h,rs)=>verifySmallInputs(match,installed,h,rs)
      check(header,reports)
      const wrong = {...w.options,PrebuiltUnits:built==='On'?'Off':'On'}
      assert.throws(()=>check({...header,scenario:{Options:wrong}},reports))
      assert.throws(()=>check(header,reports.with(1,{...reports[1],offset:reports[1].offset+1})))
      assert.throws(()=>check(header,reports.slice(0,-1)))
      const states = [...live.map(r=>r.beat+' '+r[side+'_state']),...match.expected.shutdown.map(r=>r.beat+' '+r.state)]
      const checks = reports.map(r=>r.beat+' '+r.digest).join('\n')
      verifySmallStates(match,states.join('\n'),checks)
      assert.throws(()=>verifySmallStates(match,states.with(485,'485 changed').join('\n'),checks),/State at 485/)
    }
  }
  assert.deepEqual(rosterGroupNames(pins),['norush-reference','norush-player','open-reference','open-player'])
  assert.throws(()=>rosterGroupNames([pins[0],pins[0]]),/Duplicate/)
  assert.throws(()=>writerReceipt({...pins[1],sha256:pins[2].sha256}))
  const ordinary = table(fixture('T531/default-live.tsv'))
  const delayed = table(fixture('T531/norush-live.tsv'))
  assert.equal(delayed.findIndex((r,i)=>r.reference_state!==ordinary[i].reference_state),485)
})

test('T742 keeps all results and every verified stream for both settings and both installations',()=>{
  const rows = table(fixture('T742/readers.tsv'))
  const outcomes = table(fixture('T742/outcomes.tsv'))
  assert.deepEqual([rows.length,outcomes.length],[8,16])
  const files = {state:'stateSHA256',computed:'checkSHA256',lanes:'lanesSHA256',sync:'syncSHA256',registry:'registrySHA256'}
  const inputs = table(fixture('T677/trial-readers.tsv'))
  for(const [path] of settings) {
    const trial = json(path)
    for(const source of ['reference','player']) for(const kit of ['player','independent']) {
      const selected = rows.filter(r=>r.suite+'/'+r.name===path && r.source===source && r.kit===kit)
      assert.equal(selected.length,1)
      const [r] = selected
      const sample = inputs.find(t=>t.kit===kit)
      const w = trial[source], e = trial.readers[source==='reference'?'refSelf':'playerOnRef']
      assert.deepEqual([r.replay,r.manifest,r.exe,r.init],[w.replay.sha256,syrtis129Pins[kit],sample.readerExe,sample.init])
      for(const [key,pin] of Object.entries(files))assert.equal(r[key],e[pin])
      for(const key of ['launch','access','log'])assert.match(r[key],/^[a-f0-9]{64}$/)
      assert.deepEqual([+r.advances,+r.end,+r.states,+r.checks,+r.reports,+r.desyncs,+r.faults,+r.changedReads],
        [w.advances,w.end,w.end+3,w.stored,w.stored,0,e.scriptFaults,0])
      assert.equal(+r.warnings,Object.values(e.faults).reduce((a,b)=>a+b,0))
      const players = outcomes.filter(t=>t.name===r.name && t.source===source && t.kit===kit)
      assert.deepEqual(players.map(p=>({army:+p.army,result:p.result,beat:+p.beat})),e.sync.players)
    }
  }
})
