import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { addImages, catalog } from './desktop.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const additions = 'reproduction/sim-33-additions.tsv'

test('sim-33 preserves every sim-32 record and adds precisely the D11 images in path order', () => {
  const parent = catalog('sim-32')
  const candidate = catalog('sim-33')
  const revision = 'reproduction-sim-33'
  const expected = new Map(parent.files.map(f =>
    [f.path, f.source === 'reproduction' ? { ...f, revision } : f]))
  const images = read('../paint/d11/images.tsv').trimEnd().split('\n').slice(1)
  assert.equal(images.length, 19)
  for (const line of images) {
    const [vpath, bytes, sha256] = line.split('\t')
    const path = 'content' + vpath
    assert(!expected.has(path), path)
    expected.set(path, { path, bytes: Number(bytes), sha256, source: 'reproduction', reference: 'spec/' + additions, revision })
  }
  assert.deepEqual({ ...candidate, files: [] }, { ...parent, revision, files: [] })
  assert.equal(candidate.files.length, 6486)
  assert.equal(candidate.files.reduce((n, f) => n + f.bytes, 0), 3467030566)
  const paths = [...expected.keys()].sort()
  for (const [i, f] of candidate.files.entries()) assert.deepEqual(f, expected.get(paths[i]))
  const pins = JSON.parse(read('../paint/d11/edition.json'))
  assert.equal(hash('sha256', JSON.stringify(candidate, null, 2) + '\n'), pins.independent_manifest_sha256)
})

test('an image merge rejects overwrites, aliases, disorder and invalid DDS identities', () => {
  const row = path => ({ path, bytes: '4', sha256: 'a'.repeat(64) })
  const a = row('content/env/a.dds'), b = row('content/env/b.dds'), c = row('content/env/c.dds')
  assert.deepEqual(addImages([b], [a, c]), [a, b, c])
  assert.throws(() => addImages([row(b.path.toUpperCase())], [b]))
  for (const invalid of [[b], [a, a], [c, a], [{ ...a, bytes: '04' }], [{ ...a, sha256: 'F'.repeat(64) }]])
    assert.throws(() => addImages([b], invalid))
  for (const path of ['maps/a.dds', 'units/a.scm', 'env/../b.dds', 'env//b.dds', 'env/B.dds',
    'env/con.dds', 'env/b.dds:stream.dds', 'env\\b.dds'])
    assert.throws(() => addImages([b], [row('content/' + path)]), path)
})

test('an image cannot replace a directory or descend through a parent file', () => {
  const image = { path: 'content/env/brick.dds', bytes: '4', sha256: 'a'.repeat(64) }
  for (const path of ['content/ENV', 'content/env/BRICK.dds/layer.scm'])
    assert.throws(() => addImages([{ ...image, path }], [image]), path)
  const sibling = { ...image, path: 'content/env/brick' }
  assert.deepEqual(addImages([sibling], [image]), [sibling, image])
})

test('an addition size must be exactly representable as a safe integer', () => {
  const image = { path: 'content/env/a.dds', bytes: '9007199254740993', sha256: 'a'.repeat(64) }
  assert.throws(() => addImages([], [image]))
})

test('a relocated catalog authenticates the parent and the additions separately', async () => {
  using temp = mkdtempDisposableSync(resolve('private additions test-'))
  const local = file => join(temp.path, file)
  const parent = 'reproduction/sim-32-changes.tsv'
  for (const dir of ['reproduction', 'reference', 'atlas']) mkdirSync(local(dir))
  for (const file of ['reproduction/desktop.mjs', 'reproduction/sim-24.tsv', parent, additions,
    'reference/runtime-inputs.tsv', 'atlas/fields.tsv'])
    copyFileSync(new URL('../' + file, import.meta.url), local(file))
  const staged = await import(pathToFileURL(local('reproduction/desktop.mjs')))
  const load = () => staged.catalog('sim-33')
  for (const file of [additions, parent]) {
    const original = read('../' + file)
    renameSync(local(file), local(file + '.saved'))
    assert.throws(load, { code: 'ENOENT', path: local(file) })
    writeFileSync(local(file), original.replace(/[a-f0-9](?=\n$)/, digit => digit === '0' ? '1' : '0'))
    assert.throws(load, /Changed handoff input/)
    writeFileSync(local(file), original.replaceAll('\n', '\r\n'))
  }
  assert.equal(load().files.length, 6486)
  const malformed = 'path\tbytes\tsha256\ncontent/env/a.dds\t4\n'
  writeFileSync(local(additions), malformed)
  assert.throws(() => staged.table(additions, hash('sha256', malformed)), /Malformed row/)
})
