import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { matchPlan } from '../tools/match.mjs'
import { matchTimeoutSeconds } from '../tools/headless-match.mjs'
import { checkParameters, fieldRecipe } from '../tools/neroxis.mjs'
import { sevenFields, threeFields } from '../tools/neroxis-field.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'
import { validateScenarios } from '../tools/runtime.mjs'

const file = path => new URL('../spec/reference/fixtures/T599/' + path,import.meta.url)
const content = path => readFileSync(file(path),'utf8').replaceAll('\r\n','\n')
const rows = path => table(file(path+'.tsv'))
const json = path => JSON.parse(content(path+'.json'))
const first = { id:duel.id, title:duel.title, slots:duel.starts.length, scenarioFile:duel.expected.scenarioFile }
const manifest = { scenarios:[first,...sevenFields] }
const fields = rows('fields')
const trials = rows('setups')
const roster = rows('rosters')
const counts = new Map([[10,[120,10,1870,10]],[12,[120,10,1574,6]],[14,[140,10,2206,6]],[16,[160,12,1672,6]]])

test('T599 binds the exact generator names, 64-bit seeds and seven files on four larger fields',()=>{
  assert.equal(fields.length,4)
  assert.deepEqual(sevenFields.map(f=>f.slots),[4,6,8,10,12,14,16])
  assert.deepEqual(validateScenarios(manifest.scenarios),manifest.scenarios)
  for(const r of fields){
    const n=+r.starts, folder=n+'/'
    const field=sevenFields.find(s=>s.slots===n)
    assert.equal(field.id,r.mapName)
    assert.equal(field.scenarioFile,r.scenarioFile)
    const recipe=fieldRecipe(field.id)
    assert.equal(sha256(content(folder+'map.json')),r.mapJsonSHA256)
    assert.equal(sha256(content(folder+'starts.tsv')),r.startsSHA256)
    const {version,parameters,mapName,files}=recipe
    assert.equal(version,'1.23.0')
    assert.deepEqual({version,parameters,mapName},json(folder+'parameters'))
    const exactSeed=String(384000000000000000n+BigInt(n))
    assert.equal(r.mapSeed,exactSeed)
    assert.equal(parameters.seed,exactSeed)
    assert.deepEqual([parameters.mapSize,parameters.spawnCount,parameters.numTeams,parameters.mode.terrainSymmetry],
      [512,n,2,'POINT2'])
    const parsed=JSON.stringify({parameters,mapName}).replace('"'+exactSeed+'"',exactSeed)
    assert.deepEqual(checkParameters(parsed,mapName),{parameters,mapName})
    assert.throws(()=>checkParameters(parsed.replace(exactSeed,String(Number(exactSeed))),mapName))
    assert.throws(()=>fieldRecipe(field.id.toUpperCase()))
    assert.equal(files.length,7)
    assert.equal(new Set(files.map(f=>f.path.toLowerCase())).size,7)
    assert.equal(sha256(JSON.stringify(files)),r.fieldLedgerSHA256)
    assert.equal(files.reduce((t,v)=>t+v.bytes,0),+r.bytes)
    assert.equal(files.find(f=>f.path===mapName+'_scenario.lua').sha256,r.scenarioSHA256)
    assert.equal(files.find(f=>f.path===mapName+'.scmap').sha256,r.scmapSHA256)
    for(const run of ['generation','repeat']){
      const receipt=json(folder+run)
      assert.deepEqual([receipt.fileCount,receipt.bytes,receipt.digest],[7,+r.bytes,r.fieldLedgerSHA256])
    }
  }
})

test('T599 distinguishes mirrored starts and measured deposits from save-only groups and civilians',()=>{
  for(const r of fields){
    const n=+r.starts, folder=n+'/'
    const layout=json(folder+'layout'), slots=rows(folder+'starts'), markers=rows(folder+'markers')
    assert.equal(slots.length,n)
    assert.equal(new Set(slots.map(s=>[s.x,s.z].join('/'))).size,n)
    assert.deepEqual(layout.playable,[0,0,512,512])
    assert.deepEqual(layout.extras,['ARMY_17','NEUTRAL_CIVILIAN'])
    const groups=rows(folder+'army-rows')
    assert.equal(groups.length,+r.emptySavedArmies)
    assert(groups.every(g=>g.emptyInitialGroup==='1'))
    assert.equal(groups.filter(g=>g.scenarioRole==='start').length,n)
    const kind=k=>markers.filter(m=>m.kind===k)
    assert.deepEqual(kind('spawn').map(m=>[m.name,m.x,m.y,m.z]),slots.map(s=>[s.name,s.x,s.y,s.z]))
    assert.deepEqual([kind('mass').length,kind('hydro').length,layout.placements,rows(folder+'blocking').length],counts.get(n))
    for(const [i,s] of slots.entries()){
      const other=slots[i^1]
      assert.deepEqual([+s.slot,s.name,s.opposite_slot],[i+1,'ARMY_'+(i+1),other.slot])
      assert.deepEqual([+s.x + +other.x,+s.z + +other.z],[512,512])
      assert.deepEqual([+s.norushradius,+s.offsetX,+s.offsetY],[50,0,0])
      assert.equal(s.bank,+s.z<256?'north':'south')
      if(i%2===0)assert.equal(s.bank,n===16?'south':'north')
    }
  }
})

test('T599 reconstructs all eight setups with one-based seat colours and exact typed settings',()=>{
  const settings=rows('settings')
  assert.equal(settings.length,33)
  const defaults=Object.fromEntries(settings.map(r=>[r.key,r.type==='boolean'?JSON.parse(r.value):r.value]))
  assert.deepEqual(trials.map(t=>+t.occupied).sort((a,b)=>a-b),[9,10,11,12,13,14,15,16])
  for(const r of trials){
    const {request,match}=rosterPlan(manifest,r.case)
    assert.deepEqual([request.focus,request.seed,request.limit],[-1,4165,28000])
    assert.equal(matchTimeoutSeconds(request),3600)
    assert.equal(matchTimeoutSeconds({...request,scenarioFile:threeFields[0].scenarioFile}),900)
    assert.equal(matchTimeoutSeconds({...request,players:request.players.slice(0,8)}),900)
    assert.equal(matchTimeoutSeconds({...request,players:Array(17)}),900)
    assert.equal(matchTimeoutSeconds(rosterPlan(manifest,'eight').request),900)
    assert.deepEqual(request.options,defaults)
    assert.equal(sha256(JSON.stringify(defaults)),r.compactDefaultsSHA256)
    assert.equal(sha256(JSON.stringify(request,null,2)),r.requestSHA256)
    assert.equal(match.length,+r.matchBytes)
    assert.equal(sha256(match),r.matchSHA256)
    const map=fields.find(f=>f.mapName===r.mapName)
    assert.equal(request.scenarioFile,map.scenarioFile)
    assert.equal(r.fieldLedgerSHA256,map.fieldLedgerSHA256)
    const seats=roster.filter(s=>s.case===r.case)
    assert.equal(seats.length,+r.starts)
    assert.equal(request.players.length,+r.occupied)
    assert.equal(+r.expectedArmyRows,request.players.length+2)
    assert.equal(new Set(request.players.map(p=>p.name)).size,+r.occupied)
    for(const [i,s] of seats.entries()){
      if(i===request.players.length){
        assert.deepEqual([s.slot,s.player,s.startSpot],[r.closed,'-','-'])
        continue
      }
      const slot=i+1
      assert.deepEqual(request.players[i],{army:slot,name:s.player,faction:+s.faction,team:+s.team,personality:s.personality})
      assert.deepEqual([s.player,+s.team,+s.startSpot,+s.playerColor,+s.armyColor],['Test'+slot,2+i%2,slot,slot,slot])
    }
  }
})

test('T599 rejects excess occupation, old catalogs and substituted title, path, count and seed',()=>{
  for(const field of sevenFields.slice(threeFields.length)){
    const count=field.slots, name=trials.find(r=>+r.occupied===count).case
    assert.throws(()=>rosterPlan({scenarios:[first,...threeFields]},name))
    const players=Array.from({length:count+1},()=>({faction:1,team:1,personality:'easy'}))
    assert.throws(()=>matchPlan([{scenario:field.id,players}],manifest.scenarios))
    for(const bad of [{title:'Other'},{slots:count-1},{scenarioFile:threeFields[0].scenarioFile},
      {id:field.id.toUpperCase()},{id:field.id.replace('avkd','cvkd')}]){
      assert.throws(()=>validateScenarios([first,{...field,...bad}]))
    }
  }
  assert.throws(()=>validateScenarios([first,{id:'side',title:'Side',slots:10,scenarioFile:'/maps/side.v0001/side_scenario.lua'}]))
})
