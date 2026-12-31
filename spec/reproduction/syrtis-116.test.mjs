import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { linkSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from './desktop.mjs'
import { catalog116, check116, checkThree, install116 } from './syrtis.mjs'

const serialize = value => JSON.stringify(value, null, 2) + '\n'
const identity = value => hash('sha256', serialize(value))
const total = rows => rows.reduce((sum, row) => sum + row.bytes, 0)
const revision = 'reproduction-sim-116-syrtis'
const basePin = 'cf4af52ff44d497e1355f6d06e284c7f060d3976500a6de20facefe70f05bfa6'
const outputPin = '7c264e4e2c4be32578e4005b926e5b4b582734b993f29a1329ad658b60d4cfb7'

test('T580 Independent inherits the sim-116 catalog and adds each declared field under its exact name', () => {
  const base = desktop('sim-116')
  const kit = catalog116()
  assert.deepEqual([identity(base), base.files.length, total(base.files)], [basePin, 6561, 3492070494])
  assert.deepEqual([identity(kit), kit.revision, kit.files.length, total(kit.files)], [outputPin, revision, 6624, 3539412391])
  const generated = kit.files.filter(r => r.source === 'reproduction')
  assert.deepEqual([generated.length, total(generated), kit.files.length - generated.length], [6433, 2739622058, 191])
  const previous = new Set(base.files.map(r => r.path))
  assert.deepEqual(kit.files.filter(row => previous.has(row.path)), base.files)
  const extra = kit.files.filter(row => !previous.has(row.path))
  assert(extra.every(row => row.revision === revision && row.source === 'reproduction'))
  const images = extra.filter(row => row.reference === 'spec/paint/neroxis')
  assert.deepEqual([images.length, total(images)], [42, 22528500])
  const scenarios = [...base.scenarios]
  for (const [fixture, title] of [['T525', 'Syrtis Plateau'], ['T538', 'Syrtis Six'], ['T547', 'Syrtis Eight']]) {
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
  using dir = mkdtempDisposableSync(join(tmpdir(), 'syrtis-116-'))
  const file = join(dir.path, 'manifest.json')
  writeFileSync(file, serialize(kit))
  assert.throws(() => checkThree(dir.path), /Wrong Syrtis installation manifest/)
  assert.throws(() => check116(dir.path), /Missing file bin\//)
  writeFileSync(file, serialize({ ...kit, revision: 'reproduction-sim-114-syrtis' }))
  assert.throws(() => check116(dir.path), /Wrong Syrtis installation manifest/)
  linkSync(file, join(dir.path, 'second.json'))
  assert.throws(() => check116(dir.path), /Expected plain file/)
})

test('T580 Independent rejects a stale base, shared sources and overlapping destinations before staging', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'syrtis-base-'))
  const [base, four, six, eight, out] = ['base', 'four', 'six', 'eight', 'output'].map(name => join(temp.path, name))
  for (const folder of [base, four, six, eight]) mkdirSync(folder)
  const file = join(base, 'manifest.json')
  writeFileSync(file, serialize(desktop('sim-114')))
  const build = () => install116(base, four, six, eight, out)
  assert.throws(build, /File mismatch manifest.json/)
  assert.throws(() => install116(base, four, base, eight, out), /Overlapping paths/)
  assert.throws(() => install116(base, four, six, eight, join(six, 'out')), /Overlapping paths/)
  assert.throws(() => install116(base, four, six, eight, four), /Destination exists/)
  writeFileSync(file, serialize(desktop('sim-116')))
  assert.throws(build, /Missing file bin\//)
  linkSync(file, join(four, 'alias'))
  assert.throws(build, /Expected plain file/)
  assert.deepEqual(readdirSync(temp.path).sort(), ['base', 'eight', 'four', 'six'])
})
