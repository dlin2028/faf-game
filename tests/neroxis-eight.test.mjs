import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { playerLauncher } from '../tools/local-launcher.mjs'
import { checkParameters, eightName, fieldRecipe } from '../tools/neroxis.mjs'
import { eight, fields, generatedField, plateau, six, threeFields } from '../tools/neroxis-field.mjs'
import { libraryLauncher, pickerWithField, playWithField } from '../tools/neroxis-launcher.mjs'
import { eightEntry, eightPin, eightSession, installEight, sixSession } from '../tools/neroxis-library.mjs'
import { addSessionField, base113 } from '../tools/neroxis-player.mjs'

const {mapName,parameters,files} = fieldRecipe(eightName)
const terrain = '/maps/'+mapName+'/'+mapName+'.scmap'

test('T547 binds the exact 64-bit seed and eight starts to a separate seven-file inventory', () => {
  assert.equal(mapName,'neroxis_map_generator_1.23.0_avkd35zjyaaaq_baeaeaajcucqagkz')
  assert.deepEqual(parameters,{...fieldRecipe(six.id).parameters,seed:'384000000000000008',spawnCount:8})
  const raw = JSON.stringify({parameters,mapName}).replace('"384000000000000008"','384000000000000008')
  assert.deepEqual(checkParameters(raw,mapName),{parameters,mapName})
  for (const bad of [JSON.stringify(JSON.parse(raw)),raw.replace('000008','000009'),
    raw.replace('"spawnCount":8','"spawnCount":6'),raw.replace(mapName,six.id)]) {
    assert.throws(() => checkParameters(bad,mapName))
  }
  assert.throws(() => fieldRecipe(mapName+'.v0001'), /Unsupported/)
  assert.deepEqual([files.length,files.reduce((n,r) => n+r.bytes,0),sha256(JSON.stringify(files))],
    [7,4709320,'2c184cc9d2aa2ade4fd4a2c2f49b65d6745ec720880b84d9544dd6750025619d'])
})

test('T547 keeps positions 62 through 64 distinct and appends all eight army names once', () => {
  assert.deepEqual(fields,[plateau,six])
  assert.deepEqual(threeFields,[plateau,six,eight])
  assert.deepEqual(eight,{id:mapName,title:'Syrtis Eight',scenarioFile:'/maps/'+mapName+'/'+mapName+'_scenario.lua',slots:8})
  assert.equal(generatedField(terrain),eight)
  for (const bad of [terrain.toUpperCase(),terrain.replace(mapName,six.id),eight.scenarioFile]) {
    assert.equal(generatedField(bad),undefined)
  }
  const atlas = Buffer.from(['local fields = {',...Array(61).fill('    {},'),'}','local personalities = {}'].join('\n'))
  const first = addSessionField(atlas)
  const second = sixSession(first)
  const third = eightSession(second)
  const armies = '{"ARMY_1","ARMY_2","ARMY_3","ARMY_4","ARMY_5","ARMY_6","ARMY_7","ARMY_8"}'
  const row = '    {"'+eight.scenarioFile+'","'+terrain+'",'+armies+'},'
  assert.equal(third.toString(),second.toString().replace('\n}\n','\n'+row+'\n}\n'))
  assert.throws(() => eightSession(first))
  assert.throws(() => eightSession(third))
})

test('T547 uses measured starts and all 104 deposits in save order', () => {
  const markers = table(new URL('../spec/reference/fixtures/T547/markers.tsv',import.meta.url))
  const entry = eightEntry()
  assert.deepEqual([entry.id,entry.slots,entry.side,entry.wet,entry.mass.length,entry.hydro.length],
    [eightName,8,512,true,96,8])
  assert.deepEqual(entry.starts,[[1,441.5,43.5],[2,70.5,468.5],[3,384.5,85.5],[4,127.5,426.5],
    [5,363.5,18.5],[6,148.5,493.5],[7,247.5,32.5],[8,264.5,479.5]])
  for (const kind of ['mass','hydro']) {
    assert.deepEqual(entry[kind],markers.filter(r => r.kind === kind).map(r => [+r.x,+r.z]))
  }
})

test('T547 pins both launchers, rejects crossed bindings and requires three roots', () => {
  assert.equal(base113,'29b79698d2d565193b94a16660ed9e12917510c3340651e8be74150e8cf7b1a6')
  assert.equal(eightPin,'be7a8711165843c8a822e04e493df16b6a8d3a3bc9ac46445242e39703b8cca1')
  assert.throws(() => installEight('out','base','a','b'), /three generated roots/)
  for (const [role,digest] of [
    ['Play.ps1','597a0420e970920ab668d1ee8b49cd931562d13205ccf577c957cb301318db86'],
    ['Maps.ps1','2bedd8a54ffdb09b698f69f6d2076e140e840eab0003d0b835576f4e90434651']
  ]) {
    const source = readFileSync(new URL('../runtime/'+role,import.meta.url))
    const one = role === 'Play.ps1' ? playWithField(playerLauncher(role,source)) : pickerWithField(source)
    const output = libraryLauncher(one,role,threeFields)
    assert.equal(sha256(output),digest)
    const text = output.toString()
    assert(text.includes('$Package.scenarios.Count -ne 64'))
    const parts = text.split("    $generatedId='").slice(1)
    assert.equal(parts.length,3)
    threeFields.forEach(({id,slots,scenarioFile},i) => {
      assert(parts[i].startsWith(id+"'"))
      assert(text.includes("$entry.id -cne '"+id+"' -or $entry.slots -ne "+slots))
      assert(text.includes("$entry.scenarioFile -cne '"+scenarioFile+"'"))
      for (const r of fieldRecipe(id).files) assert(parts[i].includes(r.path+"','"+r.bytes+'/'+r.sha256))
    })
    for (const bad of [[plateau,eight,six],[...fields,six],[...fields,{...eight,slots:6}],
      [...fields,{...eight,scenarioFile:six.scenarioFile}]]) {
      assert.throws(() => libraryLauncher(one,role,bad), /order or bindings/)
    }
  }
})
