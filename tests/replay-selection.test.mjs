import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { project } from '../tools/runtime.mjs'
import { sha256 } from '../tools/files.mjs'
import {
  edition, resolvePaths, fieldIdentity, recordingIdentity, readRecording
} from '../tools/replay/selection.mjs'

test('all and only published edition hashes have fixed version and launcher labels', () => {
  const text=readFileSync(join(project,'spec/reference/fixtures/L43/method.md'),'utf8')
  const approved=text.split('\n').filter(s=>s.startsWith('| sim-')).map(row=>row.split('|').slice(1,4).map(x=>x.trim()))
  assert.equal(approved.length,7)
  for(const [build,launcher,pin] of approved) {
    assert.deepEqual(edition(pin.slice(1,-1)),{build,launcher})
  }
  assert.throws(()=>edition('0'.repeat(64)),/manifest/i)
})

test('path checks exclude redirects, device paths, streams and overlapping directories before launch', () => {
  const args=['skirmish','C:/data/game.scfareplay','D:/one','D:/second copy','E:/fresh']
  const ok = input => resolvePaths(input,'C:/project/.tools-build/src','C:/base',['C:','D:','E:'])
  assert.equal(ok(args).second,'D:\\second copy')
  assert.equal(ok(args.with(1,'../game.scfareplay')).replay,'C:\\game.scfareplay')
  for(const [i,value] of [[0,'peer'],[1,'https://host/game.scfareplay'],[1,'\\\\host\\a\\x.scfareplay'],
    [1,'C:/data/file:game.scfareplay'],[1,'C:/data/game.fafreplay'],[1,'D:/one/x.scfareplay'],
    [1,'C:game.scfareplay'],[2,'D:/two./bad'],[2,'//?/C:/any'],[2,'D:/dir/aux.tmp'],[3,'D:/ONE'],
    [3,'D:/one/two'],[3,'R:/mapped'],[4,'D:/one/out'],[4,'C:/project/.tools-build/src/out'],[4,'']]) {
    assert.throws(()=>ok(args.with(i,value)),value)
  }
  for(const input of [[],args.slice(1),args.concat('extra')]) assert.throws(()=>ok(input),/usage/i)
})

const path='/maps/small.v0001/small'
const names=[path+'.scmap',path+'_scenario.lua',path+'_save.lua',path+'_script.lua']
const entry={id:'small',scenarioFile:names[1],title:'Small',slots:2}
function fixture() {
  const files=names.map((name,i)=>({path:'content'+name,bytes:i+1,sha256:sha256(name)}))
  const manifest={scenarios:[entry],files}
  const scenario={map:names[0],name:'Small',Options:{ScenarioFile:names[1]},save:names[2],script:names[3]}
  const header={version:3840,seed:19,terrain:names[0],scenario,mods:{},sources:[{id:0}],
    armies:[1,2].map((StartSpot,id)=>({id,setup:{StartSpot}}))}
  const data=Buffer.from('synthetic')
  const decoded={producer:'local',container:{encoding:'raw'},stream:{size:data.length,header:3,advances:{1:2},
    sha256:sha256(data),commands:2,delta:2},issues:[],orders:[],header,closure:{finalAdvance:true,endGame:false},
    records:[{offset:3,size:3},{offset:6,size:3}]}
  return {manifest,header,data,decoded}
}

test('field identity binds four installed files and each occupied start', () => {
  const {header,manifest}=fixture()
  assert.deepEqual(fieldIdentity(manifest,header).files,manifest.files)
  for(const change of [
    f=>f.header.terrain='other', f=>f.header.scenario.Options.ScenarioFile='../x',
    f=>f.header.scenario.script='other', f=>f.header.scenario.save='other',
    f=>f.header.armies[0].setup.StartSpot=2, f=>f.header.armies[0].setup.StartSpot=3,
    f=>f.manifest.files.pop(), f=>f.manifest.scenarios=[]
  ]) {
    const data=fixture()
    change(data)
    assert.throws(()=>fieldIdentity(data.manifest,data.header))
  }
})

test('strict admission binds both byte regions and complete unit advances', () => {
  const {decoded,data}=fixture()
  const id=recordingIdentity(decoded,data)
  assert.deepEqual(id.header,{bytes:3,sha256:sha256(data.subarray(0,3))})
  assert.deepEqual(id.commands,{bytes:6,sha256:sha256(data.subarray(3))})
  for(const change of [
    f=>f.data[1]++, f=>f.decoded.records.pop(), f=>f.decoded.stream.advances={2:1},
    f=>f.decoded.issues.push({}), f=>f.decoded.closure.finalAdvance=false,
    f=>f.decoded.container.encoding='zstd', f=>f.header.armies.pop(), f=>f.header.version=3839,
    f=>f.header.mods={x:true}, f=>f.header.sources=[], f=>f.header.sources.push({id:1},{id:2})
  ]) {
    const f=fixture()
    change(f)
    assert.throws(()=>recordingIdentity(f.decoded,f.data))
  }
  assert.throws(()=>readRecording(data,'local'))
})

test('three sources require three native armies for cross-build playback', () => {
  const {decoded,header,data}=fixture()
  header.sources.push({id:1},{id:2})
  decoded.producer='native-peer'
  assert.throws(()=>recordingIdentity(decoded,data))
  header.armies.push({id:2})
  assert.equal(recordingIdentity(decoded,data).sources,3)
  for(const producer of ['local','lan','skirmish']) {
    assert.throws(()=>recordingIdentity({...decoded,producer},data))
  }
  header.sources.pop()
  assert.throws(()=>recordingIdentity(decoded,data))
})
