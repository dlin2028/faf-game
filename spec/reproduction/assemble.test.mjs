import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  linkSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync,
  symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { catalog } from './desktop.mjs'
import { expectedProviderBytes, extendImages, imageJobs, inspect, mount, overlay, publish, selectEdition, validate } from './assemble.mjs'

test('explicit edition selection keeps the historical handoff reproducible', () => {
  assert.equal(selectEdition('sim-26', []), 'sim-26')
  assert.equal(selectEdition('sim-26', ['--edition','sim-24']), 'sim-24')
  for (const options of [
    ['--version','sim-24'], ['--edition'], ['--edition','sim-024'], ['--edition','sim-27'],
    ['--edition','sim-23'], ['--edition','../sim-24'], ['--edition','sim-25','extra'], ['--edition',''],
  ]) assert.throws(() => selectEdition('sim-26', options))
  for (const current of ['sim-22','sim-24/..','sim-24.0','sim-101999999999999999999']) {
    assert.throws(() => selectEdition(current, []))
  }
})

test('each D11 assembly size agrees with its independent desktop ledger', () => {
  const editions = readdirSync(new URL('./',import.meta.url))
    .filter(name => /^sim-\d+-(additions|changes)\.tsv$/.test(name))
    .map(name => name.split('-')[1]).filter(n => Number(n) >= 33)
    .map(n => 'sim-' + n)
  for (let n = 33; n <= 132; n++) assert(editions.includes('sim-' + n))
  for (const edition of editions) {
    const files = catalog(edition).files.filter(f => f.source === 'reproduction')
    assert.equal(files.length, Number(edition.slice(4)) >= 103 ? 6370 : Number(edition.slice(4)) >= 99 ? 6366 : Number(edition.slice(4)) >= 95 ? 6365 : Number(edition.slice(4)) >= 94 ? 6364 : Number(edition.slice(4)) >= 93 ? 6362 : Number(edition.slice(4)) >= 92 ? 6356 : Number(edition.slice(4)) >= 87 ? 6355 : Number(edition.slice(4)) >= 85 ? 6347 : Number(edition.slice(4)) >= 84 ? 6346 : Number(edition.slice(4)) >= 83 ? 6343 : Number(edition.slice(4)) >= 81 ? 6341 : Number(edition.slice(4)) >= 80 ? 6339 : Number(edition.slice(4)) >= 77 ? 6334 : Number(edition.slice(4)) >= 70 ? 6327 : ['sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'].includes(edition) ? 6325 : edition === 'sim-55' ? 6308 : edition === 'sim-54' ? 6300 : ['sim-50','sim-51','sim-52','sim-53'].includes(edition) ? 6299 : ['sim-45','sim-46','sim-47','sim-48','sim-49'].includes(edition) ? 6298 : edition === 'sim-43' || edition === 'sim-44' ? 6296 : 6295, edition)
    assert.equal(expectedProviderBytes(edition), files.reduce((sum,f) => sum+f.bytes,0), edition)
  }
})

test('D11 editions explicitly extend only the sim-32 brief', () => {
  assert.equal(selectEdition('sim-32', []), 'sim-32')
  for (const n of [24, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46]) {
    assert.equal(selectEdition('sim-32', ['--edition', 'sim-' + n]), 'sim-' + n)
  }
  assert.throws(() => selectEdition('sim-33', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-33']))
  assert.throws(() => selectEdition('sim-34', []))
  assert.throws(() => selectEdition('sim-35', []))
  assert.throws(() => selectEdition('sim-40', []))
  assert.throws(() => selectEdition('sim-41', []))
  assert.throws(() => selectEdition('sim-42', []))
  assert.throws(() => selectEdition('sim-43', []))
  assert.throws(() => selectEdition('sim-44', []))
  assert.throws(() => selectEdition('sim-45', []))
  assert.throws(() => selectEdition('sim-46', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-40']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-41']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-42']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-43']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-44']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-45']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-46']))
  assert.throws(() => selectEdition('sim-39', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-39']))
  assert.throws(() => selectEdition('sim-38', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-38']))
  assert.throws(() => selectEdition('sim-37', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-37']))
  assert.throws(() => selectEdition('sim-36', []))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-36']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-35']))
  assert.throws(() => selectEdition('sim-31', ['--edition', 'sim-34']))
  for (const options of [['--edition', 'sim-133'], ['--edition', 'sim-033'],
    ['--edition', 'sim-33', '--edition', 'sim-32']]) {
    assert.throws(() => selectEdition('sim-32', options))
  }
})

const parent = [
  { name: 'urb5101_albedo', w: 256, h: 256, levels: 9, format: 'DXT1' },
  { name: 'urb5101_normalsts', w: 512, h: 512, levels: 10, format: 'DXT5' },
].map(row => ({ ...row, path: '/units/urb5101/' + row.name + '.dds',
  role: 'stat', source: 'texture-dimensions.tsv' }))
const promotions = ['vpath\tprevious_role\trole\tseats',
  ...parent.map(r => r.path + '\tstat\tload\t1,2')].join('\n')
const extra = [
  'vpath\trole\twidth\theight\tmip_count\tformat',
  '/env/common/splats/scorch_010_albedo.dds\tload\t128\t128\t8\tDXT5',
  '/textures/ui/common/faction_icon-lg/cybran_ico.dds\tload\t60\t60\t1\tDXT5',
  '/textures/ui/common/menus02/background-paint02_bmp.dds\tload\t1024\t768\t11\tDXT5',
  '/textures/ui/common/menus02/background-paint04_bmp.dds\tload\t1024\t768\t1\tDXT5',
  '/textures/ui/common/menus02/background-paint05_bmp.dds\tload\t1024\t768\t1\tDXT5',
  '/textures/ui/common/scx_menu/gameselect/map-panel-glow_bmp.dds\tload\t260\t260\t1\tDXT5',
  ...['glow-ll', 'glow-lr', 'glow-ul', 'glow-ur', 'll', 'lr', 'ul', 'ur'].map(corner =>
    '/textures/ui/common/scx_menu/panel-brackets/bracket-' + corner + '_bmp.dds\tload\t120\t180\t1\tDXT5'),
  '/units/urb5101/urb5101_lod1_albedo.dds\tload\t64\t64\t7\tDXT1',
  '/units/urb5101/urb5101_lod1_specteam.dds\tload\t64\t64\t7\tDXT3',
  '/units/urc1101/urc1101_lod1_specteam.dds\tload\t256\t256\t9\tDXT3',
  '/units/urc1301/urc1301_lod1_specteam.dds\tload\t256\t256\t9\tDXT3',
  '/units/urc1401/urc1401_lod1_specteam.dds\tload\t256\t256\t9\tDXT3',
]

test('merge 19 loads in ASCII order and promote exactly two stat rows without replacing them', () => {
  const other = { ...parent[0], path: '/units/other.dds', name: 'other' }
  const rows = extendImages([other, ...parent], extra.join('\n'), promotions)
  const paths = rows.map(r => r.path)
  assert.equal(rows.length, 22)
  assert.deepEqual(paths, [...paths].sort())
  assert.deepEqual(rows.filter(r => r.source === 'texture-dimensions.tsv'),
    [other, ...parent.map(r => ({ ...r, role: 'load' }))])
  assert(parent.every(r => r.role === 'stat'))
  const added = rows.filter(r => r.source === 'fixtures/D11/textures-extra.tsv')
  assert.deepEqual(added.map(r => [r.path, r.role, r.w, r.h, r.levels, r.format].join('\t')), extra.slice(1))
  for (const row of added) {
    assert.equal(row.name, row.path.split('/').at(-1).slice(0, -4))
    assert([row.w, row.h, row.levels].every(Number.isInteger))
  }
})

test('reject malformed, reordered, repeated, missing or conflicting D11 records', () => {
  const text = extra.join('\n')
  for (const bad of [extra.slice(0, -1).join('\n'), text + '\n' + extra[1],
    text.replace(extra[1], extra[2]), [extra[0], extra[2], extra[1], ...extra.slice(3)].join('\n'),
    text.replace('vpath', 'path'), text.replace('paint04', 'paint03'), text.replace('common/', '../'),
    text.replace('load', 'stat'), text.replace('128', '0128'), text.replace('DXT5', 'DXT3'),
    text.replace('\t11\t', '\t1\t'), text.replace('\t11\t', '\t1\t').replace('paint04_bmp.dds\tload\t1024\t768\t1\t',
      'paint04_bmp.dds\tload\t1024\t768\t11\t'), text + '\t', text + '\n']) {
    assert.throws(() => extendImages(parent, bad, promotions))
  }
  for (const bad of [promotions.replace('stat', 'load'), promotions.replace('1,2', '1'),
    promotions.replace('normalsts', 'albedo'), promotions.split('\n').reverse().join('\n')]) {
    assert.throws(() => extendImages(parent, text, bad))
  }
  for (const rows of [parent.slice(1), [...parent, parent[0]], [...parent, { path: extra[1].split('\t')[0] }],
    ...[{ role: 'load' }, { source: 'wrong.tsv' }, { h: 128 }, { format: 'DXT3' }].map(change =>
      [{ ...parent[0], ...change }, parent[1]])]) {
    assert.throws(() => extendImages(rows, text, promotions))
  }
})

const workspace = () => mkdtempDisposableSync(resolve('provider-test-'))
const cli = join(import.meta.dirname, 'assemble.mjs')
const jobs = () => [
  ['init.lua', () => 'unit\n'],
  ['content/B/X', () => Buffer.of(5, 0, 9)],
  ['content/A/Y', () => Buffer.of(10)],
]

test('old editions need no D11 inputs and only new rows use the new drawing module', async () => {
  using tmp = workspace()
  const path = name => join(tmp.path, name)
  for (const dir of ['paint/art', 'paint/reproduction']) mkdirSync(path(dir), { recursive: true })
  const other = Array.from({ length: 3533 }, (_, i) => ({
    path: '/textures/' + String(i).padStart(4, '0') + '.dds', role: 'stat', source: 'example.tsv',
  }))
  writeFileSync(path('paint/images.tsv'), JSON.stringify([...other, ...parent]) + '\n')
  writeFileSync(path('paint/reproduction/reproduce.mjs'), [
    'export const parseInventory = JSON.parse',
    'export class Raster {}',
    'export const encodeDDS = (row, image) => image',
  ].join('\n'))
  writeFileSync(path('paint/art/illustrations.mjs'),
    "export const draw = row => Buffer.of(row.role === 'load' ? 2 : 1)")
  const earlier = new Map(await imageJobs(tmp.path, 'sim-32'))
  assert.equal(earlier.size, 3535)
  for (const row of parent) assert.deepEqual(earlier.get('content' + row.path)(), Buffer.of(1))
  const build = () => imageJobs(tmp.path, 'sim-33')
  await assert.rejects(build, { code: 'ENOENT' })
  for (const dir of ['fixtures/D11', 'paint/d11']) mkdirSync(path(dir), { recursive: true })
  const table = path('fixtures/D11/textures-extra.tsv')
  const art = path('paint/d11/tidewatch.mjs')
  writeFileSync(table, extra.join('\r\n') + '\r\n')
  writeFileSync(path('fixtures/D11/textures-promotions.tsv'), promotions + '\n')
  writeFileSync(art, [
    'export function draw({w, h, levels, format}, Raster) {',
    '  let size = 128',
    '  for (let i = 0; i < levels; i++) {',
    "    size += Math.ceil(w / 4) * Math.ceil(h / 4) * (format === 'DXT1' ? 8 : 16)",
    '    w = Math.max(1, w >> 1)',
    '    h = Math.max(1, h >> 1)',
    '  }',
    '  return Buffer.alloc(size, 3)',
    '}',
  ].join('\n'))
  for (const file of [table, path('fixtures/D11/textures-promotions.tsv'), art]) {
    linkSync(file, path('link'))
    await assert.rejects(build, /plain file/)
    unlinkSync(path('link'))
  }
  const current = new Map(await build())
  assert.equal(current.size, 3554)
  const promoted = new Set(parent.map(row => 'content' + row.path))
  let added = 0
  for (const [name, render] of current) {
    const bytes = render()
    if (earlier.has(name)) assert.deepEqual(bytes, Buffer.of(promoted.has(name) ? 2 : 1))
    else {
      assert.equal(bytes[0], 3)
      added += bytes.length
    }
  }
  assert.equal(added, 3160248)
  for (const row of parent) assert.deepEqual(earlier.get('content' + row.path)(), Buffer.of(1))
})

test('Reject nonportable names, duplicates, mixed directory casing and file conflicts', () => {
  for (const part of ['..', '.', 'a//b', 'a/', '/path', 'C:/path', 'z:stream', 'z\\x', 'a\tb',
    'a\nb', 'b ', 'r.', 'NUL', 'coN.dds', 'Aux .dds', 'conout$', 'LPT9.d', 'com1/e', 'ç']) {
    assert.throws(() => validate([['content/' + part]]), undefined, part)
  }
  assert.throws(() => validate([['outside']]))
  for (const name of ['A/Y', 'a/y', 'a/X', 'A', 'A/Y/Z']) {
    assert.throws(() => validate([...jobs(), ['content/' + name]]))
  }
})

test('Preserve exact edition rows including negative zero and reject invalid changes', () => {
  const mesh = '{"path":"/units/b.scm","scale":[1,2,3],"detail":1,"joints":[],"parts":[]}'
  const clip = '{"path":"/units/z.sca","duration":1,"frames":2,"tracks":[]}'
  const first = mesh.replace('b.scm', 'a.scm')
  const changed = mesh.replace('1,2,3', '1,-0,3')
  const [meshes, clips] = overlay(mesh, clip, first + '\n' + changed)
  assert.deepEqual(meshes, [first, changed])
  assert(Object.is(JSON.parse(meshes[1]).scale[1], -0))
  assert.deepEqual(clips, [clip])
  for (const bad of [mesh, '', first + '\n', changed + '\n' + first, first + '\n' + first,
    first.replace('a.scm', '../a.scm'), first.replace('.scm', '.sca'), first.replace('parts', 'tracks'),
    first.replace('a.scm', 'a.exe'), first.replace('a.scm', 'con.scm')]) {
    assert.throws(() => overlay(mesh, clip, bad))
  }
})

test('Read only package names and keep their order, content last', () => {
  const row = name => 'faf\t' + name + '.nx2\t1\t' + '0'.repeat(64)
  const data = ['source\trelative\tbytes\tsha256', row('ignored').replace('faf', 'engine'),
    ...'ihgfedcba'.split('').map(row)].join('\n')
  const text = mount(data)
  assert(!text.includes('ignored'))
  assert(text.indexOf('packages/i.nx2') < text.indexOf('packages/a.nx2'))
  assert(text.endsWith('    { dir = InitFileDir .. "/content", mountpoint = "/" },\n}\nhook = { "/schook" }\nprotocols = {}\n'))
  for (const bad of ['../g', 'g:other', 'NUL', 'i', 'G\\x', '/mount']) {
    assert.throws(() => mount(data.replace('g.nx2', bad + '.nx2')))
  }
})

test('CLI refuses existing destinations, overlap and symbolic directory links before work', () => {
  using tmp = workspace()
  const path = name => join(tmp.path, name)
  mkdirSync(path('brief'))
  mkdirSync(path('existing'))
  writeFileSync(path('saved'), 'keep')
  symlinkSync(path('brief'), path('alias'), 'junction')
  for (const [input, out, ledger, expected] of [
    ['brief', 'existing', 'new.tsv', /Destination exists/],
    ['brief', 'new', 'saved', /Destination exists/],
    ['brief', 'new', 'NEW', /Overlapping/],
    ['brief', 'brief/new', 'new.tsv', /Overlapping/],
    ['brief', 'new', 'alias/new.tsv', /plain directory/],
    ['brief', 'alias/new', 'new.tsv', /plain directory/],
    ['alias', 'new', 'new.tsv', /plain directory/],
  ]) {
    const run = spawnSync(process.execPath, [cli, input, out, ledger], { cwd: tmp.path, encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.match(run.stderr, expected)
  }
  assert.deepEqual(readdirSync(tmp.path).sort(), ['alias', 'brief', 'existing', 'saved'])
  assert.equal(readFileSync(path('saved'), 'utf8'), 'keep')
  assert.deepEqual(readdirSync(path('existing')), [])
  assert.deepEqual(readdirSync(path('brief')), [])
})

test('Refuse linked design tables before loading modules', () => {
  using tmp = workspace()
  const path = name => join(tmp.path, name)
  mkdirSync(path('brief/atlas'), { recursive: true })
  writeFileSync(path('other'), 'keep')
  linkSync(path('other'), path('brief/atlas/catalog.tsv'))
  const run = spawnSync(process.execPath, [cli, 'brief', 'new', 'new.tsv'], { cwd: tmp.path, encoding: 'utf8' })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /plain file/)
  assert.deepEqual(readdirSync(tmp.path).sort(), ['brief', 'other'])
  assert.equal(readFileSync(path('other'), 'utf8'), 'keep')
})

test('Hash staged bytes, detect mutations, extra and missing files, refuse linked files', () => {
  using tmp = workspace()
  const out = join(tmp.path, 'data'), tsv = join(tmp.path, 'record.tsv')
  publish(jobs(), out, tsv)
  const data = readFileSync(tsv, 'utf8')
  const rows = jobs().sort(([a], [b]) => a < b ? -1 : 1)
  assert.equal(data, 'path\tbytes\tsha256\n' + rows.map(([name, make]) =>
    [name, make().length, hash('sha256', make())].join('\t') + '\n').join(''))
  assert.equal(inspect(out), data)
  const file = join(out, 'init.lua')
  writeFileSync(file, 'edit\n')
  assert.notEqual(inspect(out), data)
  unlinkSync(file)
  assert.notEqual(inspect(out), data)
  writeFileSync(file, 'unit\n')
  writeFileSync(join(out, 'content', 'extra'), 'extra')
  assert.notEqual(inspect(out), data)
  linkSync(file, join(tmp.path, 'link'))
  assert.throws(() => inspect(out), /plain file/)
})

test('Fail a render or stage verification before publishing any files', () => {
  using tmp = workspace()
  const out = join(tmp.path, 'data'), tsv = join(tmp.path, 'record.tsv')
  assert.throws(() => publish(jobs(), out, tsv, 10), /Unexpected provider size/)
  assert.deepEqual(readdirSync(tmp.path), [])
  assert.throws(() => publish([['init.lua', () => Buffer.alloc(0)]], out, tsv), /Empty file/)
  const batch = jobs()
  batch.push(['content/z', () => {
    const [stage] = readdirSync(tmp.path)
    writeFileSync(join(tmp.path, stage, 'init.lua'), 'edit\n')
    return 'last'
  }])
  assert.throws(() => publish(batch, out, tsv), /Staged files differ/)
  assert.deepEqual(readdirSync(tmp.path), [])
})

if (process.argv.length > 2) {
  test('Compare both complete trees and both ledgers', () => {
    assert([6, 8].includes(process.argv.length), 'Pass two folder and ledger pairs and optional edition')
    const edition = selectEdition('sim-32', process.argv.slice(6))
    const [a, ledgerA, b, ledgerB] = process.argv.slice(2)
    const text = readFileSync(ledgerA, 'utf8')
    assert(text === readFileSync(ledgerB, 'utf8'), 'Ledgers differ')
    assert(text === inspect(a) && text === inspect(b), 'Ledger differs from disk')
    const [header, ...rows] = text.split('\n')
    assert.equal(header, 'path\tbytes\tsha256')
    assert.equal(rows.pop(), '')
    const d11 = expectedProviderBytes(edition) !== undefined
    assert.equal(rows.length, (d11 ? 6295 : 6276) + (Number(edition.slice(4)) >= 70 ? 32 : ['sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'].includes(edition) ? 30 : edition === 'sim-55' ? 13 : edition === 'sim-54' ? 5 : ['sim-50','sim-51','sim-52','sim-53'].includes(edition) ? 4 : ['sim-45','sim-46','sim-47','sim-48','sim-49'].includes(edition) ? 3 : Number(edition === 'sim-43' || edition === 'sim-44')))
    const additions = new Set(extra.slice(1).map(line => 'content' + line.split('\t')[0]))
    let total = 0, added = 0
    let previous = ''
    for (const row of rows) {
      assert.match(row, /^[ -~]+\t[1-9]\d*\t[a-f0-9]{64}$/)
      const [name, length, digest] = row.split('\t')
      assert(name > previous, name)
      previous = name
      const bytes = readFileSync(join(a, name))
      total += bytes.length
      if (additions.delete(name)) added += bytes.length
      assert.equal(bytes.length, Number(length), name)
      assert.equal(hash('sha256', bytes), digest, name)
      assert(bytes.equals(readFileSync(join(b, name))), name)
    }
    assert.equal(previous, 'init.lua')
    if (d11) {
      assert.equal(additions.size, 0)
      assert.equal(added, 3160248)
      assert.equal(total, expectedProviderBytes(edition))
    } else assert.equal(added, 0)
    console.log('Compared', rows.length, 'files. Ledger SHA-256', hash('sha256', text))
  })
}
