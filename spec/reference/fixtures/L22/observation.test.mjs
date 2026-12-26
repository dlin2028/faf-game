import assert from 'node:assert/strict'
import {test} from 'node:test'
import {auditFrames,auditMounts} from './observation.mjs'

const columns='beat,new_entities,new_units,entity_updates,unit_updates,delete_ids,erase_ids,army_updates,new_grids,' +
  'command_new,command_updates,command_removed,command_released,decals_add,decals_remove,cam_shakes,' +
  'cam_follows,pose_updates,audio_requests,playable_rects,print_lines,extra_unit_data,desyncs,' +
  'entity_update_bytes,unit_update_bytes,army_update_bytes,lua_sync_bytes'
const table=(...items)=>Buffer.concat([Buffer.from([4]),...items,Buffer.from([5])])
const word=s=>Buffer.concat([Buffer.from([1]),Buffer.from(s),Buffer.from([0])])
const number=n=>{const buf=Buffer.alloc(5);buf.writeFloatLE(n,1);return buf}
const result=army=>table(number(1),number(army),number(2),word('defeat -10'))
const gameResult=(...results)=>table(word('GameResult'),table(...results.flatMap((entry,i)=>[number(i+1),entry])))
function sample(last=table(),beat=585,command=1){
  const rows=[columns]
  const head=Buffer.alloc(8)
  head.writeUInt32LE(beat)
  head.writeUInt32LE(last.length,4)
  for(let b=0;b<586;b++){
    const fields=columns.split(',').map(()=>0)
    fields[0]=b
    if(b===256)fields[9]=command
    if(b===51)fields[22]=1
    if(b===585)fields[26]=last.length
    rows.push(fields.join(','))
  }
  return [rows.join('\r\n')+'\r\n',Buffer.concat([head,last])]
}

test('commands, desyncs, game over and results are distinct observations',()=>{
  const r=auditFrames(...sample())
  assert.deepEqual(r,{beats:586,frames:1,syncBytes:2,commands:{added:[[256,1]],updated:[],removed:[],released:[]},
    desyncs:[[51,1]],gameEnded:[],results:[]})
  const ended=auditFrames(...sample(table(word('GameEnded'),Buffer.from([3,1]))))
  assert.deepEqual(ended.gameEnded,[585])
  assert.deepEqual(ended.results,[])
  const resultOnly=auditFrames(...sample(gameResult(result(4))))
  assert.deepEqual(resultOnly.gameEnded,[])
  assert.deepEqual(resultOnly.results,[[585,4,'defeat']])
})

test('malformed lanes and Sync packets cannot yield a clean observation',()=>{
  const [rows,bytes]=sample()
  for(const bad of [rows.trimEnd(),rows.replace('new_units','entities'),rows.replace('585,','589,'),
    rows.replace('585,','0,585,'),rows.replace('585,','0585,'),rows.replace('585,','585,-1,'),
    rows.replace('585,','585,9007199254740992,')])assert.throws(()=>auditFrames(bad,bytes))
  for(const bad of [bytes.subarray(0,8),Buffer.concat([bytes,bytes]),Buffer.from([])])assert.throws(()=>auditFrames(rows,bad))
  assert.throws(()=>auditFrames(...sample(table(),584)))
  for(const k of [-1,'02','1e0','9007199254740992'])assert.throws(()=>auditFrames(...sample(table(),585,k)))
  for(const payload of [Buffer.from([1]),Buffer.from([2,2]),number(3),gameResult(number(3)),gameResult(result(0)),
    gameResult(result(5)),gameResult(result(1),result(1)),table(word('GameResult'),word('bad'))])
    assert.throws(()=>auditFrames(...sample(payload)))
})

const names='ambience editor effects env loc_US lua meshes mods mohodata moholua objects projectiles props schook skins textures units'.split(' ')
const game='root',local='lab'
const mounts=[...names.map(n=>['root/gamedata/'+n+'.scd','/']),['root/maps','/maps/'],['root/fonts','/fonts/'],['lab/scfa','/scfa/']]
const log=mounts.map(([file,root])=>"info: DISK: AddSearchPath: '"+file+"', exposed as '"+root+"'")
  .concat(['info: engine hooks: lab/scfa mounted at /scfa','info: FAF Lua: 0 files replaced, 0 kept as FAF has them'])
const disk=['map lab/stock.lua','open lab/input.scfareplay','read lab/scfa-lua.nx2/manifest.txt',
  'map root/gamedata/lua.scd/lua/start.lua','open root/maps/scmp_039/scmp_039.scmap',
  'list /scfa/ *.lua recursive','listed /effects/test.bp']

test('require the independent root order and account for every operation',()=>{
  const check=(l,d)=>auditMounts(l,d,game,local)
  assert.deepEqual(check(log,disk),{mounts:20,archives:1,mapFiles:1,operations:{map:2,open:2,read:1,list:1,listed:1}})
  for(const bad of [log.slice(1),log.toReversed(),log.concat(log[0]),log.slice(0,-1),
    log.map(l=>l.replace('0 files','1 files')),log.map(l=>l.replace('lab/scfa','carried.nx2'))])
    assert.throws(()=>check(bad,disk))
  for(const bad of ['map lab/scfa/hook.lua','read lab/scfa-lua.nx2/other','read root/gamedata/lua.scd/../replacement',
    'read root/gamedata/lua.scd/other:stream','stat other/data','map root/maps/scmp_039/other.lua',
    'listed /scfa/hook.lua','open lab/stock.lua','unknown /lua/','map root/gamedata/loc.scd/thing'])
    assert.throws(()=>check(log,disk.concat(bad)),bad)
})
