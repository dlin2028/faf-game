import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { engineCommit,gameRevision,inputList,mountFile,readTable,project } from '../tools/runtime.mjs'
import { records } from '../spec/reference/audit.mjs'
import { checkAtlas,fieldTable,inspect,key,stockIndex } from '../tools/map-inputs.mjs'

const index=stockIndex()
const evidence=readTable('fixtures/T353/packages')
const id='relay_plain'
const stem='/maps/relay_plain.v0001/relay_plain'
const scenario={id,title:'Relay Plain',slots:2,scenarioFile:stem+'_scenario.lua'}
const local=['_scenario.lua','.scmap','_save.lua','_script.lua'].map(suffix=>({
  path:'content'+stem+suffix,source:'maps',reference:id
}))
const manifest={engine:engineCommit,faf:gameRevision,files:[...inputList(),...local],scenarios:[scenario]}
const run=(patch={})=>inspect({index,evidence,manifest,init:mountFile(),...patch})
const files=rows=>run({manifest:{...manifest,files:rows}})

test('resolve exact IDs and expose both entry points without giving stock credit to a local field',()=>{
  const result=run()
  assert.deepEqual(result.stock.inputs,{present:0,absent:216,unknown:0})
  assert.equal(result.independent.inputs.present,4)
  assert.deepEqual(result.fields.slice(-3).map(f=>f.id),['X1MP_014','X1MP_017',id])
  const stock=result.fields[8]
  assert.deepEqual([stock.id,stock.firstBlocked,stock.replayFirstBlocked],['SCMP_009','scenario','map'])
  assert.equal(stock.inputs[1].path,'/maps/SCMP_009/SCMP_009.scmap')
  assert(stock.inputs.every(f=>!f.loose && f.provider==='content' && f.status==='absent'))
  assert.equal(result.fields.at(-1).firstBlocked,null)
  assert.equal(fieldTable(result.fields).trimEnd().split('\n').length,56)
})

test('one missing companion blocks only that field, distinguishing replay from selection',()=>{
  for (const [i,expected] of ['scenario','map','save','script'].entries()) {
    const {fields,independent}=files(manifest.files.filter(f=>f!==local[i]))
    assert.deepEqual(independent.inputs,{present:3,absent:1,unknown:0})
    assert.equal(fields.at(-1).firstBlocked,expected)
    assert.equal(fields.at(-1).replayFirstBlocked,i===0 ? null : expected)
  }
})

test('the earliest unknown archive can shadow even a verified loose input',()=>{
  for (const rows of [evidence.slice(1),evidence.with(0,{...evidence[0],maps:'1'})]) {
    const {fields,stock,independent}=run({evidence:rows})
    assert.equal(stock.inputs.unknown,216)
    assert.equal(independent.inputs.unknown,4)
    assert.equal(independent.loose,4)
    assert.equal(fields.at(-1).inputs[0].provider,'packages/effects.nx2')
  }
  assert.equal(run({evidence:evidence.slice(0,-1)}).fields[0].inputs[0].provider,'packages/units.nx2')
})

test('bind evidence by exact name and digest and use init order regardless of row order',()=>{
  assert.deepEqual(run().rootMounts,run({evidence:evidence.toReversed()}).rootMounts)
  for (const patch of [{bytes:'0'},{input:'EFFECTS.nx2'},{sha256:'0'.repeat(64)},{entries:'0'},{maps:'NaN'},
    {maps:'50000'}]) assert.throws(()=>run({evidence:evidence.with(0,{...evidence[0],...patch})}))
  assert.throws(()=>run({evidence:[...evidence,evidence[0]]}))
  assert.throws(()=>run({init:Buffer.from(mountFile().toString().replace('env.nx2','etc.nx2'))}),/mount order/)
  assert.throws(()=>files(manifest.files.slice(1)),/Runtime input/)
})

test('only lookup keys fold case and separators, rejecting traversal, devices, roots and aliases',()=>{
  assert.equal(key('\\MAPS\\SCMP_009\\SCMP_009.scmap'),'/maps/scmp_009/scmp_009.scmap')
  for (const path of ['maps/x','//maps/x','/maps/../x','/maps/./x','/maps/NUL','/maps/x.','/maps//x',
    '/maps/C:/x','/maps/alternate:stream','/maps/..\\x']) assert.throws(()=>key(path))
  for (const path of ['content/maps/SCMP_009/SCMP_009.scmap','content/schook/maps/x.lua',
    'content/maps/relay_plain.v0002/relay_plain.scmap',local[1].path.toUpperCase()]) {
    assert.throws(()=>files([...manifest.files,{...local[1],path}]))
  }
  for (const patch of [{source:'models'},{reference:'SCMP_009'},{path:local[1].path.replace('.scmap','.SCMAP')}])
    assert.throws(()=>files(manifest.files.map(f=>f===local[1]?{...f,...patch}:f)))
})

test('reject a copied ID, wrong case, mismatched descriptor, traversal or reserved local alias',()=>{
  for (const patch of [{id:'scmp_001'},{id:'SCMP_002'},{scenario_file:scenario.scenarioFile},
    {scenario:{...index.maps[0].scenario,script:'/maps/SCMP_001/../x'}}]) {
    assert.throws(()=>run({index:{...index,maps:index.maps.with(0,{...index.maps[0],...patch})}}))
  }
  const alias={...scenario,id:'x1mp_014',scenarioFile:'/maps/x1mp_014.v0001/x1mp_014_scenario.lua'}
  assert.throws(()=>run({manifest:{...manifest,scenarios:[scenario,alias]}}),/Reserved/)
})

test('independent IDs, versioned paths and companion digests must still belong to their atlas fields',()=>{
  const atlas=records(readFileSync(project+'/spec/atlas/fields.tsv','utf8'))
  const scenarios=atlas.map(r=>({id:r.id,title:r.title,scenarioFile:r.scenario,slots:Number(r.slots)}))
  const sample={scenarios,files:[{...local[1],sha256:atlas[0].terrain_sha256}]}
  checkAtlas(sample)
  assert.throws(()=>checkAtlas({...sample,scenarios:scenarios.toReversed()}),/roster/)
  assert.throws(()=>checkAtlas({...sample,files:[{...local[1],sha256:atlas[1].terrain_sha256}]}),/Changed companion/)
})

test('published package identities and all 115 per-field results reproduce the screened summary',()=>{
  const fixture=name=>readFileSync(new URL('../spec/reference/fixtures/T353/'+name,import.meta.url),'utf8')
  assert.equal(sha256(fixture('packages.tsv').replaceAll('\r\n','\n')),
    'a202f2b508ec8bf18e382d068484374abab9c6932b832b8212fb32b380283eae')
  const summary=JSON.parse(fixture('summary.json'))
  assert.equal(summary.manifestSHA256,'52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e')
  assert.deepEqual(summary.rootMounts,run().rootMounts)
  assert.equal(evidence.reduce((n,row)=>n+Number(row.entries),0),12468)
  const fields=readTable('fixtures/T353/fields')
  assert.equal(fields.length,115)
  assert.equal(new Set(fields.map(row=>row.id.toLowerCase())).size,115)
  assert.deepEqual(fields.slice(0,54).map(row=>row.id),index.maps.map(row=>row.id))
  for (const [kind,status,count] of [['stock','absent',54],['independent','present',61]]) {
    const group=fields.filter(row=>row.kind===kind)
    assert.equal(group.length,count)
    assert.equal(summary[kind].fields[status],count)
    assert.equal(summary[kind].inputs[status],4*count)
    for (const row of group) {
      assert.equal(row.status,status)
      const base='/maps/'+row.id+(kind==='stock'?'':'.v0001')+'/'+row.id
      assert.deepEqual([row.scenario,row.map,row.save,row.script],
        ['_scenario.lua','.scmap','_save.lua','_script.lua'].map(suffix=>base+suffix))
      assert.deepEqual([row.firstBlocked,row.provider,row.replayFirstBlocked,row.replayProvider],
        kind==='stock'?['scenario','content','map','content']:['-','-','-','-'])
    }
  }
})
