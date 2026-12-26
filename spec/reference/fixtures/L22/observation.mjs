import assert from 'node:assert/strict'
import {Reader,scrKeys} from '../../../../tools/replay/binary.mjs'

export const laneHeader='beat,new_entities,new_units,entity_updates,unit_updates,delete_ids,erase_ids,army_updates,new_grids,' +
  'command_new,command_updates,command_removed,command_released,decals_add,decals_remove,cam_shakes,' +
  'cam_follows,pose_updates,audio_requests,playable_rects,print_lines,extra_unit_data,desyncs,' +
  'entity_update_bytes,unit_update_bytes,army_update_bytes,lua_sync_bytes'

function decimal(value){
  assert(/^(?:0|[1-9][0-9]*)$/.test(value)&&Number.isSafeInteger(Number(value)),'invalid lane')
  return Number(value)
}

function observeSync(bytes,beat,seen,bare){
  const reader=new Reader(bytes)
  const sync=reader.scr()
  reader.finish()
  assert(typeof sync==='object','invalid sync payload')
  if(sync?.GameEnded)seen.gameEnded.push(beat)
  if(sync?.GameResult===undefined)return
  assert(sync.GameResult&&typeof sync.GameResult==='object','invalid results')
  const armies=new Set()
  for(const key of scrKeys(sync.GameResult)){
    const entry=sync.GameResult[key]
    assert(entry&&typeof entry==='object','invalid result entry')
    const keys=scrKeys(entry)
    assert(keys.includes(1)&&keys.includes(2),'missing result fields')
    const army=entry[1],result=entry[2]
    assert(Number.isInteger(army)&&army>=1&&army<=4&&!armies.has(army),'invalid army')
    armies.add(army)
    assert(typeof result==='string'&&result.trim(),'invalid result')
    const label=bare ? (/^(?:victory|defeat|draw)$/.test(result)?result:'other') :
      (/^(?:victory 10|defeat -10|draw 0)$/.test(result)?result.split(' ')[0]:'other')
    seen.results.push([beat,army,label])
  }
}

export function auditFrames(lanes,bytes){
  return readFrames(lanes,bytes,586,false)
}

export function auditVariantFrames(lanes,bytes,expected){
  assert(expected===583||expected===586,'unrecognized L23 span')
  return readFrames(lanes,bytes,expected,true)
}

function readFrames(lanes,bytes,expected,bare){
  const [first,...rows]=lanes.replaceAll('\r\n','\n').split('\n')
  assert.equal(first,laneHeader)
  assert.equal(rows.pop(),'')
  assert.equal(rows.length,expected)
  const commands={added:[],updated:[],removed:[],released:[]}
  const observation={beats:rows.length,frames:0,syncBytes:0,commands,desyncs:[],gameEnded:[],results:[]}
  let position=0
  for(const [beat,row] of rows.entries()){
    const columns=row.split(',').map(decimal)
    assert.equal(columns.length,27)
    assert.equal(columns[0],beat)
    for(const [i,events] of Object.values(commands).entries()){
      if(columns[9+i])events.push([beat,columns[9+i]])
    }
    if(columns[22])observation.desyncs.push([beat,columns[22]])
    const length=columns[26]
    if(!length)continue
    assert(length<=16*1024*1024&&position+8+length<=bytes.length,'invalid sync length')
    assert.equal(bytes.readUInt32LE(position),beat)
    assert.equal(bytes.readUInt32LE(position+4),length)
    position+=8
    observeSync(bytes.subarray(position,position+length),beat,observation,bare)
    observation.frames++
    observation.syncBytes+=length
    position+=length
  }
  assert.equal(position,bytes.length)
  return observation
}

const archives='ambience editor effects env loc_us lua meshes mods mohodata moholua objects projectiles props schook skins textures units'.split(' ')
const normalize=name=>name.toLowerCase().replaceAll('\\','/')
const directories='effects schook env meshes projectiles props units'.split(' ')

export function auditMounts(log,disk,stockRoot,privateRoot){
  const stock=normalize(stockRoot),local=normalize(privateRoot)
  const roots=archives.map(name=>stock+'/gamedata/'+name+'.scd')
  const expected=roots.map(name=>[name,'/']).concat([[stock+'/maps','/maps/'],[stock+'/fonts','/fonts/'],[local+'/scfa','/scfa/']])
  const lines=log.map(normalize)
  const requireAll=(pattern,values)=>{
    const found=lines.filter(line=>line.includes(pattern))
    assert(found.length===values.length&&values.every((value,i)=>found[i]===value),'unexpected mount or replacement')
  }
  requireAll('disk: addsearchpath:',expected.map(([file,dir])=>"info: disk: addsearchpath: '"+file+"', exposed as '"+dir+"'"))
  requireAll('engine hooks:',['info: engine hooks: '+local+'/scfa mounted at /scfa'])
  requireAll('faf lua:',['info: faf lua: 0 files replaced, 0 kept as faf has them'])
  const operations={},used=new Set(),mapFiles=new Set()
  const required=new Set(['map '+local+'/stock.lua','open '+local+'/input.scfareplay','read '+local+'/scfa-lua.nx2/manifest.txt'])
  const terrain=stock+'/maps/scmp_039/scmp_039'
  const allowedMaps=new Set(['.scmap','_scenario.lua','_save.lua','_script.lua'].map(ext=>terrain+ext))
  for(const source of disk){
    const line=normalize(source)
    const i=line.indexOf(' '),op=line.slice(0,i),file=line.slice(i+1)
    assert(['map','open','stat','read','list','listed'].includes(op),'unexpected operation')
    assert(file&&file.trim()===file&&!/[\x00-\x1f]|\/\/|(?:^|\/)\.{1,2}(?:\/|$)|[. ](?:\/|$)/.test(file),'invalid path')
    assert(!file.replace(/^[a-z]:\//,'').includes(':'),'invalid stream')
    operations[op]=(operations[op]??0)+1
    if(required.delete(line))continue
    if(op==='list'){
      const match=/^\/([a-z]+)\/ \*\.(lua|bp) recursive$/.exec(file)
      assert(match&&[...directories,'scfa'].includes(match[1]),'unrecognized list')
    }else if(op==='listed'){
      assert(file.startsWith('/')&&directories.includes(file.split('/')[1]),'unrecognized entry')
    }else if(allowedMaps.has(file)){
      mapFiles.add(file)
    }else{
      const provider=roots.find(root=>file.startsWith(root+'/')&&file.length>root.length+1)
      assert(provider,'unexpected provider')
      used.add(provider)
    }
  }
  assert(!required.size&&mapFiles.has(terrain+'.scmap'),'missing input')
  return {mounts:expected.length,archives:used.size,mapFiles:mapFiles.size,operations}
}
