import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { playerLauncher } from '../tools/local-launcher.mjs'
import { fieldName, fieldRecipe } from '../tools/neroxis.mjs'
import { playWithField, pickerWithField } from '../tools/neroxis-launcher.mjs'
import { addSessionField, mapEntry } from '../tools/neroxis-player.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/T525/'+name+'.tsv', import.meta.url))
const runtime = name => Buffer.from(readFileSync(new URL('../runtime/'+name, import.meta.url), 'utf8').replaceAll('\r\n','\n'))
const sum = (records, column) => records.reduce((total, r) => total + Number(r[column]), 0)

test('T525 binds all seven generator inputs and preserves the complete padded terrain', () => {
  const files = rows('files')
  assert.equal(files.length, 7)
  for (const {path,bytes,sha256} of fieldRecipe(fieldName).files) {
    const r = files.find(r => r.vpath === '/maps/'+fieldName+'/'+path)
    assert.equal(+r.bytes, bytes)
    assert.equal(r.sha256, sha256)
  }
  let offset = 0
  for (const row of rows('sections')) {
    assert.equal(+row.offset, offset)
    assert.match(row.sha256,/^[a-f0-9]{64}$/)
    offset += +row.bytes
  }
  assert.equal(offset, +files.find(r => r.role === 'terrain').bytes)
  const terrain = rows('terrain')
  assert.equal(sum(terrain,'cells'), 1024**2)
  assert.equal(sum(terrain,'playable'), 704**2)
  assert.deepEqual(terrain.filter(r => +r.playable).map(r => +r.code), [5,6,154,221])
  const props = rows('props')
  assert.equal(props.length, 21)
  assert.equal(sum(props.filter(r => r.source === 'placed'),'count'), 4348)
  assert.equal(sum(props,'lod_count'), 41)
  assert.equal(sum(props.filter(r => Number(r.split_slots)),'split_slots'), 89)
})

test('T525 checks actual reader operations and the ordered tree reads separately per recording', () => {
  let previous
  for (const [caseId, end, children] of [['b01',259,[1,3,2]], ['b02',267,[1,2,3]]]) {
    const readers = rows(caseId+'-readers')
    const reads = rows(caseId+'-reads')
    assert.equal(readers.length, 4)
    assert.deepEqual(readers.map(r => r.field_provider), ['vault','vault','generated','generated'])
    assert.equal(new Set(readers.map(r => r.access_sha256)).size, 4)
    for (const r of readers) assert.deepEqual([+r.end,+r.state_rows,+r.checks], [end,end+3,6])
    assert.equal(new Set(reads.map(r => r.vpath)).size, 195)
    const operations = reads.map(r => [r.vpath,r.operations])
    if (previous) assert.deepEqual(operations, previous)
    previous = operations
    const data = reads.filter(r => /(?:map|open|read):/.test(r.operations))
    assert.equal(data.length, 77)
    assert.equal(reads.filter(r => r.operations === '-').length, 80)
    assert(!data.some(r => r.vpath.endsWith('.dds')))
    const models = data.filter(r => r.vpath.endsWith('.scm'))
    assert.equal(models.length, 14)
    let order
    for (const r of readers) {
      const col = r.reader.slice(5).replaceAll('-','_')+'_first_data'
      assert(data.every(d => +d[col] > 0))
      const paths = models.toSorted((a,b) => +a[col] - +b[col]).map(r => r.vpath)
      if (order) assert.deepEqual(paths, order)
      order = paths
    }
    assert.deepEqual(order.slice(-3).map(p => p.split('/').at(-1)),children.map(i=>'redtree01_s'+i+'_lod0.scm'))
  }
})

test('T525 keeps conditional texture dependencies and desktop fallbacks separate', () => {
  const missing = rows('textures').filter(r => r.status === 'missing')
  const events = rows('b01-fallbacks')
  assert.equal(missing.length, 39)
  assert.equal(events.length, 38)
  assert.equal(sum(events,'count'), 57)
  assert.deepEqual(missing.filter(r => !events.some(t => t.vpath === r.vpath)).map(r => r.vpath),
    ['/env/redrocks/props/trees/carotenoid01_s1_lod2_albedo.dds'])
  assert.equal(rows('terrain-textures').filter(r => r.status === 'missing').length, 14)
  assert.equal(new Set(rows('terrain-effects').map(r => r.emitter)).size, 29)
})

test('T527 keeps the 1024-unit picker frame and the exact army keys', () => {
  const {starts,side,mass,hydro,slots} = mapEntry()
  assert.deepEqual([side,slots,mass.length,hydro.length],[1024,4,64,4])
  assert.deepEqual(starts,[[1,189.5,645.5],[2,834.5,378.5],[3,645.5,834.5],[4,378.5,189.5]])
  const old = ['local fields = {', ...Array(61).fill('    {},'), '}', 'local personalities = {}'].join('\n')
  const text = addSessionField(Buffer.from(old)).toString()
  assert.equal(text.split('\n')[62], '    {"/maps/'+fieldName+'/'+fieldName+'_scenario.lua","/maps/'+fieldName+'/'+fieldName+'.scmap",{"ARMY_1","ARMY_2","ARMY_3","ARMY_4"}},')
  assert.throws(() => addSessionField(Buffer.from(text)))
})

test('T527 embeds the independent file identities without widening Atlas path checks', () => {
  const script = playWithField(playerLauncher('Play.ps1', runtime('Play.ps1')))
  const picker = pickerWithField(runtime('Maps.ps1'))
  assert.equal(sha256(script),'f10cdb8d637ae21ed85ba39ed90589bd607d01854d3a0ce8cb50e19599c1535d')
  assert.equal(sha256(picker),'4b0123db8642751a39708f6f74b254f3d7c3aacf2a0c24618d5d7db139d526ed')
  for (const current of [script,picker]) {
    assert(current.includes('/maps/'+fieldName+'/'+fieldName+'_scenario.lua'))
    for (const f of fieldRecipe(fieldName).files) assert(current.includes(f.path+"','"+f.bytes+'/'+f.sha256))
  }
})
