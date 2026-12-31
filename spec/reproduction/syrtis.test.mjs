import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { linkSync, mkdirSync, mkdtempDisposableSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from './desktop.mjs'
import { catalog, check, install, readField } from './syrtis.mjs'

const id = 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz'
const scratch = () => mkdtempDisposableSync(resolve('syrtis-test-'))
const serialize = value => JSON.stringify(value, null, 2) + '\n'
const digest = data => hash('sha256', data)
const total = files => files.reduce((sum, row) => sum + row.bytes, 0)

test('T534 preserves all T513 rows, adds the exact T525 field and draws only the 41 additions', () => {
  const base = desktop('sim-108')
  const manifest = catalog()
  assert.equal(digest(serialize(base)), '64d8ea2ab0db4dd231ad1680a49433f3f3532e33d637da60444d5fed57b85156')
  assert.equal(manifest.files.length, 6609)
  assert.equal(total(manifest.files), 3529065885)
  assert.equal(digest(serialize(manifest)), '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4')
  assert.deepEqual(manifest.scenarios, [...base.scenarios, {
    id, title: 'Syrtis Plateau', scenarioFile: '/maps/' + id + '/' + id + '_scenario.lua', slots: 4,
  }])
  const original = new Set(base.files.map(row => row.path))
  assert.deepEqual(manifest.files.filter(row => original.has(row.path)), base.files)
  const added = manifest.files.filter(row => !original.has(row.path))
  assert(added.every(row => row.source === 'reproduction' && row.revision === 'reproduction-sim-108-syrtis'))
  const prefix = 'content/maps/' + id + '/'
  const map = added.filter(row => row.path.startsWith(prefix))
  assert.equal(map.length, 7)
  assert.equal(total(map), 15510067)
  const files = map.map(({ path, bytes, sha256 }) => ({ path: path.slice(prefix.length), bytes, sha256 }))
  assert.equal(digest(JSON.stringify(files)), '07ce0cb357b393412b55de033cba0e0a12c71ddee19ff2008bb78f1e79cf14e2')
  const images = added.filter(row => row.reference === 'spec/paint/neroxis')
  assert.equal(images.length, 41)
  assert.equal(total(images), 21741940)
  const scorch = images.filter(row => row.path.includes('/scorch_'))
  assert.deepEqual(scorch.map(row => [row.path, row.bytes]), [
    ['content/env/common/splats/scorch_003_albedo.dds', 16512],
    ['content/env/common/splats/scorch_004_albedo.dds', 22000],
  ])

  // A valid manifest cannot hide an incomplete installation or a substituted field.
  using temp = scratch()
  const file = join(temp.path, 'manifest.json')
  writeFileSync(file, serialize(manifest))
  assert.throws(() => check(temp.path), /Missing file bin\//)
  const terrain = join(temp.path, map.find(row => row.path.endsWith('.scmap')).path)
  mkdirSync(dirname(terrain), { recursive: true })
  writeFileSync(terrain, 'replacement')
  assert.throws(() => check(temp.path), /File mismatch content\/maps\//)
  writeFileSync(file, serialize({ ...manifest, scenarios: manifest.scenarios.toReversed() }))
  assert.throws(() => check(temp.path), /Wrong Syrtis installation manifest/)
})

test('reject missing or changed generated companions, aliases, links and unrelated files', () => {
  using temp = scratch()
  const root = join(temp.path, 'fields')
  const field = join(root, id)
  mkdirSync(field, { recursive: true })
  assert.throws(() => readField(root), /Missing map file/)
  const map = join(field, id + '.scmap')
  writeFileSync(map, 'wrong')
  assert.throws(() => readField(root), /Changed map file/)
  linkSync(map, join(temp.path, 'alias'))
  assert.throws(() => readField(root), /Expected plain file/)
  for (const name of [id.toUpperCase(), 'extra']) {
    const other = join(temp.path, name)
    mkdirSync(join(other, name), { recursive: true })
    assert.throws(() => readField(other), /Unexpected map entry/)
  }
  const link = join(temp.path, 'redirect')
  symlinkSync(root, link, 'junction')
  assert.throws(() => readField(link), /Expected plain directory/)
})

test('reject existing destinations and nested or identical roots before staging', () => {
  using temp = scratch()
  const base = join(temp.path, 'base')
  const fields = join(temp.path, 'fields')
  mkdirSync(base)
  mkdirSync(fields)
  assert.throws(() => install(base, fields, fields), /Destination exists/)
  for (const root of [base, fields]) {
    assert.throws(() => install(base, fields, join(root, 'new')), /Overlapping paths/)
    assert.deepEqual(readdirSync(root), [])
  }
  assert.throws(() => install(base, base, join(temp.path, 'new')), /Overlapping paths/)
  assert.deepEqual(readdirSync(temp.path).sort(), ['base', 'fields'])
})
