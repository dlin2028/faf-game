import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { textureInventory } from '../generators/textures.mjs'
import { dds } from '../generators/texture/dds.mjs'
import { paint } from '../generators/texture/paint.mjs'
import { textureSets } from '../tools/runtime.mjs'

const reference = join(import.meta.dirname, '..', 'spec/reference')
const earlier = ['D04', 'D05', 'D06', 'D07', 'D08', 'D09']
const before = textureInventory(reference,earlier)
const all = textureInventory(reference,[...earlier,'D10'])
const added = [...all.values()].filter(r=>!before.has(r.path))
const table = name=>readFileSync(join(reference,'fixtures/D10/'+name+'.tsv'),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(s=>s.split('\t'))

test('both desktop readers observed the same additional inputs',()=>{
  assert.ok(textureSets.includes('D10'))
  const captures = table('captures')
  const measured = table('measurements')
  const l04 = JSON.parse(readFileSync(join(reference,'fixtures/L04/06.json'),'utf8'))
  assert.equal(captures.length,8)
  const promoted = [...before.values()].filter(r=>all.get(r.path).role!==r.role)
  assert.equal(added.length,6)
  assert.equal(promoted.length,1)
  const tab = promoted[0]
  assert.equal(tab.role,'stat')
  assert.deepEqual(all.get(tab.path),{...tab,role:'load'})
  assert.deepEqual(dds(tab,paint(tab)),dds(all.get(tab.path),paint(all.get(tab.path))))
  for (const [i,[seat,mode,id,side,,,,delta,hash]] of captures.entries()) {
    assert.equal(+seat,i+1)
    assert.equal(side,i%2?'guest':'host')
    const replay = i>=6
    assert.equal(mode,replay?'playback':'pair')
    assert.equal(+id,3+Math.floor(i/2))
    if (replay) assert.equal(hash,l04[side].sha256)
    const entries = measured.filter(r=>r[0]===seat)
    assert.equal(entries.length,+delta)
    for (const [,path,provider,,mapped,read,open] of entries) {
      assert.equal(provider,path.split('/')[1]+'.scd')
      assert.ok(+mapped + +read + +open > 0)
      assert.equal(all.get(path).role,'load')
    }
    const expected = replay ? [...added.map(r=>r.path),tab.path] :
      i<2 ? [] : ['/env/common/splats/scorch_002_albedo.dds']
    assert.deepEqual(entries.map(r=>r[1]).sort(),expected.sort())
  }
})

test('playback controls and terrain have measured headers, complete mip chains and clear margins',()=>{
  assert.equal(added.length,6)
  for (const row of added) {
    const image = paint(row)
    const file = dds(row,image)
    assert.deepEqual(dds(row,paint(row)),file)
    assert.equal(file.toString('ascii',84,88),'DXT5')
    assert.deepEqual([16,12,28].map(i=>file.readUInt32LE(i)),[row.w,row.h,row.levels])
    let bytes=128
    for(let i=0;i<row.levels;i++)
      bytes+=16*Math.ceil(Math.max(1,row.w>>i)/4)*Math.ceil(Math.max(1,row.h>>i)/4)
    assert.equal(file.length,bytes,row.name)
    const alpha = (x,y)=>image.pixels[y*row.w+x]>>>24
    for (const x of [0,row.w-1]) for(const y of [0,row.h-1]) assert.equal(alpha(x,y),0,row.name)
    assert.ok(alpha(row.w/2,row.h/2)>100,row.name)
    for (const change of [{name:'other'}, {path:row.path.replace('.dds','-other.dds')},
      {format:'DXT3'}, {levels:2}, {role:'stat'}, {w:row.w+1}, {h:row.h+1}]) {
      assert.throws(()=>paint({...row,...change}),/D10/)
    }
  }
})
