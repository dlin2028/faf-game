import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { skirmish } from '../generators/skirmish.mjs'
import { scenarios } from '../generators/maps.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with {type:'json'}

const view = [scenarios[0], scenarios.find(x=>x.id==='evening_locks')]
const fields = view.map(({id,slots},i)=>({
  id, starts:Array.from({length:slots},(_,j)=>[i?slots-j:j+1,14+j,12+j])
}))

test('local settings and executable inputs come from the same typed catalog', () => {
  const {catalog,module} = skirmish(view,fields)
  const data = JSON.parse(catalog)
  assert.equal(data.format,1)
  assert.equal(data.revision,3840)
  assert.deepEqual(data.options,settings.options)
  assert.deepEqual(data.ai,settings.ai)
  assert.equal(data.editable.length,21)
  assert.deepEqual(data.options.map(o=>o.key).filter(key=>data.editable.includes(key)),data.editable)
  assert.equal(data.editable.includes('CheatsEnabled'),false)
  assert.equal(data.editable.includes('AutoTeams'),false)
  assert.equal(data.editable.includes('AllowObservers'),false)
  assert.equal(catalog.at(-1),10)
  const code = module.toString()
  const template = readFileSync(new URL('../runtime/session.lua',import.meta.url),'utf8')
  assert.ok(code.endsWith(template))
  assert.match(code,/"ARMY_8","ARMY_7","ARMY_6","ARMY_5","ARMY_4","ARMY_3","ARMY_2","ARMY_1"/)
  assert.match(code,/\{true,false\}/)
  assert.equal(code.match(/LaunchSinglePlayerSession\(/g)?.length,1)
  assert.doesNotMatch(code,/loadstring|loadfile|dofile|doscript|ConExecute|SCMP_|X1MP_/i)
  for (const item of view) assert.ok(code.includes(JSON.stringify(item.scenarioFile)))
  for (const key of settings.ai) assert.ok(code.includes(JSON.stringify(key)))
  for (const row of settings.options) {
    const literal = '{'+row.values.map(v=>JSON.stringify(v)).join(',')+'}'
    assert.ok(code.includes(literal),row.key)
    assert.ok(code.includes(JSON.stringify(row.key)),row.key)
  }
  assert.deepEqual(skirmish(view,fields),{catalog,module})
})

test('an ambiguous field, label, path or option stops generation', () => {
  const bad = (scenes,records,options=settings)=>assert.throws(()=>skirmish(scenes,records,options))
  bad([],[])
  bad(view,fields.slice(0,1))
  bad(view,fields.toReversed())
  bad([view[0],view[0]],[fields[0],fields[0]])
  for (const scenarioFile of ['/maps/../test.lua',view[0].scenarioFile+'"',view[1].scenarioFile]) {
    bad([{...view[0],scenarioFile}],[fields[0]])
  }
  for (const starts of [[],[[1],[1]],[[1],[0]],[[1],['2']],[[1],[3]]]) {
    bad([view[0]],[{...fields[0],starts}])
  }
  for (const patch of [{revision:3841},{ai:['x']},{options:settings.options.slice(1)}]) {
    bad(view,fields,{...settings,...patch})
  }
  for (const patch of [{key:'Share"'},{key:'UnitCap'},{values:[false,true]},{index:0},{default:'other'}]) {
    const data = structuredClone(settings)
    Object.assign(data.options[0],patch)
    bad(view,fields,data)
  }
})
