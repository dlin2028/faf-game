import { createHash } from 'node:crypto'
import { hasBoardingActions, hasContactActions } from './edition.mjs'
import { requireFact as check } from './tables.mjs'
import { modelMarkers } from './creation.mjs'

function readNames(b, start, end, count) {
  const data = b.subarray(start, end)
  const names = []
  const offsets = []
  const used = new Set()
  let pos = 0
  for (let i = 0; i < count; i++) {
    const stop = data.indexOf(0, pos)
    check(stop >= 0, `missing name terminator at slot ${i}`)
    check(stop > pos, `empty name at slot ${i}`)
    const name = data.toString('latin1', pos, stop)
    check(!/[^\x01-\x7f]/.test(name), `non-ASCII name at slot ${i}`)
    check(!used.has(name), `duplicate name at slot ${i}`)
    names.push(name)
    offsets.push(start + pos)
    used.add(name)
    pos = stop + 1
  }
  return { names, offsets, used }
}

function finite(b, p, count) {
  for (let i = p; i < p + 4 * count; i += 4) {
    if (!Number.isFinite(b.readFloatLE(i))) throw new Error(`nonfinite value at byte ${i}`)
  }
}

function near(a, b, scale = 1) {
  return Math.abs(a - b) <= 1e-4 * scale
}

function dot(a, b) {
  let value = 0
  for (let i = 0; i < a.length; i++) value += a[i] * b[i]
  return value
}

function rotation(b, p) {
  const q = [0, 4, 8, 12].map(d => b.readFloatLE(p + d))
  check(near(dot(q, q), 1), `unnormalized rotation at byte ${p}`)
  return q
}

function matrix([w, x, y, z]) {
  return [
    [1 - 2 * (y*y + z*z), 2 * (x*y - z*w), 2 * (x*z + y*w)],
    [2 * (x*y + z*w), 1 - 2 * (x*x + z*z), 2 * (y*z - x*w)],
    [2 * (x*z - y*w), 2 * (y*z + x*w), 1 - 2 * (x*x + y*y)],
  ]
}

function bone(b, p, i, nameOffset, poses) {
  finite(b, p, 23)
  check(b.readUInt32LE(p + 92) === nameOffset, `name offset at slot ${i}`)
  const parent = b.readInt32LE(p + 96)
  check(parent >= -1 && parent < i, `parent at slot ${i}`)
  check(b.readBigUInt64LE(p + 100) === 0n, `reserved bone fields at slot ${i}`)
  const f = d => b.readFloatLE(p + d)
  const local = matrix(rotation(b, p + 76))
  const shift = [f(64), f(68), f(72)]
  const base = poses[parent]
  const axes = base ? base.axes.map(row => [0, 1, 2].map(j => dot(row, local.map(r => r[j])))) : local
  const pos = base ? base.axes.map((row, j) => base.pos[j] + dot(row, shift)) : shift

  const scale = Math.max(1, Math.hypot(...pos))
  for (let j = 0; j < 3; j++) {
    const column = 16 * j
    check(axes[j].every((x, k) => near(x, f(column + 4 * k))) && f(column + 12) === 0,
      `inverse basis at slot ${i}`)
    const inverse = -dot(axes.map(row => row[j]), pos)
    check(near(inverse, f(48 + 4 * j), scale), `inverse rest position at slot ${i}`)
  }
  check(f(60) === 1, `rest position padding at slot ${i}`)
  return { axes, pos }
}

export function checkScm(entry, b, edition) {
  check(b.length >= 64 && b.toString('latin1', 0, 4) === 'MODL', 'SCM signature or short header')
  const u = p => b.readUInt32LE(p)
  check(u(4) === entry.version, 'SCM version')
  const B = u(8), K = u(12), V = u(16), N = u(24), I = u(28), M = u(32), T = u(44)
  check(T === entry.bone_count, `bone count ${T}, expected ${entry.bone_count}`)
  check(K >= 1 && K <= T && K <= 256, 'skin count')
  check(N >= 3 && N <= 65536, 'vertex count')
  check(M > 0 && M % 3 === 0, 'triangle index count')
  check(!u(20) && !u(36) && !u(40), 'unsupported optional SCM sections')
  check(!u(48) && !u(52) && !u(56) && !u(60), 'reserved SCM header')
  check(B >= 64 && B % 4 === 0 && V % 4 === 0 && I % 2 === 0, 'SCM section offsets')
  check(B + 108*T <= V && V + 68*N <= I && I + 2*M <= b.length, 'overlapping or short SCM sections')
  const { names, offsets, used } = readNames(b, 64, B, T)
  for (const { index, name } of entry.names) check(names[index] === name, `expected ${name} at slot ${index}`)
  for (const name of entry.misses) check(!used.has(name), `${name} must be absent`)
  for (const i of entry.numeric) check(Number.isInteger(i) && i >= 0 && i < T, `numeric slot ${i}`)
  for (const { index, label } of entry.children) {
    check(names[index] === label, `expected split label ${label} at slot ${index}`)
  }
  const markers = modelMarkers(entry, edition)
  const parentOf = i => b.readInt32LE(B + 108*i + 96)
  for (const { index, parent, ancestor } of markers) {
    check(parentOf(index) === parent && parentOf(parent) === ancestor, `creation parent at slot ${index}`)
  }
  const poses = []
  for (let i = 0; i < T; i++) {
    if (markers.length) check(!markers.some(m => m.index === parentOf(i)), `creation marker has child ${i}`)
    poses.push(bone(b, B + 108*i, i, offsets[i], poses))
  }
  for (let p = V; p < V + 68*N; p += 68) {
    finite(b, p, 16)
    if (b[p + 64] >= K) throw new Error(`skin index at byte ${p + 64}`)
    if (markers.length) check(!markers.some(m => m.index === b[p + 64]), 'weighted creation marker')
    if (b.readUIntLE(p + 65, 3) !== 0) throw new Error('unsupported multiple skin bindings')
  }
  for (let p = I; p < I + 2*M; p += 2) {
    if (b.readUInt16LE(p) >= N) throw new Error(`triangle index at byte ${p}`)
  }
}

// T254 and T261 include signed rotations on both sides of a hemisphere.
// Verify the entire measured channel, including every transition and held key.
const signedChannels = new Map([
  ['/units/ual0105/ual0105_aopen01.sca', ['Lug3','a7378746cfa5c503525f74d5ea30dee82a57690d430178922f9af3b6860cbfba']],
  ['/units/urs0103/urs0103_asink.sca', ['URS0103','cfe5223192619027f63c16f9722d11a8d964059c48eff978b67b62e3d1e027c1']],
  ['/units/url0309/url0309_awheels.sca', ['Lug2','252ef2a97d605b25d02922b2fad1c11cad336bf02f4f7c8647be29025e5b7b0a']],
])

// T272 records four root crossings on two sinking actions. Earlier
// editions have their own positive-dot controls at these same paths.
const sinkingRoots = new Map([
  ['/units/xss0103/xss0103_adeath01.sca', ['XSS0103','63c00d1fbb477acddd86566cc0fb57d33f2e014a9b5395ec3dd1a753b16a0f92']],
  ['/units/xss0103/xss0103_adeath02.sca', ['XSS0103','6b529bafd77e46eb3a47c156da957cf6d7f1981151d82751b7203b1c11cde0c6']],
])

export function checkSca(entry, b, edition) {
  check(b.length >= 32 && b.toString('latin1', 0, 4) === 'ANIM', 'SCA signature or short header')
  const u = p => b.readUInt32LE(p)
  check(u(4) === entry.version, 'SCA version')
  const F = u(8), D = b.readFloatLE(12), T = u(16), start = u(20), A = u(28)
  check(F === entry.frame_count && F >= 2, 'frame count')
  check(D > 0 && Number.isFinite(D) && D === Number(entry.duration_seconds), 'exact duration')
  check(T > 0, 'track count')
  check(!u(24), 'reserved SCA field')
  check(start >= 32 && start < A && A % 4 === 0, 'SCA section offsets')
  const stride = 8 + 28*T
  const end = A + 28 + F*stride
  check(Number.isSafeInteger(end) && end <= b.length, 'short SCA sections')
  const { names } = readNames(b, start, A, T)
  const signed = (hasBoardingActions(edition) && sinkingRoots.get(entry.vpath)) ||
    (hasContactActions(edition) && signedChannels.get(entry.vpath))
  const track = signed ? names.indexOf(signed[0]) : -1
  if (signed) {
    check(track >= 0, 'missing signed rotation track')
    const digest = createHash('sha256')
    for (let p = A + 36 + track*28; p < end; p += stride)
      digest.update(b.subarray(p,p+28))
    check(digest.digest('hex') === signed[1], 'signed rotation channel mismatch')
  }
  const identity = [0, 0, 0, 1, 0, 0, 0]
  check(identity.every((v, i) => b.readFloatLE(A + 4*i) === v), 'initial transform')
  const previous = []
  for (let p = A + 28; p < end; p += stride) {
    check(b.readBigUInt64LE(p) === 0n, `frame prefix at byte ${p}`)
    for (let t = 0; t < T; t++) {
      const key = p + 8 + 28*t
      finite(b, key, 7)
      const q = rotation(b, key + 12)
      if (t !== track && previous[t] && dot(previous[t], q) < -1e-6) throw new Error(`rotation sign at byte ${key + 12}`)
      previous[t] = q
    }
  }
}
