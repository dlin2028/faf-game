import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  linkSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync,
  symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { inspect, mount, overlay, publish, selectEdition, validate } from './assemble.mjs'

test('explicit edition selection keeps the historical handoff reproducible', () => {
  assert.equal(selectEdition('sim-26', []), 'sim-26')
  assert.equal(selectEdition('sim-26', ['--edition','sim-24']), 'sim-24')
  for (const options of [
    ['--version','sim-24'], ['--edition'], ['--edition','sim-024'], ['--edition','sim-27'],
    ['--edition','sim-23'], ['--edition','../sim-24'], ['--edition','sim-25','extra'], ['--edition',''],
  ]) assert.throws(() => selectEdition('sim-26', options))
  for (const current of ['sim-22','sim-24/..','sim-24.0','sim-99999999999999999999']) {
    assert.throws(() => selectEdition(current, []))
  }
})

const workspace = () => mkdtempDisposableSync(resolve('provider-test-'))
const cli = join(import.meta.dirname, 'assemble.mjs')
const jobs = () => [
  ['init.lua', () => 'unit\n'],
  ['content/B/X', () => Buffer.of(5, 0, 9)],
  ['content/A/Y', () => Buffer.of(10)],
]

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
    assert.equal(process.argv.length, 6, 'Pass two folder and ledger pairs')
    const [a, ledgerA, b, ledgerB] = process.argv.slice(2)
    const text = readFileSync(ledgerA, 'utf8')
    assert(text === readFileSync(ledgerB, 'utf8'), 'Ledgers differ')
    assert(text === inspect(a) && text === inspect(b), 'Ledger differs from disk')
    const [header, ...rows] = text.split('\n')
    assert.equal(header, 'path\tbytes\tsha256')
    assert.equal(rows.pop(), '')
    assert.equal(rows.length, 6276)
    let previous = ''
    for (const row of rows) {
      assert.match(row, /^[ -~]+\t[1-9]\d*\t[a-f0-9]{64}$/)
      const [name, length, digest] = row.split('\t')
      assert(name > previous, name)
      previous = name
      const bytes = readFileSync(join(a, name))
      assert.equal(bytes.length, Number(length), name)
      assert.equal(hash('sha256', bytes), digest, name)
      assert(bytes.equals(readFileSync(join(b, name))), name)
    }
    console.log('Compared', rows.length, 'files. Ledger SHA-256', hash('sha256', text))
  })
}
