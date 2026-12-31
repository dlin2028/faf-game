import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { auditAccess, auditRegistry } from '../tools/access.mjs'
import { inputList, readTable } from '../tools/runtime.mjs'
import { loadReconstruction } from '../tools/reconstruction.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { libraryCatalog } from '../spec/reproduction/syrtis.mjs'

const root = 'C:\\Private Demo'
const replay = 'D:\\Runs\\One\\game.scfareplay'
const toolDir = 'C:\\Test Tools'
const local = 'D:\\Runs\\One\\Local'
const generation = '606cdcc464c9d167'
const cache = local + '\\scfa-re\\scfa-' + generation + '\\scfa.nx2\\lua\\siminit.lua'
const base = '/maps/relay_plain.v0001/relay_plain'
const map = base + '.scmap'
const model = 'content/env/terrain pieces/rock_lod0.scm'
const wreckage = 'content/props/defaultwreckage/defaultwreckage_prop.bp'
const packages = ['effects', 'env', 'loc', 'lua', 'meshes', 'projectiles', 'units']
const manifest = {
  scenarios: [{ scenarioFile: base + '_scenario.lua' }],
  files: [
    ...inputList().filter(row => row.source === 'faf'),
    { path: 'init.lua', source: 'local' },
    ...['.scmap', '_scenario.lua', '_save.lua', '_script.lua'].map(suffix => ({
      path: 'content' + base + suffix, source: 'maps',
    })),
    { path: wreckage, source: 'prop' },
    { path: model, source: 'models' },
    { path: 'content/textures/terrain.dds', source: 'textures' },
  ],
}
const options = { root, replay, toolDir, local, manifest, map }
const installed = name => root + '\\' + name.replaceAll('/', '\\')
const data = [
  'map ' + installed('init.lua'),
  'open ' + replay,
  'read ' + toolDir + '\\scfa-lua.nx2\\manifest.txt',
  'map ' + cache,
  ...packages.map(name => 'read ' + installed('packages/' + name + '.nx2/files/example.bp')),
  'read ' + installed('content' + map),
  'open ' + installed('content' + base + '_save.lua'),
  'read ' + installed('content' + base + '_script.lua'),
  'map ' + installed(wreckage),
  'map ' + installed(model),
]
const trace = data.join('\n').toLowerCase()

test('saved access reports release the large traces they describe', () => {
  const helper = fileURLToPath(new URL('./helpers/retained-access.mjs', import.meta.url))
  execFileSync(process.execPath, ['--expose-gc', helper], {
    windowsHide: true, input: JSON.stringify({ options, trace, generation })
  })
})

test('only the exact independent edition can count its own positive mesh reads', () => {
  const {manifest: separate} = loadReconstruction()
  const alternate = { ...options, manifest: separate }
  const path = separate.files.find(r => r.source==='reproduction' && r.path.endsWith('.scm')).path
  const sample = [...data.slice(0,-1),'open ' + installed(path)]
  const markup = sample.join('\n')
  assert.equal(auditAccess(markup, alternate).models, 1)
  assert.throws(()=>auditAccess([...data.slice(0,-1),'stat ' + installed(path)].join('\n'),alternate),/Missing generated SCM/)
  const changed = structuredClone(separate)
  changed.files.find(r=>r.path===path).bytes++
  assert.throws(()=>auditAccess(markup, { ...options, manifest:changed }), /reproduction manifest/i)
  const falseLabel = structuredClone(manifest)
  falseLabel.files.find(r=>r.path===model).source='reproduction'
  assert.throws(()=>auditAccess(trace,{...options,manifest:falseLabel}), /Missing generated SCM/)
})

test('T555 accepts actual model reads from the pinned independent library on each generated field', () => {
  const kit = libraryCatalog()
  const mesh = kit.files.find(r => r.source === 'reproduction' && r.path.endsWith('.scm')).path
  for (const {scenarioFile} of kit.scenarios.slice(61)) {
    const stem = scenarioFile.slice(0,-'_scenario.lua'.length)
    const check = (manifest,op='read') => {
      const records = data.slice(0,-1).map(r => r.replace(installed('content'+base),installed('content'+stem)))
      records.push(op+' '+installed(mesh))
      return auditAccess(records.join('\n'),{...options,manifest,map:stem+'.scmap'})
    }
    assert.equal(check(kit).models,1)
    assert.throws(() => check(kit,'stat'),/Missing generated SCM/)
    assert.throws(() => check({...kit,revision:'reproduction-sim-108-syrtis'}),/Invalid independent Syrtis/)
    const changed = structuredClone(kit)
    changed.files.find(r => r.path === mesh).bytes++
    assert.throws(() => check(changed),/Invalid independent Syrtis/)
  }
})

test('T482 requires the pinned independent manifest and a positive sim-103 model read',()=>{
  const kit=catalog('sim-103')
  const path=kit.files.find(r=>r.source==='reproduction' && r.path.endsWith('.scm')).path
  const sample=operation=>[...data.slice(0,-1),operation+' '+installed(path)].join('\n')
  const check=(manifest,op='map')=>auditAccess(sample(op),{...options,manifest})
  for(const op of ['map','open','read'])assert.equal(check(kit,op).models,1)
  assert.throws(()=>check(kit,'stat'),/Missing generated SCM/)
  const older=loadReconstruction().manifest
  assert.throws(()=>check({...older,revision:kit.revision}),/Invalid reproduction manifest/)
  kit.files.find(r=>r.path===path).bytes++
  assert.throws(()=>check(kit),/Invalid reproduction manifest/)
})

test('counts searches and stats separately from resolved data without requiring a scenario read', () => {
  const report = auditAccess([
    trace, 'map ' + installed(model.toUpperCase()), 'stat ' + installed('content/textures/terrain.dds'),
    'list /schook/ *.lua recursive', 'list /preferences/ game.prefs', 'listed /env/terrain pieces/rock_lod0.scm', '',
  ].join('\r\n'), options)
  assert.deepEqual(report.operations, { map: 5, read: 10, open: 2, stat: 1, list: 2, listed: 1 })
  assert.deepEqual(report.packages, packages)
  assert.equal(report.generation, generation)
  assert.equal(report.content, 5)
  assert.equal(report.models, 1)
})

test('allows either optional package, and requires every mandatory target to have a data operation', () => {
  const extra = ['etc', 'textures'].map(name => 'open ' + installed('packages/' + name + '.nx2/foo.dds'))
  const report = auditAccess([trace, ...extra].join('\n'), options)
  assert.deepEqual(report.packages, [...packages, 'etc', 'textures'].sort())
  for (const [i, line] of data.entries()) {
    const onlyStat = data.with(i, line.replace(/^\w+/, 'stat'))
    assert.throws(() => auditAccess([...onlyStat, ...extra].join('\n'), options), /Missing/, line)
  }
})

test('checks package pins, content membership and scenario even for files the trace did not read', () => {
  for (const file of manifest.files.filter(row => row.source === 'faf' || row.path !== 'content/textures/terrain.dds')) {
    const files = manifest.files.filter(row => row !== file)
    assert.throws(() => auditAccess(trace, { ...options, manifest: { ...manifest, files } }), Error, file.path)
  }
  for (const edit of [
    other => { other.files.find(row => row.path === 'packages/etc.nx2').sha256 = '0'.repeat(64) },
    other => { other.files.find(row => row.path === model).source = 'maps' },
    other => { other.scenarios[0].scenarioFile = '/maps/wrong/wrong_scenario.lua' },
    other => { other.files.push({ path: 'packages/extra.nx2', source: 'faf' }) },
    other => { other.files.push({ path: model.toUpperCase(), source: 'models' }) },
  ]) {
    const other = structuredClone(manifest)
    edit(other)
    assert.throws(() => auditAccess(trace, { ...options, manifest: other }))
  }
})

test('rejects unexpected destinations even for metadata or after all required reads', () => {
  for (const file of [
    replay + '.bak', replay.replace('One', 'Two'), installed('other/init.lua'),
    installed('bin/scfa-lua.nx2/manifest.txt'), installed('content/not-generated.scm'),
    installed('packages/units.nx2.bak/test.bp'), installed('packages/fake.nx2/test.bp'),
    installed('packages/lua.nx2'), installed('packages/lua.nx2/../units.nx2/test.bp'),
    installed('packages/lua.nx2/path/./foo'), installed('packages/lua.nx2//foo'),
    installed('packages/lua.nx2/name:stream'), installed('packages/lua.nx2/foo. /test'),
    installed('packages/lua.nx2/CON.txt'), installed('packages/lua.nx2/a\tb'),
    installed('../Private Demo/init.lua'), root + ' copy\\init.lua',
    toolDir + '\\scfa-lua.nx2\\other.txt', cache.replace(local, local + '2'),
    cache.replace(generation, '0'.repeat(16)), cache.replace(generation, 'abc'),
    cache.replace(generation, generation.toUpperCase()),
    cache.replace('scfa.nx2', 'override.nx2'), cache.replace('\\lua\\', '\\ui\\'),
  ]) {
    assert.throws(() => auditAccess(trace + '\nstat ' + file, options), Error, file)
  }
  for (const inside of [root, installed('game.scfareplay')]) {
    assert.throws(() => auditAccess(trace.replace(replay.toLowerCase(), inside), { ...options, replay: inside }))
  }
})

test('refuses malformed physical rows, virtual results and searches', () => {
  for (const row of [
    '', '   ', 'write ' + replay, 'open\t' + replay, 'open  ' + replay, 'read /lua/example.lua',
    'list relative/ *.bp', 'list /units/ ', 'list /units/ *.bp unknown', 'list /units/ * ../x',
    'list /../units/ *.bp', 'list /units/ */*.bp', 'list /units/ *.bp recursive recursive',
    'listed ../file', 'listed /../file', 'listed /foo\\bar', 'listed /lua/*.lua', 'listed ' + replay,
  ]) {
    assert.throws(() => auditAccess([row, trace].join('\n'), options), Error, row)
  }
  assert.throws(() => auditAccess(trace + '\n\n', options))
  assert.throws(() => auditAccess('', options))
})

const registry = readTable('fixtures/T02/registry').map(row => row.ordinal + ' ' + row.identifier)

test('accepts all native ordinals and complete identifiers including internal spaces', () => {
  assert.deepEqual(auditRegistry(registry.join('\r\n') + '\r\n'), { registrations: 5334 })
})

test('reports the first missing, reordered, changed or extra ordinal', () => {
  for (const [rows, ordinal] of [
    [[], 0], [registry.slice(0, -1), 5333], [[...registry, registry[0]], 5334],
    [registry.with(925, registry[925].split(' ').slice(0, 2).join(' ')), 925],
    [registry.with(1, registry[2]).with(2, registry[1]), 1],
    [registry.with(3, registry[3].toUpperCase()).with(5, ''), 3],
    [registry.with(4, '0' + registry[4]), 4], [registry.with(5, registry[5].replace(' ', '\t')), 5],
  ]) {
    assert.throws(() => auditRegistry(rows.join('\n')), new RegExp('ordinal ' + ordinal + '\\b'))
  }
})
