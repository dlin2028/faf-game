import assert from 'node:assert/strict'
import test from 'node:test'
import { readReplay } from '../tools/replay.mjs'
import { concat, z, int, frame, blob, callback } from './helpers/encode.mjs'
import catalog from '../spec/reference/fixtures/T01/settings.json' with {type:'json'}

const data = {producer:'skirmish',profile:'advance-eof'}
const scenario = '/maps/arena.v0001/arena'
const choices = Object.fromEntries(catalog.options.map(x=>[x.key,x.default]))
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const complete = [
  callback('ToggleSelfDestruct',{owner:1,noDelay:false},[0]),
  callback('ModeratorEvent',{From:1,Message:'untrusted text'}),
]

function record({change,action=complete,version=3840,name='West',timeout=-1,owner=0,mods={}}={}) {
  const labels = new Map([[1,'ARMY_3'],[2,'ARMY_2'],[3,'ARMY_1']])
  const scene = {
    map:scenario+'.scmap',save:scenario+'_save.lua',script:scenario+'_script.lua',
    Configurations:{standard:{teams:new Map([[1,{name:'FFA',armies:labels}]])}},
    Options:{...choices,ScenarioFile:scenario+'_scenario.lua',ScfaSimFixes:fixes}
  }
  const seats = [3,1].map((pos,i)=>({
    StartSpot:pos, PlayerColor:pos, ArmyColor:pos, Human:i===0, Faction:i+1, Team:i+2,
    PlayerName:i?'CPU1':'West', ArmyName:labels.get(pos), Civilian:false, Ready:true, AIPersonality:i?'easy':''
  }))
  change?.(scene,seats,labels)
  return concat(
    z('Supreme Commander v1.50.'+version),z('\r\n'),z('Replay v1.9\r\n'+scene.map),
    z('\r\n\x1a'),blob(mods),blob(scene),Buffer.of(1),z(name),int(timeout),Buffer.of(0,seats.length),
    ...seats.map(s=>concat(blob(s),Buffer.of(owner,255))),int(789),
    frame(1,Buffer.of(0)),...action,frame(0,int(1))
  )
}

test('desktop game profile checks a sparse roster, the actual army names and two inert envelopes',()=>{
  const r=readReplay(record(),data)
  assert.equal(r.playbackAuthorized,false)
  assert.equal(r.producer,'skirmish')
  assert.equal(r.records[1].callback,'ToggleSelfDestruct')
  assert.deepEqual(r.records[1].entities,[0])
  assert.equal(r.records[2].callback,'ModeratorEvent')
  assert.equal(r.records[2].args.Message,'untrusted text')
  assert.equal(r.header.armies[0].setup.StartSpot,3)
  assert.equal(r.header.armies[0].setup.ArmyName,'ARMY_1')
  assert.equal(r.closure.complete,false)
  for (const producer of ['local','lan','peer']) assert.throws(()=>readReplay(record(),{...data,producer}))
  const alternate=record({change:(s,a)=>{
    a[0].Team=a[1].Team=1
    a[1].AIPersonality='rushcheat'
    s.Options.UnitCap='250'
    s.Options.FafInstantAssist='On'
  }})
  assert.deepEqual(readReplay(alternate,data).issues,[])
})

test('reject a skirmish from a different FAF revision before interpreting its settings',()=>{
  assert.throws(()=>readReplay(record({version:3839}),data),{code:'VERSION'})
})

test('reject unrecognized authority, option types, safety settings and inconsistent army assignments',()=>{
  const invalid=[
    {owner:1},{owner:255},{timeout:0},{name:'visitor'},{mods:{test:true}},
    ...[
      s=>{s.Options.NoRushOption=1},s=>{s.Options.Victory='wrong'},s=>{s.Options.AutoTeams='manual'},
      s=>{s.Options.CheatsEnabled='true'},s=>{s.Options.AllowObservers=true},s=>{delete s.Options.Score},
      s=>{s.Options.Extra=1},s=>{delete s.Options.ScfaSimFixes},s=>{s.Options.ScenarioFile='/other.lua'},
      s=>{s.save='/another.lua'},s=>{s.script='/other_script.lua'},s=>{delete s.Configurations},
      (s,a,m)=>m.set(2,'ARMY_3'),(s,a,m)=>m.set(2,{}),(s,a,m)=>{m.delete(2);m.set('2','ARMY_2')},
      (s,a)=>a.pop(),(s,a)=>a.reverse(),(s,a)=>a.push({...a[1]}),
      (s,a)=>a.splice(1,0,{...a[1],StartSpot:2,ArmyColor:2,PlayerColor:2,ArmyName:'ARMY_2',PlayerName:'CPU2'}),
      (s,a)=>{a[1].Team=a[0].Team},(s,a)=>{a[0].PlayerName='guest'},(s,a)=>{a[0].AIPersonality='easy'},
      ...[{Human:true},{Team:0},{Faction:5},{ArmyName:'ARMY_2'},{ArmyColor:2},{PlayerColor:2},
        {OwnerID:'1'},{AIPersonality:'other'},{Ready:false},{Civilian:true},{PlayerName:'CPU3'},{StartSpot:0}]
        .map(patch=>(s,a)=>Object.assign(a[1],patch))
    ].map(change=>({change}))
  ]
  for(const [i,opts] of invalid.entries()) {
    const bytes=record(opts)
    assert.throws(()=>readReplay(bytes,data),/AUTHORITY|UNSUPPORTED|ARMY|SCENARIO/,'invalid header '+i)
  }
})

test('only the observed local commander request and inert events are supported',()=>{
  for(const action of [
    callback('ToggleSelfDestruct',{owner:1,noDelay:false},[1]),
    callback('ToggleSelfDestruct',{owner:1,noDelay:false},[0,1]),
    callback('ToggleSelfDestruct',{owner:2,noDelay:false},[0]),
    callback('ToggleSelfDestruct',{owner:1,noDelay:true},[0]),
    callback('ToggleSelfDestruct',{owner:1,noDelay:false,extra:true},[0]),
    callback('ModeratorEvent',{From:2,Message:'text'}),
    callback('ModeratorEvent',{From:1,Message:'text'},[0]),
    callback('ModeratorEvent',{From:1,Message:''}),
    callback('ModeratorEvent',{From:1,Message:'text',extra:1}),
    callback('unlisted',{})
  ]) {
    const bytes=record({action:[action]})
    assert.throws(()=>readReplay(bytes,data),/UNSUPPORTED/)
    const result=readReplay(bytes,{...data,diagnostic:true})
    assert.equal(result.issues.length,1)
    assert.equal(result.playbackAuthorized,false)
  }
})
