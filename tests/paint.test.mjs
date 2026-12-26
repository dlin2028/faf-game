import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {textureInventory} from '../generators/textures.mjs'
import {Raster,paint} from '../generators/texture/paint.mjs'
import {dds} from '../generators/texture/dds.mjs'
import {draw} from '../spec/paint/art/illustrations.mjs'
import {artTable} from '../spec/paint/inventory.mjs'

const root=fileURLToPath(new URL('../spec/reference/',import.meta.url))
const rows=textureInventory(root,['D04','D05','D06','D07','D08','D09','D10'])

test('the painter accepts an explicitly supplied surface and uses only authored programs',()=>{
  const dir=new URL('../spec/paint/art/',import.meta.url)
  for(const file of readdirSync(dir)){
    assert.match(file,/^[a-z]+\.mjs$/)
    const source=readFileSync(new URL(file,dir),'utf8')
    for(const line of source.split('\n').filter(s=>s.startsWith('import '))) {
      assert.match(line,/ from '\.\/[a-z]+\.mjs'$/)
    }
    assert.doesNotMatch(source,/\b(?:process|crypto|fetch|eval|globalThis|Buffer|WebAssembly|require|class Raster)\b|\bimport\s*\(/)
  }
  let count=0
  class Separate extends Raster { constructor(...args){super(...args);count++} }
  for(const name of ['uef_load','team_1_icon','scorch_002_albedo']){
    const row=[...rows.values()].find(r=>r.name===name)
    const before=count
    const picture=draw(row,Separate)
    assert.ok(count>before,name)
    assert.deepEqual(picture.pixels,paint(row).pixels)
    assert.ok(picture.pixels.some(Boolean))
  }
})

test('catalog, introduction labels and effective level counts agree in both inventories',()=>{
  const original=readFileSync(new URL('../spec/paint/images.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  const header='path\trole\tw\th\tlevels\tformat\tsource'
  const sorted=[...rows.keys()].sort().map(path=>header.split('\t').map(k=>rows.get(path)[k]).join('\t'))
  assert.equal(sorted.length,3535)
  const lines=original.trimEnd().split('\n')
  assert.deepEqual(lines,[header,...sorted])
  assert.ok(artTable()===original)
  assert.equal(lines.filter(line=>line.startsWith('/textures/ui/')).length,1550)
})

test('half-open raster edges and alpha-weighted supersampling match the specification',()=>{
  const r=new Raster(3,1)
  r.box(.5,0,1,1,0x12345678)
  assert.deepEqual([...r.pixels],[0x12345678,0,0])
  r.box(.5,0,1,1,0)
  assert.deepEqual([...r.pixels],[0,0,0])
  const ring=new Raster(3,3)
  ring.disk(1.5,1.5,1,1)
  assert.deepEqual([...ring.pixels],[0,0,0,1,1,0,0,0,0])
  const s=new Raster(1,1,2)
  s.pixels.set([0xffff0000,0xff0000ff,0x00ffffff,0])
  assert.equal(s.resolve().pixels[0],0x7f7f007f)
  const t=new Raster(1,1)
  t.pixels[0]=0xffffff
  assert.equal(t.resolve(),t)
  assert.equal(t.resolve().pixels[0],0xffffff)
})

test('the replicated DXT5 endpoint convention differs from the four-sample encoder',()=>{
  const row={w:4,h:4,levels:1,format:'DXT5'}
  for(const n of [1,2,4]) {
    const img=new Raster(n,n)
    img.pixels.fill(0xffff0000)
    const encoded=dds(row,img)
    assert.equal(encoded.length,144)
    assert.equal(encoded.subarray(128).toString('hex'),(n===1?'ff00':'ffff')+'00000000000000f800f800000000')
  }
  const pixel=new Raster(1,1)
  pixel.pixels[0]=0x80aaff33
  const bytes=dds({w:1,h:1,levels:1,format:'A8'},pixel)
  assert.equal(bytes.readUInt32LE(20),1)
  assert.equal(bytes.length,129)
  assert.equal(bytes[128],128)
})
