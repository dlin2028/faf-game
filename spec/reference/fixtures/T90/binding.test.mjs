import assert from 'node:assert/strict'
import test from 'node:test'
import {encodeClip} from '../../../forms/reproduction/reproduce.mjs'

const key = x => [x, 0, 0, 1, 0, 0, 0]
const clip = (name, end) => encodeClip({
  frames: 2, duration: 1,
  tracks: [[name, [key(0), key(end)]], ['cue', [key(0), key(8)]]]
})
const U = clip('aux', 0), H = clip('tap', 0), A = clip('tap', 2)

// The fixed layout below is specific to the two three-letter tracks in T90.
function decode(bytes) {
  assert.equal(bytes.length, 196)
  assert.equal(bytes.toString('latin1', 0, 4), 'ANIM')
  assert.deepEqual([4, 8, 16, 20, 24, 28].map(i => bytes.readUInt32LE(i)), [5, 2, 2, 32, 0, 40])
  assert.equal(bytes.readFloatLE(12), 1)
  const label = bytes.toString('latin1', 32, 35)
  assert.ok(label === 'tap' || label === 'aux')
  assert.equal(bytes.toString('latin1', 35, 40), '\0cue\0')
  const vector = at => Array.from({length: 7}, (_, i) => bytes.readFloatLE(at + 4 * i))
  assert.deepEqual(vector(40), key(0))
  for (const start of [68, 132]) assert.equal(bytes.readBigUInt64LE(start), 0n)
  const tracks = new Map()
  for (const [name, start] of [[label, 76], ['cue', 104]]) {
    const first = vector(start), last = vector(start + 64)
    assert.deepEqual(first, key(0))
    assert.ok(Number.isFinite(last[0]))
    assert.deepEqual(last, key(last[0]))
    tracks.set(name, last[0])
  }
  return tracks
}

test('U to H changes only the binding, H to A changes only the final X', () => {
  const differences = (a, b) => [...a.keys()].filter(i => a[i] !== b[i])
  assert.deepEqual(differences(U, H), [32, 33, 34])
  assert.deepEqual(differences(H, A), [143])
  for (const [bytes, name, end] of [[U, 'aux', 0], [H, 'tap', 0], [A, 'tap', 2]]) {
    assert.deepEqual([...decode(bytes)], [[name, end], ['cue', 8]])
  }
  assert.throws(() => decode(clip('Tap', 0)), assert.AssertionError)
  assert.throws(() => decode(A.subarray(0, -1)), assert.AssertionError)
  assert.throws(() => clip('cue', 0), /Duplicate label/)
  assert.throws(() => encodeClip({frames: 2, duration: 1, tracks: []}), /Missing labels/)
  assert.throws(() => encodeClip({frames: 2, duration: 1, tracks: [['tap', [null, key(2)]]]}), /Missing clip key/)
})

// Predict only the scalar offsets of this example. No engine or pose sampling.
function predict(rest, slide, {overwrite = false, late = false, release = false} = {}) {
  return [[U], [H], [A], [A, true]].map(([bytes, masked]) => {
    const tracks = decode(bytes)
    const end = tracks.get('tap')
    const step = Math.fround(5 * Math.fround(0.1))
    return [1, 2].map(update => {
      const time = step * update
      const skip = release && time === 1
      assert.equal(skip ? 0 : tracks.get('cue') * time, update === 1 ? 4 : release ? 0 : 8)
      if (masked || end === undefined || skip) return rest + slide
      const x = end * time
      return overwrite ? x + (late ? slide : 0) : rest + slide + (x - rest)
    })
  })
}

test('the neutral, slider-only and rest-only cases isolate the cause of a difference', () => {
  assert.deepEqual(predict(0, 0), [[0,0], [0,0], [1,2], [0,0]])
  assert.deepEqual(predict(0, 4), [[4,4], [4,4], [5,6], [4,4]])
  assert.deepEqual(predict(2, 0), [[2,2], [0,0], [1,2], [2,2]])
})

test('the first sample separates A from U and the order reversal restores the slider', () => {
  const relative = [[6,6], [4,4], [5,6], [6,6]]
  assert.deepEqual(predict(2, 4), relative)
  assert.deepEqual(predict(2, 4, {overwrite: true}), [[6,6], [0,0], [1,2], [6,6]])
  assert.deepEqual(predict(2, 4, {overwrite: true, late: true}), relative)
  assert.deepEqual(predict(2, 4, {overwrite: true, release: true}), [[6,6], [0,6], [1,6], [6,6]])
})
