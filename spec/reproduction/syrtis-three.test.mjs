import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { mkdirSync, mkdtempDisposableSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from './desktop.mjs'
import { catalog, check, checkThree, installThree, libraryCatalog } from './syrtis.mjs'

const serialize = value => JSON.stringify(value,null,2)+'\n'
const total = rows => rows.reduce((n,row) => n+row.bytes,0)
const sha = value => hash('sha256',serialize(value))

test('T552 reproduces three fields and all 42 additions from the specification', () => {
  const source = desktop('sim-114')
  assert.equal(sha(source),'9dfe01162b31f4e3a3d3b87580d1931498083f58170164e18946da4fd6083091')
  const kit = libraryCatalog()
  assert.equal(sha(kit),'afd5536e0fb91d785558325f51f9e94c66833fcca16c576f6ca20c1a1b953766')
  assert.equal(kit.files.length,6624)
  assert.equal(total(kit.files),3539403039)
  assert.deepEqual(kit.scenarios.slice(0,61),source.scenarios)
  const before = new Set(source.files.map(row => row.path))
  assert.deepEqual(kit.files.filter(r => before.has(r.path)),source.files)
  assert.equal(kit.files.filter(r => r.source === 'engine').length,182)
  assert.equal(kit.files.filter(r => r.source === 'faf').length,9)
  const added = kit.files.filter(r => !before.has(r.path))
  assert.equal(added.length,63)
  assert(added.every(r => r.revision === 'reproduction-sim-114-syrtis' && r.source === 'reproduction'))
  const images = added.filter(r => r.reference === 'spec/paint/neroxis')
  assert.deepEqual([images.length,total(images)],[42,22528500])
  const maps = kit.scenarios.slice(61)
  assert.deepEqual(maps.map(s => [s.title,s.slots]),[
    ['Syrtis Plateau',4],['Syrtis Six',6],['Syrtis Eight',8]
  ])
  for (const [i,field] of maps.entries()) {
    const root = '/maps/'+field.id+'/'
    const rows = added.filter(r => r.path.startsWith('content'+root))
    assert.equal(rows.length,7)
    assert(rows.every(r => r.reference === 'spec/reference/fixtures/T'+[525,538,547][i]+'/map.json'))
    assert.equal(field.scenarioFile,root+field.id+'_scenario.lua')
    assert(rows.some(r => r.path === 'content'+field.scenarioFile))
  }
})

test('T552 rejects T534 and mixed field directories before touching the destination', () => {
  using temp = mkdtempDisposableSync(resolve('syrtis-three-'))
  const [src,first,six,eight,out] = ['source','plateau','six','eight','kit'].map(n => join(temp.path,n))
  for (const p of [src,first,six,eight]) mkdirSync(p)
  assert.throws(() => installThree(src,first,six,six,out),/Overlapping paths/)
  assert.throws(() => installThree(src,first,six,eight,join(eight,'child')),/Overlapping paths/)
  assert.throws(() => installThree(src,first,six,eight,first),/Destination exists/)
  assert.deepEqual(readdirSync(temp.path).sort(),['eight','plateau','six','source'])
  const path = join(src,'manifest.json')
  writeFileSync(path,serialize(catalog()))
  assert.throws(() => checkThree(src),/Wrong Syrtis installation manifest/)
  writeFileSync(path,serialize(libraryCatalog()))
  assert.throws(() => check(src),/Wrong Syrtis installation manifest/)
})
