import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { linkSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from './desktop.mjs'
import { catalog118, check118, check116, install118 } from './syrtis.mjs'

const serialize = value => JSON.stringify(value, null, 2) + '\n'
const identity = value => hash('sha256', serialize(value))
const total = rows => rows.reduce((sum, row) => sum + row.bytes, 0)
const revision = 'reproduction-sim-118-syrtis'
const basePin = '9e574b011d9ae59d4bdf123eca4de67dedddd21e0ba2f2707f16f37bfd3ce998'
const outputPin = 'ec32011295a557afad488ed56ad129f01c36b99212d58fe2d18c95b9b9f99c6a'

test('T600 Independent inherits the sim-118 catalog and adds each declared field under its exact name', () => {
  const base = desktop('sim-118')
  const kit = catalog118()
  assert.deepEqual([identity(base), base.files.length, total(base.files)], [basePin, 6561, 3492087466])
  assert.deepEqual([identity(kit), kit.revision, kit.files.length, total(kit.files)], [outputPin, revision, 6652, 3557949383])
  const generated = kit.files.filter(r => r.source === 'reproduction')
  assert.deepEqual([generated.length, total(generated), kit.files.length - generated.length], [6461, 2758159050, 191])
  const previous = new Set(base.files.map(r => r.path))
  assert.deepEqual(kit.files.filter(row => previous.has(row.path)), base.files)
  const extra = kit.files.filter(row => !previous.has(row.path))
  assert(extra.every(row => row.revision === revision && row.source === 'reproduction'))
  const images = extra.filter(row => row.reference === 'spec/paint/neroxis')
  assert.deepEqual([images.length, total(images)], [42, 22528500])
  const scenarios = [...base.scenarios]
  const fixtures = [
    ['T525', 'Syrtis Plateau'], ['T538', 'Syrtis Six'], ['T547', 'Syrtis Eight'],
    ['T599/10', 'Syrtis Ten'], ['T599/12', 'Syrtis Twelve'],
    ['T599/14', 'Syrtis Fourteen'], ['T599/16', 'Syrtis Sixteen'],
  ]
  for (const [fixture, title] of fixtures) {
    const path = 'reference/fixtures/' + fixture + '/map.json'
    const { mapName: id, parameters, files } = JSON.parse(readFileSync(new URL('../' + path, import.meta.url)))
    const prefix = '/maps/' + id + '/'
    scenarios.push({ id, title, scenarioFile: prefix + id + '_scenario.lua', slots: parameters.spawnCount })
    const map = extra.filter(row => row.reference === 'spec/' + path)
    assert.equal(map.length, 7)
    assert.deepEqual(map, files.map(row => ({ ...row, path: 'content' + prefix + row.path,
      source: 'reproduction', reference: 'spec/' + path, revision })))
  }
  assert.deepEqual(kit.scenarios, scenarios)

  // A correct manifest alone must reach the file inventory check only on its own verifier.
  using dir = mkdtempDisposableSync(join(tmpdir(), 'syrtis-118-'))
  const file = join(dir.path, 'manifest.json')
  writeFileSync(file, serialize(kit))
  assert.throws(() => check116(dir.path), /Wrong Syrtis installation manifest/)
  assert.throws(() => check118(dir.path), /Missing file bin\//)
  writeFileSync(file, serialize({ ...kit, revision: 'reproduction-sim-116-syrtis' }))
  assert.throws(() => check118(dir.path), /Wrong Syrtis installation manifest/)
  linkSync(file, join(dir.path, 'second.json'))
  assert.throws(() => check118(dir.path), /Expected plain file/)
})

test('T600 Independent rejects a stale base, shared sources and overlapping destinations before staging', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'syrtis-base-'))
  const root = name => join(temp.path, name)
  const base = root('base')
  const maps = [4, 6, 8, 10, 12, 14, 16].map(size => root('map-' + size))
  const out = root('output')
  for (const folder of [base, ...maps]) mkdirSync(folder)
  const file = join(base, 'manifest.json')
  writeFileSync(file, serialize(desktop('sim-116')))
  const build = () => install118(base, ...maps, out)
  assert.throws(build, /File mismatch manifest.json/)
  for (const index of maps.keys()) {
    assert.throws(() => install118(base, ...maps.with(index, base), out), /Overlapping paths/)
    assert.throws(() => install118(base, ...maps, join(maps[index], 'out')), /Overlapping paths/)
  }
  assert.throws(() => install118(base, ...maps.with(6, maps[5]), out), /Overlapping paths/)
  assert.throws(() => install118(base, ...maps, maps[6]), /Destination exists/)
  writeFileSync(file, serialize(desktop('sim-118')))
  assert.throws(build, /Missing file bin\//)
  linkSync(file, join(maps[6], 'alias'))
  assert.throws(build, /Expected plain file/)
  assert.deepEqual(readdirSync(temp.path).sort(), ['base', ...maps.map(p => p.slice(temp.path.length + 1))].sort())
})
