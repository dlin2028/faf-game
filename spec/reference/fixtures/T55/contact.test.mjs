import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { arms, baseline, paths, rig } from './author.mjs'

const disk = process.argv[2] === '--files'
assert.deepEqual(process.argv.slice(2), disk ? ['--files'] : [])
const bytes = disk ? { A: readFileSync(paths.A), B: readFileSync(paths.B) } : arms
const { bones } = rig
const g3Slots = [1, 4, 13, 3, 12, 16, 2]
const slots = [...g3Slots, 0, 8, 11, 18, 19]
const rest = bones.map(b => [...b.local, ...(b.rotation ?? [1,0,0,0])])
const f = Math.fround
const sha = buffer => createHash('sha256').update(buffer).digest('hex')
const length = q => Math.hypot(...q)
const delta = (a,b) => Math.max(...a.map((v,i) => Math.abs(v - b[i])))
const keyAt = (buffer, i) => Array.from({length: 7}, (_,k) => buffer.readFloatLE(i + 4*k))

function offset(buffer, frame, slot) {
  const width = buffer.readUInt32LE(16)
  return buffer.readUInt32LE(28) + 28 + frame * (8 + width*28) + 8 + 28*slots.indexOf(slot)
}

function decode(buffer, ids = slots) {
  assert.equal(buffer.toString('ascii', 0, 4), 'ANIM')
  assert.equal(buffer.readUInt32LE(4), 5)
  assert.equal(buffer.readUInt32LE(8), 21, 'frame count')
  assert.equal(buffer.readFloatLE(12), 2, 'duration')
  assert.equal(buffer.readUInt32LE(16), ids.length, 'track count')
  assert.equal(buffer.readUInt32LE(20), 32)
  assert.equal(buffer.readUInt32LE(24), 0)
  const names = ids.map(i => bones[i].name)
  assert.equal(new Set(names).size, ids.length)
  const table = Buffer.from(names.join('\0') + '\0', 'ascii')
  const start = buffer.readUInt32LE(28)
  assert.equal(start, 32 + 4*Math.ceil(table.length/4))
  assert.ok(buffer.subarray(32, 32 + table.length).equals(table), 'bindings')
  assert.ok(buffer.subarray(32 + table.length, start).every(x => x === 0))
  assert.deepEqual(keyAt(buffer, start), [0,0,0,1,0,0,0])
  assert.equal(buffer.length, start + 28 + 21*(8 + ids.length*28), 'clip size')
  const frames = []
  for (let n = 0; n <= 20; ++n) {
    const prefix = start + 28 + n*(8 + ids.length*28)
    assert.equal(buffer.readBigUInt64LE(prefix), 0n)
    const frame = rest.slice()
    for (const i of ids) {
      const key = keyAt(buffer, offset(buffer,n,i))
      assert.ok(key.every(Number.isFinite), 'nonfinite sample')
      assert.ok(Math.abs(length(key.slice(3)) - 1) < 1e-6, 'rotation length')
      if (n) {
        const prior = frames[n-1][i]
        assert.ok(key.slice(3).reduce((sum,v,k) => sum + v*prior[3+k], 0) > 0, 'rotation sign')
      }
      if (n === 20) assert.ok(delta(key, frames[0][i]) < 1e-6, 'loop closure')
      frame[i] = key
    }
    frames.push(frame)
  }
  return frames
}

const control = decode(baseline, g3Slots)
const fixed = decode(bytes.A)
const sprung = decode(bytes.B)

function verifyLocal(a,b) {
  const height = rig.dims[1]
  const [w,x] = rest[0].slice(3)
  for (let n = 0; n <= 20; n++) {
    const lift = 2 * .009 * height * Math.sin(Math.PI*n/10)**2
    const d = height * .009 * (1 - .5*Math.cos(Math.PI*n/5))
    for (const i of slots) {
      const original = control[n][i]
      assert.deepEqual(a[n][i], original, 'A differs from G3 or F8 rest')
      assert.deepEqual(b[n][i].slice(3), original.slice(3), 'rotation changed')
      const expected = original.slice(0,3)
      if (i === 0) {
        expected[1] += (1 - 2*x*x) * d
        expected[2] += 2*w*x * d
      } else if (bones[i].parent === 0) {
        expected[1] = rest[i][1] + (i === 2 ? lift : 0) - d
      }
      assert.deepEqual(b[n][i].slice(0,3), expected.map(f),
        i === 0 ? 'base displacement' : 'child compensation')
    }
  }
}

test('the frozen private arms reproduce their identities', () => {
  const pins = readFileSync(new URL('./variants.tsv', import.meta.url), 'utf8').trimEnd().split(/\r?\n/)
  assert.deepEqual(pins, ['arm\tbytes\tsha256', ...['A','B'].map(name =>
    [name,bytes[name].length,sha(bytes[name])].join('\t'))])
  for (const name of ['A','B']) assert.ok(arms[name].equals(bytes[name]))
  assert.equal(sha(baseline), '698964678e88c6564819ade21b0d0da0bf870dcf1c06e21cdb089717ce81a92d')
})

test('the base and all seven children compensate with each authored rotation intact', () => {
  assert.deepEqual(bones.filter(b => b.parent === 0).map(b => b.i), [1,2,3,8,11,18,19])
  for (const chain of [[0,1,4,13,20],[0,3,12,16,23],[0,2,5,7]]) {
    for (let i = 1; i < chain.length; i++) assert.equal(bones[chain[i]].parent, chain[i-1])
  }
  for (const slot of g3Slots) {
    assert.ok(control.some(frame => delta(frame[slot].slice(3),control[0][slot].slice(3)) > .001))
  }
  verifyLocal(fixed, sprung)
})

function sample(frames, step) {
  const n = Math.floor(step/32), t = (step%32)/32
  if (!t) return frames[n]
  return frames[n].map((a,i) => {
    const b = frames[n+1][i]
    const p = a.slice(0,3).map((v,k) => f(v + f(t * f(b[k] - v))))
    const q = a.slice(3)
    if (delta(q,b.slice(3)) <= 1e-6) return p.concat(q)
    const u = q.map((v,k) => f(f(v * (1-t)) + f(t * b[k+3])))
    const squares = u.reduce((s,v) => f(s + f(v*v)), 0)
    const inverse = f(1 / f(Math.sqrt(squares)))
    return p.concat(u.map(v => f(v * inverse)))
  })
}

function cross([x,y,z], [u,v,w]) {
  return [y*w-z*v, z*u-x*w, x*v-y*u]
}

function compose(frame) {
  const world = []
  for (const {i,parent} of bones) {
    const [x,y,z,s,...axis] = frame[i]
    const {p, q:[w,...a]} = world[parent] ?? {p:[0,0,0], q:[1,0,0,0]}
    const v = [x,y,z], u = cross(a,v), uu = cross(a,u)
    const point = v.map((c,k) => f(p[k] + f(c + 2*(w*u[k] + uu[k]))))
    const scalar = f(w*s - a.reduce((sum,c,k) => sum + c*axis[k], 0))
    const vector = cross(a,axis).map((c,k) => f(c + w*axis[k] + s*a[k]))
    world.push({ p: point, q: [scalar, ...vector] })
  }
  return world
}

const neutral = compose(rest)
const footprints = [[1,20], [3,23]]
const heights = pose => footprints.map(([hip,foot]) => pose[foot].p[1] / neutral[hip].p[1])
const soleTilt = pose => Math.max(...footprints.map(([,foot]) => {
  const [w,...xyz] = pose[foot].q
  return 2 * Math.atan2(length(xyz), Math.abs(w))
}))

function contact(frames) {
  const poses = frames.map(compose)
  const pairs = poses.map(heights)
  assert.ok(pairs.every(pair => Math.min(...pair) <= 0), 'missing support')
  assert.ok(poses.every(pose => soleTilt(pose) < .00002), 'sole tilt')
  for (const side of [0,1]) {
    const y = pairs.map(pair => pair[side])
    assert.ok(Math.min(...y) > -.003 && Math.min(...y) < 0, 'stance depth')
    assert.ok(Math.max(...y) > .12, 'swing height')
    assert.ok(Math.abs(y[0] - y.at(-1)) < .00002, 'foot loop')
  }
  return { low: Math.min(...pairs.flat()), high: Math.max(...pairs.flat()) }
}

test('both soles contact the ground on alternating steps with a moving base', t => {
  contact(control)
  for (const [name,frames] of [['A',fixed],['B',sprung]]) {
    const {low,high} = contact(frames)
    t.diagnostic(name + ' normalized height range ' + low + ' to ' + high)
  }
})

// On an interval of length h a curve differs from its secant by at most
// max |y''| h²/8. Bound each link's acceleration before summing its height.
function soleCurve(a, b, chain) {
  let rate = 0, acceleration = 0, bound = 0
  for (const i of chain) {
    const l = a[i], r = b[i]
    assert.ok([l[5],l[6],r[5],r[6]].every(x => x === 0), 'non-pitch link')
    const span = Math.max(length(l.slice(1,3)), length(r.slice(1,3)))
    const travel = length([l[1]-r[1],l[2]-r[2]])
    bound += span * (rate*rate + acceleration) + 2*travel*rate
    const q = l.slice(3), next = r.slice(3)
    const d = length(q.map((v,k) => v-next[k]))
    if (delta(q,next) <= 1e-6) assert.equal(d, 0, 'near-equal branch must be constant')
    const minNorm = length(q) - d
    assert.ok(minNorm > 0)
    const speed = 2*d/minNorm
    rate += speed
    acceleration += speed*speed
  }
  function y(t) {
    let height = 0, pitch = 0
    for (const i of chain) {
      const mix = k => a[i][k] + t*(b[i][k]-a[i][k])
      height += mix(1)*Math.cos(pitch) - mix(2)*Math.sin(pitch)
      pitch += 2*Math.atan2(mix(4),mix(3))
    }
    return height
  }
  return { y, margin: bound / (8*32*32) + 1e-8 }
}

function continuousSupport(frames) {
  let worst = -Infinity
  for (let n = 0; n < 20; ++n) {
    const curves = [[0,1,4,13,20], [0,3,12,16,23]].map(chain =>
      soleCurve(frames[n], frames[n+1], chain))
    for (let step = 0; step < 32; ++step) {
      const upper = curves.map(({y,margin}, side) => {
        const a = y(step/32), b = y((step+1)/32)
        const hip = neutral[footprints[side][0]].p[1]
        assert.ok(Math.min(a,b) - margin > -.003 * hip, 'continuous stance depth')
        return Math.max(a,b) + margin
      })
      worst = Math.max(worst, Math.min(...upper))
    }
  }
  assert.ok(worst < 0, 'unsupported interval bound ' + worst)
  return worst
}

test('ideal interpolated motion keeps support throughout every interval', t => {
  for (const [name,frames] of [['A',fixed],['B',sprung]]) {
    t.diagnostic(name + ' largest support upper bound ' + continuousSupport(frames))
  }
})

function envelope(frames) {
  let drift = 0, tilt = 0, unsupported = 0, lost = 0
  for (let step = 0; step <= 640; step++) {
    const src = compose(sample(control, step))
    const dst = compose(sample(frames, step))
    for (let i = 0; i < bones.length; i++) {
      assert.deepEqual(dst[i].q, src[i].q, 'orientation at ' + step + ', slot ' + i)
      if (i !== 0) drift = Math.max(drift, delta(dst[i].p, src[i].p))
    }
    if (step % 32) {
      tilt = Math.max(tilt, soleTilt(dst))
      if (Math.min(...heights(dst)) > 0) {
        unsupported++
        if (Math.min(...heights(src)) <= 0) lost++
      }
    }
  }
  assert.ok(drift <= .00002, 'position drift ' + drift)
  assert.equal(lost, 0, 'support lost against G3')
  return {drift,tilt,unsupported,lost}
}

test('the complete hierarchy preserves orientation and child positions throughout the sampled cycle', t => {
  for (const [name,frames] of [['A',fixed],['B',sprung]]) {
    t.diagnostic(name + ' ' + JSON.stringify(envelope(frames)))
  }
})

function damaged(edit) {
  const copy = Buffer.from(bytes.B)
  edit(copy)
  return decode(copy)
}

function changed(slot,component,value) {
  return damaged(buf => buf.writeFloatLE(value, offset(buf,5,slot) + component*4))
}

test('the reader rejects truncation, timing, binding, and rotation defects', () => {
  assert.throws(() => decode(bytes.B.subarray(0,-1)), /clip size/)
  assert.throws(() => damaged(buf => buf.writeFloatLE(2.5,12)), /duration/)
  assert.throws(() => damaged(buf => buf.writeUInt32LE(20,8)), /frame count/)
  assert.throws(() => damaged(buf => buf.writeUInt32LE(11,16)), /track count/)
  assert.throws(() => damaged(buf => { buf[32] ^= 1 }), /bindings/)
  assert.throws(() => changed(0,1,NaN), /nonfinite sample/)
  assert.throws(() => changed(0,3,0), /rotation length/)
  assert.throws(() => changed(0,3,-1), /rotation sign/)
  assert.throws(() => damaged(buf => buf.writeFloatLE(0,offset(buf,20,0)+4)), /loop closure/)
})

test('the checks detect missing tilt, base lift, projected displacement, and child compensation', () => {
  const level = changed(0,4,0)
  assert.throws(() => verifyLocal(fixed,level), /rotation changed/)
  assert.throws(() => envelope(level), /orientation at/)
  assert.throws(() => verifyLocal(fixed,changed(0,2,0)), /base displacement/)
  const stationary = changed(0,1,rest[0][1])
  assert.throws(() => verifyLocal(fixed,stationary), /base displacement/)
  assert.throws(() => contact(stationary), /stance depth/)
  const decoration = changed(18,1,rest[18][1])
  assert.throws(() => verifyLocal(fixed,decoration), /child compensation/)
  assert.throws(() => envelope(decoration), /position drift/)
})

test('contact fails if the base moves without the hips or a sole rolls', () => {
  const floating = damaged(buf => {
    for (const hip of [1,3]) buf.writeFloatLE(rest[hip][1],offset(buf,5,hip)+4)
  })
  assert.throws(() => contact(floating), /missing support/)
  assert.throws(() => continuousSupport(floating), /unsupported interval/)
  const tilted = damaged(buf => {
    const at = offset(buf,5,13)+12
    buf.writeFloatLE(Math.cos(.01),at)
    buf.writeFloatLE(Math.sin(.01),at+4)
  })
  assert.throws(() => contact(tilted), /sole tilt/)
})
