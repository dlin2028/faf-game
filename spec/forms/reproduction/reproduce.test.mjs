import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { encodeMesh, encodeClip, checksums } from './reproduce.mjs'

const origin = [0, 0, 0]
const root = ['R', -1, [0, 2, -0], 0, origin, [1, 0, 0, 0]]
const tip = ['Tip!', 0, [2, 3, 4], Math.PI / 2, [2, 1, 4], [0, 1, 0, 0]]
const panel = ['panel', [0, 1, 0], 4, [0, 2, 0]]
const block = ['block', [0, 2, 1], [2, 4, 6], 1, 1, 0.5, 0, [0.5, 1.5], 2]
const mesh = { path: '/vehicles/test 01.scm', scale: [1, 1, 1], detail: 0, joints: [root, tip], parts: [panel] }
const first = [-0, 2, 3, 4, 5, 6, 7]
const last = [1, 2, 3, 0, 0, 1, 0]
const clip = {
  path: '/moves/idle.sca', duration: 1.25, frames: 3,
  tracks: [['B', [first, null, null]], ['Arm', [last, first, last]]],
}

function floats(buffer, at, count) {
  return Array.from({ length: count }, (_, i) => buffer.readFloatLE(at + i * 4))
}

function vertex(buffer, index, offset = 0, count = 3) {
  return floats(buffer, buffer.readUInt32LE(16) + 68 * index + offset, count)
}

test('block writes aligned labels, inverse binds, local poses, palette, scaled faces and triangle winding', () => {
  const b = encodeMesh({ ...mesh, scale: [2, 3, 4], parts: [block] })
  const v = 72 + 216
  const i = v + 24 * 68
  assert.equal(b.length, i + 36 * 2)
  assert.equal(b.toString('ascii', 0, 4), 'MODL')
  assert.deepEqual(Array.from({ length: 15 }, (_, j) => b.readUInt32LE(4 + j * 4)),
    [5, 72, 2, v, 0, 24, i, 36, 0, 0, 2, 0, 0, 0, 0])
  assert.equal(b.toString('ascii', 64, 72), 'R\0Tip!\0\0')
  assert.deepEqual(floats(b, 72, 23), [
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -0, -2, 0, 1, ...origin, 1, 0, 0, 0,
  ])
  assert.equal(b.readUInt32LE(72 + 92), 64)
  assert.equal(b.readInt32LE(72 + 96), -1)
  assert.equal(b.readBigUInt64LE(72 + 100), 0n)
  const c = Math.fround(Math.cos(Math.PI / 2))
  assert.deepEqual(floats(b, 180, 23), [
    1, 0, 0, 0, 0, c, -1, 0, 0, 1, c, 0, -2, -4, 3, 1, 2, 1, 4, 0, 1, 0, 0,
  ])
  assert.equal(b.readUInt32LE(180 + 92), 66)
  assert.equal(b.readInt32LE(180 + 96), 0)
  assert.deepEqual(vertex(b, 0, 0, 16), [
    -2, 0, 16, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0.54, 0.04, 0.54, 0.04,
  ].map(Math.fround))
  assert.equal(b.readUInt32LE(v + 64), 1)
  assert.deepEqual(vertex(b, 2), [2, 12, 16])
  assert.deepEqual(vertex(b, 16), [-2, 0, -8])
  assert.deepEqual(vertex(b, 20, 48, 4), [0.04, 0.54, 0.04, 0.54].map(Math.fround))
  assert.deepEqual(Array.from({ length: 6 }, (_, j) => b.readUInt16LE(i + j * 2)), [0, 2, 1, 0, 3, 2])
})

test('beam uses a free basis and removes the cut corners at detail two', () => {
  const parts = [['beam', origin, [0, 0, 1], 4, 2, 0, 0, 1, 0.25, 3]]
  const close = encodeMesh({ ...mesh, parts })
  assert.equal(close.readUInt32LE(12), 1)
  assert.equal(close.readUInt32LE(24), 48)
  assert.equal(close.readUInt32LE(32), 84)
  assert.deepEqual(vertex(close, 0), [-1.5, -1, 0])
  const far = encodeMesh({ ...mesh, parts, detail: 2 })
  assert.equal(far.readUInt32LE(24), 24)
  assert.deepEqual(vertex(far, 0), [-2, -1, 0])
})

test('round chooses a vertical basis, reduces the segment count and selects caps', () => {
  for (const [ends, count] of [['both', 36], ['start', 30], ['end', 30], ['none', 24]]) {
    const parts = [['round', origin, [0, 1, 0], 1, 0, 0, 2, 1, 9, ends]]
    const b = encodeMesh({ ...mesh, parts, detail: 1 })
    assert.equal(b.readUInt32LE(24), count)
    assert.deepEqual(vertex(b, 0), [1, 0, 0])
    assert.deepEqual(vertex(b, 2), [1, 1, -Math.sqrt(3)].map(Math.fround))
    if (ends === 'start') assert.equal(vertex(b, 24)[1], 0)
    if (ends === 'end') assert.deepEqual(vertex(b, 24), [2, 1, 0])
  }
})

test('plate reverses a clockwise profile and tapers toward its mean', () => {
  const parts = [['plate', [[0, 0], [4, 0], [4, 2], [0, 2]], 0, 2, 0, 0, 0.5, 2]]
  const b = encodeMesh({ ...mesh, parts })
  assert.deepEqual(vertex(b, 0), [0, -1, 2])
  assert.deepEqual(vertex(b, 3), [1, 1, 1.5])
})

test('panel emits two separated sides with flipped texture coordinates', () => {
  const b = encodeMesh(mesh)
  assert.equal(b.readUInt32LE(24), 8)
  assert.deepEqual(vertex(b, 0), [2, 0, Math.fround(-0.003)])
  assert.deepEqual(vertex(b, 4), [-2, 0, Math.fround(0.003)])
  assert.deepEqual(vertex(b, 0, 48, 4), [0, 1, 0, 1])
  assert.deepEqual(vertex(b, 2, 48, 4), [1, 0, 1, 0])
})

test('clip is frame-major, preserves signed zeros and repeats keys per track', () => {
  const b = encodeClip(clip)
  assert.equal(b.length, 260)
  assert.equal(b.toString('ascii', 0, 4), 'ANIM')
  assert.deepEqual(Array.from({ length: 7 }, (_, i) => b.readUInt32LE(4 + i * 4)),
    [5, 3, 0x3fa00000, 2, 32, 0, 40])
  assert.equal(b.toString('ascii', 32, 40), 'B\0Arm\0\0\0')
  assert.deepEqual(floats(b, 40, 7), [0, 0, 0, 1, 0, 0, 0])
  for (const [frame, arm] of [last, first, last].entries()) {
    assert.deepEqual(floats(b, 68 + 64 * frame, 16), [0, 0, ...first, ...arm])
  }
})

test('rejects invalid poses, parent order, duplicate or unsafe labels and broken dimensions', () => {
  for (const tracks of [[['B', [null, first, first]]], [['A', [first]]], [['B', [last, [], null]]]]) {
    assert.throws(() => encodeClip({ ...clip, tracks }))
  }
  for (const change of [
    { joints: [root, ['X', 1, ...tip.slice(2)]] }, { joints: [root, ['R', ...tip.slice(1)]] },
    { joints: [['bad label', ...root.slice(1)]] }, { joints: [root], parts: [block] },
    { scale: [0, 1, 1] }, { scale: [1, 1] }, { scale: [1, Infinity, 1] },
    { parts: [] }, { parts: [['panel', origin, 2, [1, 0, 0]]] }, { parts: [['unknown']] },
  ]) assert.throws(() => encodeMesh({ ...mesh, ...change }))
})

const line = value => JSON.stringify(value, (_, v) => Object.is(v, -0) ? JSON.rawJSON('-0') : v) + '\n'

test('TSV is sorted across tables and includes the path, byte count and SHA-256 of every file', () => {
  const result = checksums(line(mesh), line(clip))
  const rows = [[clip.path, encodeClip(clip)], [mesh.path, encodeMesh(mesh)]]
  const expected = rows.map(([path, b]) => [path, b.length, createHash('sha256').update(b).digest('hex')].join('\t'))
  assert.equal(result, ['path\tbytes\tsha256', ...expected, ''].join('\n'))
})

test('rejects path conflicts, traversal, unsafe components and broken record boundaries', () => {
  for (const path of [mesh.path, mesh.path + '/child', '/vehicles', 'local', '//abs', '/../bad', '/a\\b', '/a/./b',
    '/a//b', '/a/aux.scm', '/a/trailing.', '/a/B', '/a\t', '/a\n', '/d:/file']) {
    assert.throws(() => checksums(line(mesh), line({ ...clip, path })))
  }
  assert.throws(() => checksums(line(mesh) + line(mesh), line(clip)))
  assert.throws(() => checksums(line(mesh).trimEnd(), line(clip)))
})
