import assert from 'node:assert/strict'
import { linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import generation from '../spec/reference/fixtures/T538/generation.json' with { type:'json' }
import terrain from '../spec/reference/fixtures/T538/terrain.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { playerLauncher } from '../tools/local-launcher.mjs'
import { checkParameters, fieldName, fieldRecipe, sixName, verifyField } from '../tools/neroxis.mjs'
import { fields, generatedField, generatedTerrain, isGenerated, plateau, six } from '../tools/neroxis-field.mjs'
import { libraryLauncher, pickerWithField, playWithField } from '../tools/neroxis-launcher.mjs'
import { libraryPin, libraryPlan, sixEntry, sixSession, verifyLibrary } from '../tools/neroxis-library.mjs'
import { addSessionField, neroxis112, verifyPlayer } from '../tools/neroxis-player.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/T538/'+name+'.tsv', import.meta.url))
const {mapName,parameters,files} = fieldRecipe(sixName)
const map = '/maps/'+sixName+'/'+sixName+'.scmap'

test('T538 requires the signed 64-bit decimal seed and the exact six-start options together', () => {
  assert.equal(mapName, 'neroxis_map_generator_1.23.0_7g4ad7nrtbulw_ayeaeaajcucqagkz')
  const seed = Buffer.from('f9b801fdb19868bb','hex').readBigInt64BE().toString()
  assert.equal(seed, '-452609573432825669')
  const raw = JSON.stringify({parameters,mapName}).replace(JSON.stringify(seed),seed)
  assert.equal(checkParameters(raw,sixName).parameters.seed, seed)
  assert.equal(JSON.parse(raw).parameters.seed, JSON.parse(raw.replace('825669','825668')).parameters.seed)
  for (const bad of [raw.replace(seed,seed.slice(1)), raw.replace('825669','825668'), JSON.stringify(JSON.parse(raw)),
    raw.replace(seed,JSON.stringify(seed)), raw.replace(seed,seed+'.0'), raw.replace(seed,seed+',"seed":'+seed),
    raw.replace('POINT2','POINT4'),raw.replace('512','1024'),raw.replace(mapName,fieldName)]) {
    assert.throws(() => checkParameters(bad,sixName))
  }
  assert.throws(() => checkParameters(raw))
  for (const id of [sixName.toUpperCase(), sixName+'.v0001', sixName.replace('1.23.0','1.23.1'),
    sixName.replace('7g4ad7nrtbulw','azd74asom6luk')]) assert.throws(() => fieldRecipe(id), /Unsupported/)
  assert.deepEqual([files.length,files.reduce((n,r) => n+r.bytes,0),sha256(JSON.stringify(files))],
    [generation.fileCount,generation.bytes,generation.digest])
})

test('T538 requires T536 and rejects crossed inventories, aliases and wrong bytes', t => {
  const base = mkdtempSync(join(tmpdir(),'faf-six-'))
  t.after(() => rmSync(base,{recursive:true,force:true}))
  writeFileSync(join(base,'manifest.json'),'{}')
  assert.throws(() => libraryPlan(base), {expected:neroxis112,actual:sha256('{}')})
  assert.throws(() => verifyLibrary(base), /Installation manifest changed/)
  assert.throws(() => verifyPlayer(base,libraryPin), {code:'ERR_ASSERTION'})
  const folder = join(base,sixName)
  const path = r => join(folder,r.path)
  for (const r of fieldRecipe(fieldName).files) {
    mkdirSync(dirname(path(r)),{recursive:true})
    writeFileSync(path(r),'x')
  }
  assert.throws(() => verifyField(folder,fieldName), /Unexpected generated folder/)
  assert.throws(() => verifyField(folder,sixName), /inventory/)
  for (const r of fieldRecipe(fieldName).files) rmSync(path(r))
  for (const r of files) writeFileSync(path(r),Buffer.alloc(r === files[0] ? r.bytes : 1))
  assert.throws(() => verifyField(folder,sixName), /Unexpected contents/)
  linkSync(path(files[0]),join(base,'alias'))
  assert.throws(() => verifyField(folder,sixName), /Shared generated file/)
})

test('T538 appends the six armies once after the four and preserves exact terrain lookups', () => {
  assert.deepEqual(fields,[plateau,six])
  assert.deepEqual([generatedField(generatedTerrain),generatedField(map)],fields)
  for (const bad of [map.toUpperCase(),map.replace(sixName,fieldName),six.scenarioFile,map+'.v0001']) {
    assert.equal(isGenerated(bad),false)
    assert.equal(generatedField(bad),undefined)
  }
  const old = Buffer.from(['local fields = {',...Array(61).fill('    {},'),'}','local personalities = {}'].join('\n'))
  const single = addSessionField(old)
  const both = sixSession(single)
  const row = '    {"'+six.scenarioFile+'","'+map+'",{"ARMY_1","ARMY_2","ARMY_3","ARMY_4","ARMY_5","ARMY_6"}},'
  assert.equal(both.toString(),single.toString().replace('\n}\n','\n'+row+'\n}\n'))
  assert.throws(() => sixSession(old))
  assert.throws(() => sixSession(both))
})

test('T538 keeps picker points in save order and both sets of expansion measurements separate', () => {
  const entry = sixEntry()
  assert.deepEqual([entry.title,entry.side,entry.slots,entry.wet,entry.series],['Syrtis Six',512,6,true,'Neroxis'])
  assert.deepEqual(entry.starts,[[1,278.5,493.5],[2,233.5,18.5],[3,216.5,429.5],
    [4,295.5,82.5],[5,123.5,360.5],[6,388.5,151.5]])
  const markers = rows('markers'), hints = rows('marker-hints')
  for (const kind of ['mass','hydro']) {
    assert.deepEqual(entry[kind],markers.filter(r => r.kind === kind).map(r => [+r.x,+r.z]))
  }
  assert.equal(new Set([...markers,...hints].map(r => r.name)).size,89)
  const keys = list => list.map(({name,x,y,z}) => [name,x,y,z])
  assert.deepEqual(keys(hints.slice(1,5)),keys(hints.slice(5)))
  assert.deepEqual(hints.slice(1).map(r => r.type),[...Array(4).fill('Large Expansion Area'),...Array(4).fill('Expansion Area')])
})

test('T538 embeds two inventories in order in each launcher and preserves the one-field input', () => {
  assert.equal(libraryPin,'8e3baac83b0e64aedc9f756eeb3385799e8c90aae09f25f0180db017abb7fd30')
  for (const [name,expected] of [
    ['Play.ps1','acd142c0fa8fdb3fc6e386a19a57584d552647b1dd78a627f7f46dcc500db74d'],
    ['Maps.ps1','53bd37c1391715f26012da96d7511b35a6afb012f4f808163d609fd87974c977']
  ]) {
    const source = readFileSync(new URL('../runtime/'+name,import.meta.url))
    const earlier = name === 'Play.ps1' ? playWithField(playerLauncher(name,source)) : pickerWithField(source)
    const output = libraryLauncher(earlier,name,fields)
    assert.equal(sha256(output),expected)
    assert(!earlier.includes(sixName))
    const text = output.toString()
    assert(text.includes("$generatedNames=@('"+fieldName+"','"+sixName+"')"))
    const parts = text.split("    $generatedId='").slice(1)
    assert.equal(parts.length,2)
    fields.forEach(({id,scenarioFile},i) => {
      assert(parts[i].startsWith(id+"'"))
      assert(text.includes("$entry.scenarioFile -cne '"+scenarioFile+"'"))
      for (const r of fieldRecipe(id).files) assert(parts[i].includes(r.path+"','"+r.bytes+'/'+r.sha256))
    })
    assert.throws(() => libraryLauncher(output,name,fields), /Unexpected Player template/)
    assert.throws(() => libraryLauncher(earlier,name,[six]))
  }
})

test('T538 measures the whole playable square and six additional path blockers', () => {
  let pos = 0
  for (const section of rows('sections')) {
    assert.equal(+section.offset,pos)
    pos += +section.bytes
  }
  assert.equal(pos,files.find(r => r.path.endsWith('.scmap')).bytes)
  const codes = rows('terrain')
  assert.deepEqual(codes.map(r => [+r.code,+r.cells,+r.playable]),terrain.terrainCodes.map(r => r.slice(0,3)))
  assert.equal(codes.reduce((n,r) => n + +r.playable,0),512**2)
  const placed = rows('props').filter(r => r.source === 'placed')
  assert.equal(placed.reduce((n,r) => n + +r.count,0),1920)
  const blockers = rows('blocking')
  assert.deepEqual(blockers.map(r => +r.ordinal),[1915,1916,1917,1918,1919,1920])
  const [rock,sea] = rows('extra-props')
  assert.deepEqual(blockers.map(r => r.prop),[rock,rock,sea,sea,rock,rock].map(r => r.prop))
  for (const r of [rock,sea]) {
    assert.equal(r.BlockPath,'true')
    assert.equal(blockers.filter(b => b.prop === r.prop).length,+r.count)
  }
  assert.equal(rows('textures').filter(r => r.T525 === 'yes').length,terrain.uniqueTextures)
})
