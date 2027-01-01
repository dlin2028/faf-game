import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function vector(v, length = 3) {
  check(Array.isArray(v) && v.length === length && v.every(Number.isFinite), 'Invalid ' + length + '-vector')
  return v
}

function writeFloats(buffer, at, values) {
  for (const value of values) {
    check(Number.isFinite(Math.fround(value)), 'Invalid binary32 value')
    at = buffer.writeFloatLE(value, at)
  }
}

function labelTable(items, offset, fields) {
  check(Array.isArray(items) && items.length, 'Missing labels')
  const offsets = new Map()
  for (const item of items) {
    check(Array.isArray(item) && item.length === fields, 'Malformed labeled record')
    const label = item[0]
    check(typeof label === 'string' && label.length && !/[^!-~]/.test(label), 'Invalid label')
    check(!offsets.has(label), 'Duplicate label ' + label)
    offsets.set(label, offset)
    offset += label.length + 1
  }
  return { offsets, end: 4 * Math.ceil(offset / 4) }
}

function header(size, magic, words, offsets) {
  const buffer = Buffer.alloc(size)
  buffer.write(magic, 'ascii')
  words.forEach((word, i) => buffer.writeUInt32LE(word, 4 + i * 4))
  for (const [label, at] of offsets) buffer.write(label, at, 'ascii')
  return buffer
}

export function encodeClip({ duration, frames, tracks }) {
  check(Number.isInteger(frames) && frames >= 2, 'Invalid frame count')
  check(Number.isFinite(duration) && duration >= 0, 'Invalid duration')
  const { offsets, end } = labelTable(tracks, 32, 2)
  for (const [, keys] of tracks) {
    check(Array.isArray(keys) && keys.length === frames && keys[0] !== null, 'Missing clip key')
  }
  const stride = 8 + 28 * tracks.length
  const b = header(end + 28 + frames * stride, 'ANIM', [5, frames, 0, tracks.length, 32, 0, end], offsets)
  writeFloats(b, 12, [duration])
  b.writeFloatLE(1, end + 12)
  for (const [i, [, keys]] of tracks.entries()) {
    let previous
    let at = end + 28 + 8 + i * 28
    for (const key of keys) {
      if (key !== null) previous = vector(key, 7)
      writeFloats(b, at, previous)
      at += stride
    }
  }
  return b
}

const right = [1, 0, 0]
const up = [0, 1, 0]
const back = [0, 0, -1]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const multiply = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]

function normalize(v) {
  const length = Math.hypot(...v)
  check(Number.isFinite(length) && length > 0, 'Degenerate direction or face')
  return multiply(v, 1 / length)
}

const materials = [
  [0.25, 0.25, 0.42, 0.42],
  [0.75, 0.25, 0.42, 0.42],
  [0.25, 0.75, 0.42, 0.42],
  [0.75, 0.75, 0.16, 0.16],
  [0.16, 0.5, 0.08, 0.08],
  [0.035, 0.5, 0.04, 0.04],
  [0.5, 0.5, 1, -1],
]

function tessellate({ joints, scale, detail, parts }) {
  check(vector(scale).every(v => v > 0), 'Invalid mesh dimensions')
  check(Number.isInteger(detail) && detail >= 0, 'Invalid detail')
  check(Array.isArray(parts) && parts.length, 'Missing parts')
  const vertices = []
  const indices = []
  let palette = 0
  const world = ([x, y, z]) => [x * scale[0], y * scale[1], z * scale[2]]

  function face(points, material, joint) {
    check(Number.isInteger(material) && materials[material], 'Invalid material')
    check(Number.isInteger(joint) && joint >= 0 && joint < Math.min(80, joints.length), 'Invalid skin joint')
    palette = Math.max(palette, joint + 1)
    const base = vertices.length
    check(base + points.length <= 65535, 'Too many vertices')
    const edge = subtract(points[1], points[0])
    const n = normalize(cross(edge, subtract(points.at(-1), points[0])))
    const u = normalize(edge)
    const v = cross(n, u)
    const us = points.map(p => dot(p, u))
    const vs = points.map(p => dot(p, v))
    const u0 = Math.min(...us), du = Math.max(...us) - u0
    const v0 = Math.min(...vs), dv = Math.max(...vs) - v0
    check(du > 0 && dv > 0, 'Degenerate texture coordinates')
    const [cx, cy, width, height] = materials[material]
    points.forEach((p, i) => {
      const s = cx + width * ((us[i] - u0) / du - 0.5)
      const t = cy + height * ((vs[i] - v0) / dv - 0.5)
      vertices.push({ values: [...p, ...n, ...u, ...v, s, t, s, t], joint })
      if (i >= 2) indices.push(base, base + i, base + i - 1)
    })
  }

  function extrude(a, b, profile, side, joint, taper, cap, fixed, ends = 'both') {
    vector(a)
    vector(b)
    check(Number.isFinite(taper), 'Invalid taper')
    let u = right, v = back
    if (!fixed) {
      const d = normalize(subtract(b, a))
      u = normalize(cross(Math.abs(d[1]) > 0.95 ? back : up, d))
      v = cross(d, u)
    }
    const low = [], high = []
    for (const [x, y] of profile) {
      const offset = add(multiply(u, x), multiply(v, y))
      low.push(world(add(a, offset)))
      high.push(world(add(b, multiply(offset, taper))))
    }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length
      face([low[i], low[j], high[j], high[i]], side, joint)
    }
    if (ends === 'both' || ends === 'start') face(low.reverse(), side, joint)
    if (ends === 'both' || ends === 'end') face(high, cap, joint)
  }

  function rectangle(w, h, cut) {
    check(Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0 && Number.isFinite(cut), 'Invalid rectangle')
    const a = w * 0.5, b = h * 0.5, c = Math.min(w, h) * cut
    if (cut <= 0 || detail >= 2) return [[-a, -b], [a, -b], [a, b], [-a, b]]
    return [
      [-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c],
      [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c],
    ]
  }

  for (const row of parts) {
    check(Array.isArray(row), 'Invalid part')
    switch (row[0]) {
      case 'block': {
        check(row.length === 9, 'Invalid block')
        const [, center, dimensions, side, joint, taper, cut, shift, cap] = row
        const [x, y, z] = vector(center)
        const [w, h, d] = vector(dimensions)
        const [s, t] = vector(shift, 2)
        check(h > 0, 'Invalid block height')
        extrude([x, y - h / 2, z], [x + s, y + h / 2, z + t], rectangle(w, d, cut),
          side, joint, taper, cap, true)
        break
      }
      case 'beam': {
        check(row.length === 10, 'Invalid beam')
        const [, a, b, w, h, side, joint, taper, cut, cap] = row
        extrude(a, b, rectangle(w, h, cut), side, joint, taper, cap, false)
        break
      }
      case 'round': {
        check(row.length === 10, 'Invalid round')
        const [, a, b, r, side, joint, taper, cap, segments, ends] = row
        check(['both', 'start', 'end', 'none'].includes(ends), 'Invalid cap selection')
        check(Number.isFinite(r) && r > 0 && Number.isFinite(segments) && segments > 0, 'Invalid round dimensions')
        const count = Math.max(4, Math.ceil(segments / (1 + detail * 0.57)))
        check(count * 4 <= 65535, 'Too many segments')
        const profile = Array.from({ length: count }, (_, i) => {
          const angle = i * (2 * Math.PI) / count
          return [r * Math.cos(angle), r * Math.sin(angle)]
        })
        extrude(a, b, profile, side, joint, taper, cap, false, ends)
        break
      }
      case 'plate': {
        check(row.length === 8, 'Invalid plate')
        const [, points, y, h, side, joint, taper, cap] = row
        check(Array.isArray(points) && points.length >= 3, 'Invalid plate profile')
        check(Number.isFinite(y) && Number.isFinite(h) && h > 0, 'Invalid plate height')
        let cx = 0, cz = 0
        for (const point of points) {
          const [x, z] = vector(point, 2)
          cx += x / points.length
          cz += z / points.length
        }
        const profile = points.map(([x, z]) => [x - cx, cz - z])
        const [[ax, ay], [bx, by], [dx, dy]] = profile
        if ((bx - ax) * (dy - ay) < (by - ay) * (dx - ax)) profile.reverse()
        const a = [cx, y - h / 2, cz]
        extrude(a, add(a, [0, h, 0]), profile, side, joint, taper, cap, true)
        break
      }
      case 'panel': {
        check(row.length === 4, 'Invalid panel')
        const [, p, w, r] = row
        check(Number.isFinite(w) && w > 0, 'Invalid panel width')
        const normal = normalize(cross(right, vector(r)))
        const center = subtract(vector(p), multiply(r, 0.5))
        for (const s of [-1, 1]) {
          const bottom = add(center, multiply(normal, s * 0.003))
          const offset = multiply(right, s * w * 0.5)
          const a = subtract(bottom, offset), b = add(bottom, offset)
          face([a, b, add(b, r), add(a, r)].map(world), 6, 0)
        }
        break
      }
      default: throw new Error('Unknown part ' + row[0])
    }
  }
  check(vertices.length >= 3 && indices.length >= 3, 'Empty mesh')
  return { vertices, indices, palette }
}

function inverseBindFrame(position, orientation) {
  if (Array.isArray(orientation)) {
    const q = vector(orientation, 4)
    const norm = Math.hypot(...q)
    check(norm > 0 && Number.isFinite(norm), 'Invalid rest orientation length')
    const [w,x,y,z] = q.map(component => component / norm)
    const matrix = [
      1-2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y), 0,
      2*(x*y+w*z), 1-2*(x*x+z*z), 2*(y*z-w*x), 0,
      2*(x*z-w*y), 2*(y*z+w*x), 1-2*(x*x+y*y), 0
    ]
    for (let axis = 0; axis < 3; axis++) {
      matrix.push(-position.reduce((sum,n,i) => sum + n*matrix[4*i+axis], 0))
    }
    return [...matrix, 1]
  }
  check(Number.isFinite(orientation), 'Invalid pitch')
  const [x,y,z] = position
  const c = Math.cos(orientation), s = Math.sin(orientation)
  return orientation === 0
    ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]
    : [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, -x, -c * y - s * z, s * y - c * z, 1]
}

const shieldIds = ['urb4202','urb4204','urb4205','urb4206','urb4207']
const linkedParents = new Map([
  ['opc2002',[-1,0,0,0,0]],
  ['uab5202',[-1,...Array(11).fill(0)]],
  ['ual0208',[-1,...Array(8).fill(0)]],
  ['ual0307',[-1,...Array(7).fill(0)]],
  ['ual0309',[-1,...Array(9).fill(0)]],
  ['ueb5202',[-1,...Array(7).fill(0)]],
  ['uel0307',[-1,...Array(9).fill(0)]],
  ['uel0309',[-1,0,0,0,0,3,0,0,0,0,0,0,0,5,5,5]],
  ['urb5202',[-1,...Array(7).fill(0)]],
  ['url0306',[-1,...Array(11).fill(0)]],
  ['xsb5202',[-1,0,0,0,0,0,0,1,1,1,2,2,2,3,3,4,5,5,6]],
  ['xsl0307',[-1,0]],
  ['xsl0309',[-1,0,0,2,2,0,4,4,4]],
  ['uab1202', [-1,0,0,0,0,0,0,1,1,1,1]],
  ['uab3201', [-1,0,0,0,0,0,3]],
  ['urb3101', [-1,0,0,1,1,1,1,1,3,4,5,1]],
  ['url0208', [-1,0,0,0,0,0,0,0,0,1,2]],
  ['url0309', [-1,0,0,0,0,0,0,0,0,0,1,2]],
  ['uaa0101', [-1,0,0]],
  ['uea0101', [-1,0,0,0]],
  ['ura0101', [-1,0,0,0]],
  ['xsa0101', [-1]],
  ['xsa0103', [-1,0,0,0]],
  ['ual0105', [-1,0,0,0,0,0,0,0,0,0,0]],
  ['url0105', [-1,0,0,0,0,0,0,0,0,0]],
  ['xsl0105', [-1,0,1,0,2]],
  ['uaa0204', [-1,0,0,0,0,0]],
  ['uab2104', [-1,0,0,1,3]],
  ['uab2204', [-1,0,0,0,0,0,0,1,0,0,7,10,0,0,11,14,14,14,15]],
  ['uab2302', [-1,0,1,2,3]],
  ['ual0104', [-1,0,1,0,0,0,2]],
  ['ual0205', [-1,0,0,0,0,1,0,0,2,5,8,0,0,9,10,0,10]],
  ['uas0305', [-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['uea0204', [-1,0,0,0,0,0]],
  ['uel0205', [-1,0,1,2,2,0,0,0,3,4]],
  ['urb2101', [-1,0,1,2]],
  ['url0104', [-1,0,0,1,0,0,0,3]],
  ['url0401', [-1,0,0,0,2,2,5,5,5,5,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0]],
  ['xab2307', [-1,0,1,2]],
  ['xel0209', [-1,0,0,0,0,0,0,2,0,0,0,0,0,7,0]],
  ['xsb2101', [-1,0,0,1,3,3]],
  ['xsb2104', [-1,0,0,1,3,3,3]],
  ['xsb2302', [-1,0,1,0,0,0,0,0,0,2]],
  ['xsb2303', [-1,0,1,0,0,0,2]],
  ['xsb2401', [-1,0,0,0,0,0]],
  ['xsl0205', [-1,0,1,0,2]],
  ['xsl0305', [-1,0,0,1]],
  ['daa0206', [-1,0,0,0]],
  ['dra0202', [-1,0,0,0,0,0,0,0,0]],
  ['uaa0203', [-1,0,0,0,3,0,0,4,4,4,4]],
  ['uaa0303', [-1,0,0,0,0,0]],
  ['uaa0304', [-1,0,0,0,0]],
  ['ual0111', [-1,0,0,0,0,0,0,0,7,0]],
  ['ual0304', [-1,0,1,0,0,0,2]],
  ['uea0203', [-1,0,0,0,0,0,0,0,0]],
  ['uea0304', [-1,0,0,0,0,0,0,0,0,0,4,5,0,0,0,0]],
  ['uel0111', [-1,0,0,0,0,0,0,1]],
  ['uel0304', [-1,0,0,0,0,0,3,0,0,0,6]],
  ['ura0203', [-1,0,0,0,0,0]],
  ['ura0304', [-1,0,0,0,0,0,0,0,0,2,2,3,3]],
  ['url0111', [-1,0,1,0,0,0,0]],
  ['xaa0202', [-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['xaa0305', [-1,0,0,0,1,2,3,0,0,4,4,5,6]],
  ['xra0305', [-1,0,0,0,1,2,3,0,0,4,4,5,6]],
  ['xsa0202', [-1,0,0,0,0,0]],
  ['xsa0203', [-1,0,0,0,0,3,4,5,5,6,6]],
  ['xsa0303', [-1,0,0,0,0,0,0]],
  ['xsa0304', [-1,0,0,0,0,0]],
  ['xsl0111', [-1,0,1,0]],
  ['dal0310', [-1,0,1,0,2]],
  ['uab4201', [-1,0,0,0,1,0,0]],
  ['ual0202', [-1,0,0,0,0,0,0,0,0,0,0,7,0]],
  ['ueb4201', [-1,0,0,1,3,4]],
  ['ura0401', [-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,7,8,9,10,11,12,0,0,0,0,0,0,0,0,19,20,20,21,22,23,24,24]],
  ['urb4201', [-1,0,0,1]],
  ['url0202', [-1,0,1,0,0,0,2,2]],
  ['xsa0402', [-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['xsb2301', [-1,0,0,1,3]],
  ['xsb4201', [-1,0,1,0,2]],
  ['xsl0203', [-1,0,1,0,0,0,2]],
  ['xss0202', [-1,0,0,0,1,2,3,0,0,0,4,4,5,5,6]],
  ['uaa0102', [-1,0,0,0,0]],
  ['uaa0103', [-1,0,0,0,0,0]],
  ['uas0102', [-1,0,1,0,0,2]],
  ['uea0103', [-1,0,0,0]],
  ['ueb2204', [-1,0,0,1,3,3,4,5]],
  ['ura0102', [-1,0,0,0]],
  ['ura0103', [-1,0,0,0,0,0,0,0,0,0,0]],
  ['urs0103', [-1,0,0,0,0,0,1,2,6,0,0,0,7,7,7,7]],
  ['urs0203', [-1,0,1,0,0,0,2]],
  ['xra0105', [-1,0]],
  ['xsa0102', [-1,0,0,0]],
  ['xsa0103', [-1,0,0,0]],
  ['xsl0103', [-1,0,1,0,2]],
  ['xsl0201', [-1,0,1,0,0,0,0,2]],
  ['xss0103', [-1,0,0,1,2,0,0,0,3,3,3,4,4]],
  ['uab2108', [-1,0,0,0,0,0,1,0,0]], ['ueb2108', [-1,...Array(7).fill(0)]],
  ['urb2108', [-1,...Array(14).fill(0)]], ['xsb2108', [-1,...Array(8).fill(0)]],
  ['ueb2301', [-1,0,1,2,3,3,3]], ['ueb2304', [-1,0,0,1,3,3,3,3,3,3]],
  ['ual0101', [-1,0,1,0,2]], ['ual0103', [-1,0,1,0,2,0,0]], ['ual0201', [-1,0,1,0,0,0,0]],
  ...shieldIds.map(id => [id,[-1,...Array(11).fill(0)]]),
  ['uab2305', [-1,...Array(11).fill(0),4]],
  ['ueb2305', [-1,...Array(5).fill(0)]],
  ['urb2305', [-1,...Array(7).fill(0)]],
  ['xsb2305', [-1,...Array(10).fill(0)]],
  ['uel0203',[-1,0,1,0,0,0,0,0,2,2]],
  ['ueb2101',[-1,0,1,2]],
  ['ueb2104',[-1,0,0,1,3,3]],
  ['uea0102',[-1,0,0,0,0,0]],
  ['uel0103',[-1,0,1,2,0,0,0,3]],
  ['uel0104',[-1,0,1,0,0,0,2,2]],
  ['uel0101',[-1,0,1,0,0,2]],
  ['uel0201',[-1,0,1,0,0,0,2]],
  ['uab2301', [-1,0,0,0,0,0,0,3,0,7,9,0,10,0,12]],
  ['urb2301', [-1,0,0,1,3,3,3,4,5,6]],
  ['uab2303', [-1,0,0,0,1,4,5,6,0,0,0,6]],
  ['ueb2303', [-1,0,1,2,0,0,3]],
  ['urb2303', [-1,0,1,2,3]],
  ['ueb2302', [-1,0,1,2,3,4]],
  ['urb2302', [-1,0,1,2,2,4,4]],
  ['ueb2401', [-1,0,1,1,2,4,0,0,0,0,5]],
  ['xrb2308', [-1,0,0,0,0,1,5,5,5,5,5,5]],
  ['urb2204', [-1,0,0,1,3,3,4,4,5,5]],
  ['urb2304', [-1,0,0,1,3,3,3,3,3,3,3,3]],
  ['url0205', [-1,0,1,0,0,0,2,2,2,2]],
  ['uab2304', [-1,0,0,0,0,0,0,0,1,8,0,0,0,9,9]],
  ['xsb2204', [-1,0,0,1,3,3,3]],
  ['xsb2304', [-1,0,1,0,0,2,2]],
  ['uel0208', [-1,0,0,0,2,4,5,0,0,0,0,0,0,6,6]],
  ['uaa0107', [-1,...Array(10).fill(0)]],
  ['xsa0107', [-1,...Array(15).fill(0)]],
  ['xsa0104', [-1,0,0,0,0,2,3,...Array(30).fill(0),5,5,6,6,6]],
  ['url0101', [-1,0,0,0,0,0,0,0,1,2,3,4,5,6,0,7]],
  ['xrl0302', [-1,0,1,1,1,1,2,3,4,5,0]],
  ['drl0204', [-1,0,1,1,1,1,2,1,3,5,6,8,4,7,12,9,1,1,7,7,13,13,13]],
  ['ual0303', [-1,0,0,0,2,3,1,4,5,0,0,0,0,0,0,0,0,6]],
  ['uel0303', [-1,0,0,0,1,1,2,2,3,3,4,6,8,9,10,10,11,11,12,13,18,19,0,0,0,20,21]],
  ['url0303', [-1,0,0,0,1,1,1,2,3,4,5,6,7,8,9,10,12,13,0,11,0,0,14,15]],
  ['xal0305', [-1,0,1,1,3,1,5,2,4,6,0,0,0,0,0,0,0,7]],
  ['xel0305', [-1,0,1,1,1,2,3,4,5,6,8,9,0,7]],
  ['xsl0202', [-1,0,1,1,1,2,2,0,3,4,8,9,0,5,6,10,11]],
  ['xsl0304', [-1,0,1,1,1,1,1,2,3,4,5,6,0,9]],
  ['xrl0305', [-1,0,1,1,1,1,1,3,4,5,6,7,8,9,10,0,0,2,2]],
  ['xsl0401', [-1,0,1,1,1,1,1,0,1,3,4,5,6,9,10,11,11,12,12,13,14,16,17,17,18,15,17,19,20,21,24]],
  ['ual0106', [-1,0,0,0,1,3,0,4,0,5,0]],
  ['uel0106', [-1,0,0,0,0,1,1,2,3,5,6,7,8,0,0,0,0,9,10]],
  ['url0106', [-1,0,0,0,0,0,3,2,1,6]],
  ['url0107', [-1,0,0,1,2,0,3,4,0,0,5,0,10,10]],
  ['xsl0101', [-1,0,0,2,1,0,3,0,4,5,9]],
  ['xsl0104', [-1,0,1,0,0,0,0,2,0,0,0,0,0,7,7,0,0,0,0]],
  ['ual0001', [-1,0,0,0,1,1,1,1,2,3,0,6,8,9,5,11,5,15,6,0,12,13,14,17]],
  ['uel0001', [-1,0,0,0,1,1,1,1,2,3,0,6,7,8,9,5,11,1,1,0,0,0,7,13,14,15,16,0,0]],
  ['url0001', [-1,0,0,0,1,2,2,2,0,2,2,0,3,4,6,10,12,2,0,0,13,14,15,16]],
  ['xsl0001', [-1,0,0,1,0,2,3,3,3,4,0,7,8,0,0,7,8,0,0,3,11,12,5,0,9]],
  ['xss0304', [-1,0,0,0,3,0,0,0,0,0,0,1,2,4,4]],
  ['urs0304', [-1,0,0,0,0,0,0,0]],
  ['xes0102', [-1,0,0,0,0,0]],
  ['xas0204', [-1,0,0,0,0,0,0,0,0]],
  ['xrs0204', [-1,0,0,0,0,0,0,0]],
  ['ueb4302', [-1,0,0,0,0]],
  ['ueb1301', [-1,0,0,0,0]],
  ['uab4302', [-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['urb4302', [-1,0,0,0,0,0]],
  ['xsb4302', [-1,0,0,0,0,0,0,0,7]],
  ['uas0302', [-1,0,0,0,1,2,3,4,5,6,0,0,0,0,7,8,9]],
  ['xas0306', [-1,0,0,1,2,0,0,0,0,0,0,3,3,3,3,3,4,4,4,4,4]],
  ['xsl0303', [-1,0,0,0,1,2,3,5,0,0,0,0,0,4,6,7]],
  ['xel0306', [-1,0,0,0,0,0,0,0,0,0,0,4,4,4]],
  ['xeb2306', [-1,0,1,2,2,2,3]],
  ['urb2104', [-1,0,0,1,3,4,4]],
  ['urb0304', [-1,0,0,0,0,0,2,2,0,0,3,3,0,0,4,4,0,0,0,0,0,0,0,0,0,6,7,10,11,14,15]],
  ['ues0203', [-1,0,0,2,3,3,0,0,0,0,0,0,3]],
  ['uaa0310', [-1,0,0,0,0,0,0,1,2,3,4,5,6,0,0,0,0,0,0,0,0,0,0,0,7,8,8,8,9,10,11,11,11,12]],
  ['ura0204', [-1,0,0,0,0,0,0,0,0,0,0]],
  ['xsa0204', [-1,0,0,0,0,0]],
  ['xaa0306', [-1,0,0,0,0]],
  ['uea0305', [-1,0,0,0,0,0,1,1,2,3,4,1,1,1,1,5,5,5,5,8,8,9,10]],
  ['ues0302', [-1,0,0,1,1,1,1,1,2,2,2,2,2,2,3,3,3,4,4,4,5,6,8,8,8,10,11,12,13,14,15,16,17,18,19,22,23,24,1,1,2,0,0,0,20,20,21,21,25,25,26,26,27,28]],
  ['uas0201', [-1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,3]],
  ['uas0202', [-1,0,0,0,0,2,3,4,0,0,0,5,5,6,7]],
  ['ues0202', [-1,0,0,0,0,0,0,0,6,7,0,8,0,0,0,0,0,0,0,0,0,0,0,0,5,5,5,5,9]],
  ['xss0203', [-1,0,1,0,0,0,0,0,2,2]],
  ['uas0304', [-1,0,0,0,0,0,0,0]],
  ['ura0104', [-1,0,0,0,0,0,0,3,3,4,4,5,5,5,5,5,5,5,6,0,0,6,0,6,6,17,18,0,0,21,0,23,24,
    0,0,0,0,0,0,0,0,6,6,6,6,6,6,7,8,9,10,11,12,13,14,15,16,25,32]],
  ['uea0104', [-1,...Array(10).fill(0),...Array(8).fill(2),...Array(6).fill(3),...Array(6).fill(0),
    5,0,0,0,0,10,0,0,27,0,0,30,2,2,2,3,3,3,3,3,3,
    11,12,13,14,15,16,17,18,19,20,21,22,23,24,31,31,8,9,36,39,39,28,29,42]],
  ['uea0107', [-1,...Array(27).fill(0),3,4,7,10]],
  ['uel0105', [-1,0,0,0,3,0,0,0,0,0,0,0,4]],
  ['uel0202', [-1,0,1,0,0,0,2,2]],
  ['urs0201', [-1,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,10,12,19,22,23,0,0,7,9,11,13,13,14,15,16,17,17,17,17,18,20,21,24,25]],
  ['xea0306', [-1,0,0,0,0,0,4,4,4,5,5,0,6,7,8,0,0,9,10,10,12,13,17,18,0,19,...Array(64).fill(0),11,14,15,16,
    ...[20,21,22,23].flatMap(i => Array(6).fill(i)),24,25]],
  ['xss0302', [-1,0,0,0,0,0,0,0,1,2,3,4,5,6,7,0,0,0,0,8,9,10,11,12,12,13,14,14]],
  ['ual0401', [-1,0,0,0,1,2,2,0,0,2,3,0,6,9,0,0,0,5,5,4,12,0,13,0,10]],
  ['ual0301', [-1,0,0,0,1,2,3,3,0,4,5,6,7,11,12,0,0,0,13,14]],
  ['uel0301', [-1,0,0,0,1,2,3,3,0,3,3,4,5,6,7,13,14,15,0,3,0,0,0,16,17]],
  ['url0301', [-1,0,0,0,1,2,0,0,0,3,3,3,3,3,4,5,10,11,12,0,14,0,15,16,16,17,18,25,26,27,0,0,0,0,0,0,0,0,23,24,28,29]],
  ['xsl0301', [-1,0,1,1,1,2,2,2,3,4,8,9,0,5,6,7,0,0]],
  ['url0402', [-1,0,0,0,0,0,0,0,0,0,1,2,3,0,0,0,0,0,0,0,13,14,15,16,17,18,11,11,12,12,0,0,0,0,0,10,11,12,20,21,22,23,24,25]],
  ['xea0002', [-1,0,0,1,1,1,1,1,0,0,0,7,0,0,0,0,0,11]],
  ['xea3204', [-1,0,0,0,2,0,0,4]],
  ['xeb0104', [-1,0,1,1,1,1,1]],
  ['xeb0204', [-1,0,1,1,1,1,1]],
  ['xes0307', [-1,0,0,0,1,2,3,0,0,0,0,0,0,0,4,4,5,6,6]],
])

const linkedSelectors = new Map([
  ['uaa0204', {1:'Torpedo'}],
  ['uab2104', {1:'Turret',3:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['uab2204', {1:'Turret',7:'B01',10:'B02',11:'B03',14:'Barrel_Right',15:'Barrel_Left',16:'Turret_Right_Muzzle',17:'WepFocus',18:'Turret_Left_Muzzle'}],
  ['uab2302', {1:'Turret',2:'Turret_B01',3:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['ual0104', {1:'Turret',2:'Turret_Barrel',6:'Turret_Muzzle'}],
  ['ual0205', {1:'Fuselage_L',2:'Fuselage_R',5:'Platform_L',8:'Platform_R',9:'Barrel_L',10:'Barrel_R',13:'Muzzle_L01',14:'WepFocus',16:'Muzzle_R01'}],
  ['uas0305', {16:'Muzzle_01'}],
  ['uea0204', {5:'Projectile'}],
  ['uel0205', {1:'Turret',2:'Turret_Barrel',3:'Turret_Recoil_Left',4:'Turret_Recoil_Right',8:'Turret_Muzzle_Left',9:'Turret_Muzzle_Right'}],
  ['urb2101', {1:'Turret',2:'Turret_Barrel',3:'Turret_Muzzle'}],
  ['url0104', {1:'Turret',3:'Turret_Barrel',7:'Turret_Muzzle'}],
  ['url0401', {2:'Turret_Aim',4:'Turret_Aim_Barrel',5:'Turret_Fake',6:'Turret_Barrel_D_B01',7:'Turret_Barrel_E_B01',8:'Turret_Barrel_F_B01',9:'Turret_Barrel_B_B01',10:'Turret_Barrel_C_B01',11:'Turret_Barrel_A_B01',28:'Turret_Aim_Barrel_Muzzle'}],
  ['xab2307', {1:'Turret',2:'Turret_Barrel',3:'Turret_Muzzle'}],
  ['xel0209', {2:'Gun_Turret',7:'Gun_Barrel',13:'Gun_Muzzle'}],
  ['xsb2101', {1:'Turret',3:'Turret_Barrel',4:'Turret_Muzzle_02',5:'Turret_Muzzle_01'}],
  ['xsb2104', {1:'Turret',3:'Turret_Barrel',4:'Turret_Muzzle01',5:'Turret_Muzzle02',6:'Turret_Aiming_Bone'}],
  ['xsb2302', {1:'Turret',2:'Turret_B01',9:'Turret_Muzzle'}],
  ['xsb2303', {1:'Turret',2:'Turret_Recoil',6:'Turret_Muzzle'}],
  ['xsb2401', {5:'Attachpoint'}],
  ['xsl0205', {1:'Turret',2:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['xsl0305', {1:'Barrel',3:'Muzzle'}],
  ['dra0202', {5:'Projectile',6:'Projectile01',8:'Projectile_Aim'}],
  ['uaa0203', {3:'C_Turret',4:'C_Barrel',7:'Turret_Muzzle01',8:'Turret_Muzzle02',9:'Turret_Muzzle03',10:'Turret_Muzzle04'}],
  ['uaa0303', {3:'Muzzle'}],
  ['uaa0304', {1:'Muzzle'}],
  ['ual0111', {7:'B07',8:'Missile'}],
  ['ual0304', {1:'Turret',2:'Turret_Barrel',6:'Turret_Muzzle'}],
  ['uea0203', {3:'Muzzle'}],
  ['uea0304', {4:'Right_Barrel_AA',5:'Left_Barrel_AA',7:'Projectile02',10:'Right_Muzzle_AA',11:'Left_Muzzle_AA'}],
  ['uel0111', {1:'Turret_Barrel',7:'Missile'}],
  ['uel0304', {3:'Turret',6:'Turret_Barrel',10:'Turret_Muzzle'}],
  ['ura0203', {2:'Right_Projectile',3:'Left_Projectile'}],
  ['ura0304', {2:'Right_Barrel_AA',3:'Left_Barrel_AA',5:'Projectile01',9:'Right_Muzzle_AA_01',10:'Right_Muzzle_AA_02',11:'Left_Muzzle_AA_02',12:'Left_Muzzle_AA_01'}],
  ['url0111', {1:'Launcher',2:'Missile'}],
  ['xaa0202', {16:'Muzzle'}],
  ['xaa0305', {1:'C_Turret',2:'R_Turret',3:'L_Turret',4:'C_Barrel',5:'R_Barrel',6:'L_Barrel',9:'Turret_Muzzle03',10:'Turret_Muzzle04',11:'Turret_Muzzle01',12:'Turret_Muzzle02'}],
  ['xra0305', {1:'Turret_Up',2:'Turret_Down_01',3:'Turret_Down_02',4:'Turret_Up_Barrel',5:'Turret_Down_Barrel_01',6:'Turret_Down_Barrel_02',9:'Turret_Up_Muzzle_01',10:'Turret_Up_Muzzle_02',11:'Turret_Down_Muzzle_01',12:'Turret_Down_Muzzle_02'}],
  ['xsa0202', {1:'Bomb_Muzzle',2:'Turret_Muzzle_Right',3:'Turret_Muzzle_Left'}],
  ['xsa0203', {3:'Left_Turret',4:'Right_Turret',5:'Left_Turret_Barrel',6:'Right_Turret_Barrel',7:'Left_Muzzle01',8:'Left_Muzzle02',9:'Right_Muzzle01',10:'Right_Muzzle02'}],
  ['xsa0303', {1:'Muzzle'}],
  ['xsa0304', {3:'Center_Projectile'}],
  ['xsl0111', {1:'Turret',2:'missile'}],
  ['dal0310', {1:'Turret',2:'Turret_Barrel',4:'Turret_Barrel_Muzzle'}],
  ['uab4201', {1:'Dome',4:'Barrel'}],
  ['ual0202', {7:'Turret',11:'Turret_Muzzle'}],
  ['ueb4201', {1:'Turret',3:'Turret_Barrel',4:'Turret_Barrel_B01',5:'Turret_Muzzle'}],
  ['ura0401', {7:'LeftBack_Nanite_Turret01',8:'Back_Turret01',9:'RightBack_Nanite_Turret01',10:'LeftFront_Turret',11:'RightFront_Turret',12:'Front_Turret01',19:'LeftBack_Nanite_Turret_Barrel01',20:'Back_Turret_Barrel01',21:'RightBack_Nanite_Turret_Barrel01',22:'LeftFront_Turret_Barrel',23:'RightFront_Turret_Barrel',24:'Front_Turret_Barrel',33:'LeftBack_Nanite_Turret_Muzzle',34:'Back_Turret_Muzzle01',35:'Back_Turret_Muzzle02',36:'RightBack_Nanite_Turret_Muzzle04',37:'LeftFront_Turret_Muzzle',38:'RightFront_Turret_Muzzle',39:'Front_Turret_Muzzle01',40:'Front_Turret_Muzzle02'}],
  ['urb4201', {1:'Turret',3:'Turret_Muzzle'}],
  ['url0202', {1:'Turret',2:'Barrel',6:'Turret_Muzzle02',7:'Turret_Muzzle01'}],
  ['xsa0402', {6:'Right_Rear_Autocannon_Muzzle',7:'Center_Muzzle',8:'Left_Rear_Autocannon_Muzzle',9:'Left_Front_Autocannon_Muzzle',10:'Right_Front_Autocannon_Muzzle'}],
  ['xsb2301', {1:'Turret',3:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['xsb4201', {1:'Turret',2:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['xsl0203', {1:'Turret',2:'Turret_Barrel',6:'Turret_Muzzle'}],
  ['xss0202', {1:'Left_Turret01',2:'Right_Turret01',3:'Front_Turret01',4:'Left_Turret01_Barrel',5:'Right_Turret01_Barrel01',6:'Front_Turret01_Barrel',7:'Projectile01',10:'Left_Turret01_Muzzle02',11:'Left_Turret01_Muzzle01',12:'Right_Turret01_Muzzle02',13:'Right_Turret01_Muzzle01',14:'Front_Turret01_Muzzle'}],
  ['uaa0102', {1:'Turret_Muzzle_Left',2:'Turret_Muzzle_Right'}],
  ['uas0102', {1:'Turret',2:'Turret_Barrel',5:'Turret_Muzzle01'}],
  ['uea0103', {3:'Projectile'}],
  ['ueb2204', {1:'Turret',3:'Turret_Barrel',4:'Turret_Recoil_Right',5:'Turret_Recoil_Left',6:'Turret_Muzzle_Right',7:'Turret_Muzzle_Left'}],
  ['ues0203', {2:'Turret',3:'Turret_Barrel',4:'Projectile01',5:'Projectile02',12:'Turret_Muzzle'}],
  ['ura0102', {1:'Left_Muzzle01',3:'Right_Muzzle01'}],
  ['ura0103', {2:'Muzzle_R01',3:'Muzzle_R02',4:'Muzzle_R03',6:'Muzzle_L01',7:'Muzzle_L02',8:'Muzzle_L03'}],
  ['urs0103', {1:'Front_Turret',2:'Back_Turret_AA',6:'Front_Turret_Barrel',7:'Back_Turret_Barrel',8:'Front_Muzzle',12:'Back_Turret_Muzzle04',13:'Back_Turret_Muzzle03',14:'Back_Turret_Muzzle02',15:'Back_Turret_Muzzle01'}],
  ['urs0203', {1:'Turret',2:'Turret_Barrel',4:'Right_Projectile',5:'Left_Projectile',6:'Turret_Muzzle'}],
  ['xra0105', {1:'Laser_Muzzle'}],
  ['xsa0102', {2:'Muzzle'}],
  ['xsa0103', {2:'Center_Projectile'}],
  ['xsl0103', {1:'Turret',2:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['xsl0201', {1:'Turret',2:'Turret_Barrel',7:'Turret_Barrel_Muzzle'}],
  ['xss0103', {1:'Back_Turret',2:'Front_Turret',3:'Back_Turret_Barrel',4:'Front_Turret_Barrel',8:'Back_Turret_Muzzle02',9:'Back_Turret_Muzzle03',10:'Back_Turret_Muzzle01',11:'Front_Turret_Muzzle01',12:'Front_Turret_Muzzle02'}],
  ['uab2108', {1:'Slider',6:'Turret'}], ['ueb2108', {3:'Muzzle'}], ['xsb2108', {8:'Projectile'}],
  ['urb2108', {9:'Projectile04',10:'Projectile03',11:'Projectile02',12:'Projectile01'}],
  ['ueb2301', {1:'Turret',2:'Turret_Barrel',3:'Turret_Recoil',4:'Turret_Muzzle03',5:'Turret_Muzzle01',6:'Turret_Muzzle02'}],
  ['ueb2304', {1:'Turret',2:'Floatation',3:'Turret_Barrel',4:'Turret_Muzzle_Left02',5:'Turret_Muzzle_Left03',
    6:'Turret_Muzzle_Left01',7:'Turret_Muzzle_Right02',8:'Turret_Muzzle_Right03',9:'Turret_Muzzle_Right01'}],
  ['ual0101', {1:'Turret',2:'Turret_Barrel',3:'AttachPoint',4:'Turret_Muzzle'}],
  ['ual0103', {1:'Turret',2:'Turret_Barrel',4:'Turret_Muzzle'}],
  ['ual0201', {1:'Turret',2:'Turret_Barrel',5:'AttachPoint'}],
  ...shieldIds.map(id => [id,{2:'Shaft'}]),
  ['uab2305', {4:'B04',12:'Turret_Muzzle01'}],
  ['ueb2305', {5:'Muzzle'}], ['urb2305', {7:'Projectile'}], ['xsb2305', {10:'Projectile01'}],
  ['uel0203',{1:'Turret',2:'Turret_Barrel',3:'Exhaust_Left',4:'Exhaust_Right',5:'AttachPoint',
    6:'Wake_Right',7:'Wake_Left',8:'Turret_Muzzle_01',9:'Turret_Muzzle_02'}],
  ['uel0202',{1:'Turret',2:'Turret_Barrel',3:'Exhaust_Left',4:'Exhaust_Right',5:'AttachPoint',6:'Turret_Muzzle_01',7:'Turret_Muzzle_02'}],
  ['ueb2101',{1:'Turret',2:'Turret_Barrel',3:'Turret_Muzzle'}],
  ['ueb2104',{1:'Turret',2:'Floatation',3:'Turret_Barrel',4:'Turret_Muzzle_01',5:'Turret_Muzzle_02'}],
  ['uea0102',{1:'Exhaust_Right01',2:'Exhaust_Right',3:'Right_Contrail',4:'Left_Contrail',5:'Muzzle'}],
  ['uel0103',{1:'Turret',2:'Turret_Barrel',3:'Turret_Barrel_Recoil',4:'AttachPoint',5:'Exhaust_Right',6:'Exhaust_Left',7:'Turret_Muzzle'}],
  ['uel0104',{1:'Turret',2:'Turret_Barrel',3:'Exhaust_Right',4:'Exhaust_Left',5:'AttachPoint',6:'Turret_Muzzle_01',7:'Turret_Muzzle_02'}],
  ['uel0101',{1:'Turret',2:'Turret_Barrel',3:'AttachPoint',4:'Exhaust',5:'Turret_Muzzle'}],
  ['uel0201',{1:'Turret',2:'Turret_Barrel',3:'Exhaust_Left',4:'Exhaust_Right',5:'AttachPoint',6:'Turret_Muzzle'}],
  ['uab2301', { 1:'Floatation', 3:'Turret', 7:'Turret_Pivot', 9:'Turret_Barrel',
    10:'Turret_Barrel_Recoil', 12:'Barrel', 14:'Turret_Muzzle' }],
  ['urb2301', { 1:'Turret_B01', 2:'Floatation', 3:'Turret_B02', 4:'Turret_Barrel01',
    5:'Turret_Barrel03', 6:'Turret_Barrel02', 7:'Turret_Muzzle01', 8:'Turret_Muzzle03',
    9:'Turret_Muzzle02' }],
  ['uab2303', { 1:'Turret', 4:'B01', 5:'B02', 6:'Turret_Barrel', 7:'Turret_Recoil',
    11:'Turret_Muzzle' }],
  ['ueb2303', { 1:'Turret', 2:'Turret_Barrel', 3:'Turret_Recoil', 4:'Target01', 5:'Target02',
    6:'Turret_Muzzle' }],
  ['urb2303', { 1:'Turret', 2:'Turret_Barrel', 3:'Turret_Recoil', 4:'Turret_Muzzle' }],
  ['ueb2302', { 1:'Turret', 2:'Barrel', 3:'Turret_Barrel_B01', 4:'Turret_Barrel_B02',
    5:'Turret_Muzzle' }],
  ['urb2302', { 1:'Turret', 2:'Turret_Barrel', 3:'Barrel_B01', 4:'Turret_Muzzle',
    5:'Exhaust_Right', 6:'Exhaust_Left' }],
  ['ueb2401', { 1:'Turret', 2:'Turret_Barrel_B01', 3:'Counter_Gear', 4:'Turret_Barrel_B02',
    5:'Turret_Barrel_B03', 6:'Target01', 7:'Target02', 8:'Target03', 9:'Target04',
    10:'Turret_Muzzle' }],
  ['xrb2308', { 1:'Turret', 2:'B01', 3:'B03', 4:'B02', 5:'Turret_Barrel', 6:'Turret_Muzzle_01',
    7:'Turret_Muzzle_02', 8:'Turret_Muzzle_06', 9:'Turret_Muzzle_05', 10:'Turret_Muzzle_03',
    11:'Turret_Muzzle_04' }],
  ['urb2204', { 1:'Turret', 2:'Floatation', 3:'Turret_Barrel', 4:'Turret_Recoil01',
    5:'Turret_Recoil02', 6:'Turret_Recoil01_Muzzle01', 7:'Turret_Recoil01_Muzzle02',
    8:'Turret_Recoil02_Muzzle02', 9:'Turret_Recoil02_Muzzle01' }],
  ['urb2304', { 1:'Turret', 2:'Floatation', 3:'Turret_Barrel', 4:'Turret_Left_Muzzle01',
    5:'Turret_Left_Muzzle02', 6:'Turret_Left_Muzzle03', 7:'Turret_Left_Muzzle04',
    8:'Turret_Right_Muzzle01', 9:'Turret_Right_Muzzle02', 10:'Turret_Right_Muzzle03',
    11:'Turret_Right_Muzzle04' }],
  ['url0205', { 1:'Turret', 2:'Barrel', 6:'Right_Muzzle01', 7:'Right_Muzzle02', 8:'Left_Muzzle02',
    9:'Left_Muzzle01' }],
  ['uab2304', { 1:'Turret', 2:'Floatation', 8:'B05', 9:'Turret_Barrel', 13:'Turret_Muzzle02',
    14:'Turret_Muzzle01' }],
  ['xsb2204', { 1:'Turret', 3:'Barrel_Right', 4:'WepFocus', 5:'Turret_Left_Muzzle',
    6:'Turret_Right_Muzzle' }],
  ['xsb2304', { 1:'Turret', 2:'Turret_Barrel', 5:'Muzzle01', 6:'Muzzle02' }],
  ['uel0208', {
    2:'Turret', 4:'Pivot', 5:'Turret_Barrel', 6:'Muzzle_Pivot', 9:'AttachPoint',
    13:'Turret_Muzzle_01', 14:'Turret_Muzzle_02',
  }],
  ['uaa0107', {
    1:'Attachpoint_Small_01', 2:'Attachpoint_Small_02', 3:'Attachpoint_Med_01',
    4:'Attachpoint_Small_06', 5:'Attachpoint_Med_03', 6:'Attachpoint_Small_05',
    7:'Attachpoint_Small_04', 8:'Attachpoint_Small_03', 9:'Attachpoint_Med_02', 10:'Attachpoint_Lrg_01',
  }],
  ['xsa0107', {
    2:'Left_Attachpoint02', 3:'Left_Attachpoint03', 4:'Left_Attachpoint04', 5:'Left_Attachpoint05',
    6:'Left_Attachpoint06', 7:'Left_Attachpoint07', 8:'Left_Attachpoint08', 9:'Left_Attachpoint01',
    10:'Attachpoint_Med01', 11:'Attachpoint_Med02', 12:'Attachpoint_Med03', 13:'Attachpoint_Lrg01',
    14:'Attachpoint_Med04',
  }],
  ['xsa0104', {
    8:'Right_Attachpoint01', 9:'Right_Attachpoint02', 10:'Right_Attachpoint03', 11:'Right_Attachpoint04',
    12:'Right_Attachpoint05', 13:'Right_Attachpoint07', 14:'Right_Attachpoint08',
    15:'Left_Attachpoint02', 16:'Left_Attachpoint03', 17:'Left_Attachpoint04', 18:'Left_Attachpoint05',
    19:'Left_Attachpoint06', 20:'Left_Attachpoint07', 21:'Left_Attachpoint08', 22:'Left_Attachpoint01',
    23:'Attachpoint_Med01', 24:'Attachpoint_Med02', 25:'Attachpoint_Med03', 26:'Attachpoint_Med04',
    27:'Attachpoint_Lrg01', 28:'Attachpoint_Lrg02', 29:'Attachpoint_Lrg03', 30:'Right_Attachpoint06',
    31:'Attachpoint_Med05', 32:'Attachpoint_Med06', 33:'Attachpoint_Med07', 34:'Attachpoint_Med08',
    35:'Attachpoint_Lrg04',
  }],
  ['uea0104', {
    2:'Char03', 3:'Char02',
    11:'Left_Arm07', 12:'Left_Arm06', 13:'Left_Arm05', 14:'Left_Arm04',
    15:'Right_Arm07', 16:'Right_Arm06', 17:'Right_Arm05', 18:'Right_Arm04',
    19:'Left_Arm03', 20:'Left_Arm02', 21:'Left_Arm01',
    22:'Right_Arm03', 23:'Right_Arm02', 24:'Right_Arm01',
    43:'Attachpoint_Lrg_03', 44:'Attachpoint_Med_03', 45:'Attachpoint_Med_06',
    46:'Attachpoint_Lrg_02', 47:'Attachpoint_Lrg_01', 48:'Attachpoint_Med_05',
    49:'Attachpoint_Med_02', 50:'Attachpoint_Med_04', 51:'Attachpoint_Med_01',
    52:'Left_Attachpoint07', 53:'Left_Attachpoint06', 54:'Left_Attachpoint05', 55:'Left_Attachpoint04',
    56:'Right_Attachpoint07', 57:'Right_Attachpoint06', 58:'Right_Attachpoint05', 59:'Right_Attachpoint04',
    60:'Left_Attachpoint03', 61:'Left_Attachpoint02', 62:'Left_Attachpoint01',
    63:'Right_Attachpoint03', 64:'Right_Attachpoint02', 65:'Right_Attachpoint01',
  }],
  ['url0101', [
    'URL0101','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','B01',
    'Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Spinner',
  ]],
  ['xrl0302', ['XRL0302','torso','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','AttachPoint']],
  ['drl0204', {
    1:'Torso', 2:'Lug2', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'Turret', 8:'Lug8', 9:'Lug9',
    10:'Lug10', 11:'Lug11', 12:'Lug12', 13:'Turret_Barrel', 14:'Lug14', 15:'Lug15', 16:'Lug16',
    17:'Lug17', 18:'Lug18', 19:'AttachPoint', 20:'Turret_Muzzle_03', 21:'Turret_Muzzle_02', 22:'Turret_Muzzle_01',
  }],
  ['ual0303', {
    1:'Turret', 2:'Lug2', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Turret_Barrel', 7:'Lug7', 8:'Lug8', 9:'Lug9',
    10:'Lug10', 11:'Lug11', 12:'Lug12', 13:'Lug13', 14:'Lug14', 15:'Reclaim_Point', 16:'Lug16',
    17:'Turret_Muzzle',
  }],
  ['uel0303', {
    1:'LegR_B01', 2:'LegL_B01', 3:'Torso', 4:'LegR_B02', 5:'PisR_01', 6:'LegL_B02', 7:'PisL_01',
    8:'ArmL_B02', 9:'ArmR_B02', 10:'LegR_B03', 11:'LegL_B03', 12:'ArmL_B03', 13:'ArmR_B03',
    14:'LegR_B04', 15:'PisR_02', 16:'LegL_B04', 17:'PisL_02', 18:'ArmL_B04', 19:'ArmR_B04',
    20:'Barrel_L', 21:'Barrel_R', 22:'Lug22', 23:'Lug23', 24:'Lug24', 25:'Muzzle_L', 26:'Muzzle_R',
  }],
  ['url0303', {
    1:'Torso', 2:'LegL_B01', 3:'LegR_B01', 4:'ArmR_B01', 5:'ArmL_B01', 6:'Turret', 7:'LegL_B02',
    8:'LegR_B02', 9:'ArmR_B02', 10:'ArmL_B02', 11:'Turret_Barrel', 12:'LegL_B03', 13:'LegR_B03',
    14:'Barrel_R', 15:'Barrel_L', 16:'LegL_B04', 17:'LegR_B04', 18:'Lug18', 19:'Turret_Muzzle',
    20:'Lug20', 21:'Lug21', 22:'Muzzle_Right', 23:'Muzzle_Left',
  }],
  ['xal0305', {
    1:'Torso', 2:'Turret', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'Turret_Barrel', 8:'Lug8',
    9:'Lug9', 10:'Lug10', 11:'Lug11', 12:'Lug12', 13:'Lug13', 14:'Lug14', 15:'Lug15', 16:'Lug16',
    17:'Turret_Muzzle',
  }],
  ['xel0305', {
    1:'Torso', 2:'B04_L_Leg', 3:'B04_R_Leg', 4:'Turret', 5:'B03_L_Leg', 6:'B03_R_Leg',
    7:'Turret_Barrel', 8:'B02_L_Leg', 9:'B02_R_Leg', 10:'B01_L_Leg', 11:'B01_R_Leg', 12:'AttachPoint',
    13:'Muzzle',
  }],
  ['xsl0202', {
    1:'Body', 2:'Torso', 3:'Left_Leg_B01', 4:'Right_Leg_B01', 5:'Left_Arm', 6:'Right_Arm', 7:'Lug7',
    8:'Left_Leg_B02', 9:'Left_Leg_B04', 10:'Left_Leg_B03', 11:'Right_Leg_B03', 12:'Lug12',
    13:'Left_Muzzle', 14:'Right_Muzzle', 15:'Left_Exhaust', 16:'Right_Exhaust',
  }],
  ['xsl0304', {
    1:'Torso', 2:'Back_Left_Leg_B01', 3:'Front_Left_Leg_B01', 4:'Turret', 5:'Front_Right_Leg_B01',
    6:'Back_Right_Leg_B01', 7:'Back_Left_Leg_B02', 8:'Front_Left_Leg_B02', 9:'Turret_Barrel',
    10:'Front_Right_Leg_B02', 11:'Back_Right_Leg_B02', 12:'Lug12', 13:'Turret_Barrel_Muzzle',
  }],
  ['xrl0305', {
    1:'Torso', 2:'Turret', 3:'Right_Leg02_B01', 4:'Right_Leg01_B01', 5:'Left_Leg02_B01', 6:'Left_Leg01_B01',
    7:'Right_Leg02_B02', 8:'Right_Leg01_B02', 9:'Left_Leg02_B02', 10:'Left_Leg01_B02', 11:'Right_Leg02_B03',
    12:'Right_Leg01_B03', 13:'Left_Leg02_B03', 14:'Left_Leg01_B03', 15:'Lug15', 16:'Lug16',
    17:'Projectile01', 18:'Projectile03',
  }],
  ['xsl0401', {
    1:'pelvis', 2:'Torso', 3:'Right_Leg_B01', 4:'Left_Leg_B17', 5:'Chest_B01', 6:'Chest_B03', 7:'Lug7',
    8:'Head', 9:'Right_Leg_B02', 10:'Left_Leg_B14', 11:'Left_Arm_B10', 12:'Right_Arm_B07',
    13:'Right_Leg_B03', 14:'Left_Leg_B15', 15:'Left_Arm_B07', 16:'Left_AA_Turret03', 17:'Right_Arm_B03',
    18:'Right_AA_Turret02', 19:'Right_Ankle', 20:'Left_Ankle', 21:'Left_AA_Barrel03', 22:'Top_Claw',
    23:'Bottom_Claw', 24:'Right_AA_Barrel02', 25:'LeftHand_Muzzle', 26:'RightHand_Muzzle', 27:'Right_Foot',
    28:'Left_Foot', 29:'Left_AA_Muzzle', 30:'Right_AA_Muzzle',
  }],
  ['ual0301', {
    1:'Lug1', 2:'Lug2', 3:'Torso', 4:'Lug4', 5:'Lug5', 6:'Arm_Right_B01', 7:'Arm_Left_B01',
    8:'Turbine', 9:'Leg_Left_B03', 10:'Leg_Right_B03', 11:'Arm_Right_B02', 12:'Arm_Left_B02',
    13:'Arm_Right_B03', 14:'Arm_Left_B03', 15:'AttachPoint', 16:'Lug16', 17:'Lug17',
    18:'Arm_Right_Build', 19:'Arm_Left_Muzzle',
  }],
  ['uel0301', {
    1:'Lug1', 2:'Lug2', 3:'Torso', 4:'Lug4', 5:'Lug5', 6:'Arm_Left_B01', 7:'Arm_Right_B01',
    8:'SAM', 9:'Head', 10:'Jetpack', 11:'Leg_Left_B03', 12:'Leg_Right_B03', 13:'Arm_Left_B02',
    14:'Arm_Right_B02', 15:'Arm_Left_Barrel01', 16:'Arm_Right_B03', 17:'Arm_Left_Barrel02',
    18:'AttachPoint', 19:'AttachSpecial01', 20:'Lug20', 21:'Lug21', 22:'Lug22',
    23:'Arm_Right_Build', 24:'Arm_Left_Muzzle',
  }],
  ['url0301', {
    1:'Lug1', 2:'Lug2', 3:'Torso', 4:'Lug4', 5:'Lug5', 6:'Torpedo', 7:'Turbine',
    8:'Rez_Protocol', 9:'Power_Pack', 10:'AA_Gun', 11:'Right_Shoulder', 12:'Left_Shoulder',
    13:'Head', 14:'Lug14', 15:'Lug15', 16:'Turret', 17:'Right_Arm01', 18:'Left_Arm02',
    19:'Lug19', 20:'Right_Foot02', 21:'Lug21', 22:'Left_Foot02', 23:'Barrel01', 24:'Barrel02',
    25:'Right_Arm02', 26:'Left_Elbow', 27:'Right_Elbow', 28:'Engineering_Arm', 29:'Pulse_Laser',
    30:'Lug30', 31:'Lug31', 32:'Lug32', 33:'Lug33', 34:'Lug34', 35:'Lug35', 36:'Lug36', 37:'Lug37',
    38:'Muzzle02', 39:'Muzzle01', 40:'Build', 41:'Laser',
  }],
  ['xsl0301', {
    1:'pelvis', 2:'Torso', 3:'Left_Leg_B01', 4:'Right_Leg_B01', 5:'Left_Arm', 6:'Right_Arm',
    7:'Back_Upgrade', 8:'Left_Leg_B02', 9:'Right_Leg_B02', 10:'Left_Foot', 11:'Right_Foot',
    12:'Lug12', 13:'Left_Arm_Muzzle', 14:'Right_Arm_Muzzle', 15:'back_missile', 16:'Lug16', 17:'Lug17',
  }],
  ['ual0106', {
    1:'Lug1', 2:'Turret', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'Lug7', 8:'AttachPoint',
    9:'Lug9', 10:'Lug10',
  }],
  ['uel0106', {
    1:'Torso', 2:'Lug2', 3:'Lug3', 4:'Lug4', 5:'Arm_Right_B01', 6:'Arm_Left_B01', 7:'Lug7',
    8:'Lug8', 9:'Arm_Right_B02', 10:'Arm_Left_B02', 11:'Leg_Right_B03', 12:'Leg_Left_B03',
    13:'AttachPoint', 14:'Lug14', 15:'Lug15', 16:'Lug16', 17:'Arm_Right_Muzzle',
    18:'Arm_Left_Muzzle',
  }],
  ['url0106', {
    1:'Lug1', 2:'Lug2', 3:'Turret', 4:'Lug4', 5:'Lug5', 6:'Turret_Barrel', 7:'Leg_Right_B02',
    8:'Leg_Left_B02', 9:'Turret_Muzzle',
  }],
  ['url0107', {
    1:'Lug1', 2:'Lug2', 3:'Lug3', 4:'Lug4', 5:'Torso', 6:'Lug6', 7:'Lug7', 8:'Lug8', 9:'Lug9',
    10:'Turret_Barrel', 11:'AttachPoint', 12:'Turret_Muzzle_01', 13:'Turret_Muzzle_02',
  }],
  ['xsl0101', {
    1:'Torso', 2:'Lug2', 3:'Lug3', 4:'Turret', 5:'Lug5', 6:'Lug6', 7:'AttachPoint',
    8:'Turret_Muzzle', 9:'Lug9', 10:'Lug10',
  }],
  ['xsl0104', {
    1:'Torso', 2:'Turret', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'Turret_Barrel', 8:'Lug8',
    9:'Lug9', 10:'Lug10', 11:'Lug11', 12:'Lug12', 13:'Turret_Muzzle02', 14:'Turret_Muzzle01',
    15:'Lug15', 16:'Lug16', 17:'Lug17', 18:'Lug18',
  }],
  ['ual0001', {
    1:'Torso', 6:'Right_Arm_B01', 11:'Right_Arm_B02', 15:'Right_Turret',
    17:'Right_Turret_Barrel', 19:'Lug19', 23:'Right_Turret_Muzzle',
  }],
  ['uel0001', {
    1:'Torso', 2:'Right_Leg_B01', 3:'Left_Leg_B01', 4:'Head', 5:'Left_Arm_B01',
    6:'Right_Arm_B01', 7:'Back_Upgrade_B01', 11:'Right_Arm_B02', 16:'Right_Arm_Barrel',
    19:'Lug19', 22:'Back_Upgrade_Muzzle', 26:'Right_Arm_Muzzle',
  }],
  ['url0001', {
    2:'Torso', 7:'Center_Turret', 10:'Right_Arm_B01', 15:'Right_Turret', 18:'Lug18', 22:'Turret_Muzzle_02',
  }],
  ['xsl0001', {
    1:'Body', 3:'Torso', 8:'Right_Arm_B01', 12:'Right_Arm_B02', 18:'Lug18', 19:'Back_Missle', 21:'Right_Turret_Muzzle',
  }],
  ['uaa0310', {
    14:'Attachpoint02', 15:'Attachpoint01', 18:'Attachpoint03', 19:'Attachpoint04', 20:'Attachpoint05',
    21:'Attachpoint06', 22:'Attachpoint07', 23:'Attachpoint08',
  }],
  ['xss0304', {
    1:'Right_Turret_Barrel', 2:'Left_Turret_Barrel', 3:'Front_Turret', 4:'Front_Turret_Barrel01',
    5:'Lug5', 6:'Projectile01', 7:'Projectile02', 8:'Projectile03', 9:'Exhaust01', 10:'Exhaust02',
    11:'Right_Turret_Muzzle', 12:'Left_Turret_Muzzle',
    13:'Front_Turret_Muzzle01', 14:'Front_Turret_Muzzle02',
  }],
  ['xes0102', {
    1:'Anti_Torpedo_Right', 2:'Projectile01', 3:'Lug3', 4:'Lug4', 5:'Anti_Torpedo_Left',
  }],
  ['xas0204', {
    1:'Lug1', 2:'Projectile_Front_Right', 3:'Projectile_Front_Left', 4:'Lug4',
    5:'Projectile_Right_Center01', 6:'Projectile_Left_Center01', 7:'Exhaust_Right', 8:'Exhaust_Left',
  }],
  ['xrs0204', {
    1:'Torpedo_Muzzle03', 2:'Flare_Muzzle01', 3:'Flare_Muzzle02', 4:'Lug4',
    5:'Flare_Muzzle04', 6:'Torpedo_Muzzle01', 7:'Torpedo_Muzzle02',
  }],
  ['ueb1301', { 1:'Target01', 2:'Target02', 3:'Target03', 4:'Target04' }],
  ['ueb4302', { 1:'Lug1', 2:'Lug2', 3:'Floatation', 4:'Turret_Muzzle01' }],
  ['uab4302', {
    1:'Turret', 2:'Lug1', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'Lug7', 8:'Lug8',
    9:'Floatation', 10:'Lug10', 11:'Lug11',
  }],
  ['urb4302', { 1:'Lug1', 2:'Lug2', 3:'Lug3', 4:'Floatation', 5:'Missile_Attachpoint' }],
  ['uas0302', {
    1:'Turret_Back', 2:'Turret_Front', 3:'Turret_Middle',
    4:'Turret_Back_Barrel01', 5:'Turret_Front_Barrel01', 6:'Turret_Middle_Barrel01',
    7:'Turret_Back_Barrel02', 8:'Turret_Front_Barrel02', 9:'Turret_Middle_Barrel02',
    10:'Exhaust01', 11:'Exhaust02', 12:'Projectile01', 13:'Projectile02',
    14:'Turret_Back_Muzzle', 15:'Turret_Front_Muzzle', 16:'Turret_Middle_Muzzle',
  }],
  ['xas0306', {
    1:'Turret_Front', 2:'Turret_Back', 3:'Turret_Front_Barrel', 4:'Turret_Back_Barrel',
    5:'Projectile03', 6:'Projectile01', 7:'Projectile04', 8:'Projectile02', 9:'Lug9', 10:'Lug10',
    11:'Turret_Front_Muzzle04', 12:'Turret_Front_Muzzle03', 13:'Turret_Front_Muzzle02',
    14:'Turret_Front_Muzzle01', 15:'Turret_Front_Muzzle', 16:'Turret_Back_Muzzle',
    17:'Turret_Back_Muzzle03', 18:'Turret_Back_Muzzle02', 19:'Turret_Back_Muzzle01',
    20:'Turret_Back_Muzzle04',
  }],
  ['xsl0303', {
    1:'Right_Turret', 2:'Turret', 3:'Left_Turret', 4:'Right_Turret_Barrel', 5:'Lug5',
    6:'Left_Turret_Barrel', 7:'Turret_Barrel_Recoil', 8:'Lug8', 9:'Lug9',
    10:'Exhaust_Center', 11:'Torpedo_Muzzle', 12:'Lug12', 13:'Right_Turret_Barrel_Muzzle01',
    14:'Left_Turret_Barrel_Muzzle01', 15:'Turret_Barrel_Recoil_Muzzle',
  }],
  ['xel0306', {
    1:'Lug1', 2:'Lug2', 3:'Lug3', 4:'B05_Launcher', 5:'Lug5', 6:'Lug6', 7:'Lug7', 8:'Lug8',
    9:'Lug9', 10:'Lug10', 11:'Projectile_01', 12:'Projectile_02', 13:'Projectile_03',
  }],
  ['xeb2306', {
    1:'Turret', 2:'Turret_Barrel', 3:'Gun_Barrel', 4:'Exhaust', 5:'Gun_Muzzle', 6:'Muzzle',
  }],
  ['urb2104', {
    1:'Turret', 2:'Floatation', 3:'Turret_Barrel', 4:'Turret_Barrel_Recoil',
    5:'Turret_Muzzle_01', 6:'Turret_Muzzle_02',
  }],
  ['xsb4302', {
    1:'Lug1', 2:'Lug2', 3:'Lug3', 4:'Lug4', 5:'Lug5', 6:'Lug6', 7:'B01', 8:'Missile_Attachpoint',
  }],
  ['urs0304', {
    1:'Projectile_Front_Left', 2:'Projectile_Front_Right', 3:'Projectile_Left',
    4:'Projectile_Right', 5:'Projectile_Center', 6:'Exhaust_Right', 7:'Exhaust_Left',
  }],
  ['urb0304', {
    25:'Gate01_Right_FX', 26:'Gate01_Left_FX', 27:'Gate02_Right_FX',
    28:'Gate02_Left_FX', 29:'Gate03_Right_FX', 30:'Gate03_Left_FX',
  }],
])

const walkingDimensions = new Map([
  ['url0107', [.1475,[4.745763,4.745763,7.118644]]],
  ['ual0401', [.1,[30,70,19]]],
  ['url0402', [.0725,[38.62069,38.62069,55.172417]]],
  ['ual0001', [.018,[66.66667,105.55556,66.66667]]],
  ['uel0001', [.105,[11.428573,20.952381,11.428573]]],
  ['url0001', [.16,[7.5000005,13.750001,7.5000005]]],
  ['xsl0001', [.05,[20,44,24]]],
])

function walkingLayout(id,scale,joints) {
  if (!walkingDimensions.has(id)) return false
  const [factor,older] = walkingDimensions.get(id)
  if (id === 'ual0401') check(!joints.some(([name]) => name === 'Right_Arm_Muzzle'), 'Unexpected tractor selector')
  if (id === 'url0402') check(!joints.some(([name]) => name === 'Exhaust04'), 'Unexpected exhaust selector')
  if (id === 'xsl0001') check(!joints.some(([name]) => name === 'Head'), 'Unexpected commander head')
  if (vector(scale).every((v,i) => v === older[i])) return false
  check(scale.every(v => v === 1/factor),id === 'url0107' || id === 'ual0401' || id === 'url0402' ? 'Invalid walker scale' : 'Invalid commander scale')
  return true
}

const walkingLinks = new Map([
  ['url0107', [
    [1,0,'Lug1'], [2,0,'Lug2'], [3,0,'Lug3'], [4,0,'Lug4'],
    [6,1,'Lug6'], [7,2,'Lug7'], [8,3,'Lug8'], [9,4,'Lug9'],
  ]],
  ['ual0401', [
    [0,-1,'UAL0401'],
    [1,0,'Left_Leg_B01'],
    [2,0,'Torso'],
    [3,0,'Right_Leg_B01'],
    [4,1,'Left_Leg_B02'],
    [5,2,'Head'],
    [6,2,'Left_Arm_B01'],
    [7,0,'Lug7'],
    [8,0,'Lug8'],
    [9,2,'Right_Arm_B01'],
    [10,3,'Right_Leg_B02'],
    [11,4,'Left_Foot'],
    [12,6,'Left_Arm_B02'],
    [13,9,'Right_Arm_B02'],
    [14,10,'Right_Foot'],
    [15,2,'AttachSpecial02'],
    [16,2,'AttachSpecial01'],
    [17,2,'Projectile01'],
    [18,5,'Head_Muzzle'],
    [19,11,'Left_Footfall'],
    [20,12,'Left_Arm_Muzzle01'],
    [21,12,'Left_Arm_Muzzle02'],
    [22,13,'Right_Arm_Muzzle01'],
    [23,13,'Right_Arm_Muzzle02'],
    [24,14,'Right_Footfall'],
  ]],
  ['url0402', [
    [0,-1,'URL0402'],
    [1,0,'Center_Turret_B01'],
    [2,0,'Right_Turret'],
    [3,0,'Left_Turret'],
    [4,0,'Left_Leg03_B01'],
    [5,0,'Left_Leg02_B01'],
    [6,0,'Left_Leg01_B01'],
    [7,0,'Right_Leg01_B01'],
    [8,0,'Right_Leg02_B01'],
    [9,0,'Right_Leg03_B01'],
    [10,1,'Center_Turret'],
    [11,2,'Right_Turret_Barrel'],
    [12,3,'Left_Turret_Barrel'],
    [13,4,'Left_Leg03_B02'],
    [14,5,'Left_Leg02_B02'],
    [15,6,'Left_Leg01_B02'],
    [16,7,'Right_Leg01_B02'],
    [17,8,'Right_Leg02_B02'],
    [18,9,'Right_Leg03_B02'],
    [19,10,'Center_Turret_Barrel'],
    [20,13,'Left_Leg03_B03'],
    [21,14,'Left_Leg02_B03'],
    [22,15,'Left_Leg01_B03'],
    [23,16,'Right_Leg01_B03'],
    [24,17,'Right_Leg02_B03'],
    [25,18,'Right_Leg03_B03'],
    [26,0,'Right_Projectile02'],
    [27,0,'Right_Projectile01'],
    [28,0,'Left_Projectile02'],
    [29,0,'Left_Projectile01'],
    [31,0,'Exhaust02'],
    [33,0,'Exhaust05'],
    [35,10,'Center_Turret_Muzzle'],
    [36,11,'Right_Turret_Muzzle'],
    [37,12,'Left_Turret_Muzzle'],
    [38,20,'Left_Footfall_03'],
    [39,21,'Left_Footfall_02'],
    [40,22,'Left_Footfall_01'],
    [41,23,'Right_Footfall_01'],
    [42,24,'Right_Footfall_02'],
    [43,25,'Right_Footfall_03'],
  ]],
  ['url0001', [
    [1,0,'Left_Leg_B01'],
    [3,0,'Right_Leg_B01'],
    [4,1,'Left_Leg_B02'],
    [5,2,'Head'],
    [6,2,'Left_Arm_B01'],
    [9,2,'Back_Upgrade'],
    [12,3,'Right_Leg_B02'],
    [13,4,'Left_Foot_B01'],
    [14,6,'Left_Turret'],
    [16,12,'Right_Foot_B01'],
    [20,13,'Left_Footprint'],
    [21,14,'Turret_Muzzle_01'],
    [23,16,'Right_Footprint'],
  ]],
  ['ual0001', [
    [2,0,'Right_Leg_B01'],
    [3,0,'Left_Leg_B01'],
    [4,1,'Head'],
    [5,1,'Left_Arm_B01'],
    [8,2,'Right_Leg_B02'],
    [9,3,'Left_Leg_B02'],
    [10,5,'Left_Arm_B02'],
    [12,8,'Right_Foot_B01'],
    [13,9,'Left_Foot_B01'],
    [14,10,'Left_Turret'],
    [20,12,'Right_Exhaust'],
    [21,13,'Left_Exhaust'],
    [22,14,'Left_Turret_Muzzle'],
  ]],
  ['uel0001', [
    [2,0,'Right_Leg_B01'],
    [3,0,'Left_Leg_B01'],
    [5,1,'Left_Arm_B01'],
    [8,2,'Right_Leg_B02'],
    [9,3,'Left_Leg_B02'],
    [10,5,'Left_Arm_B02'],
    [13,8,'Right_Foot'],
    [14,9,'Left_Foot'],
    [15,10,'Left_Arm_Barrel'],
    [20,5,'AttachSpecial02'],
    [21,6,'AttachSpecial01'],
    [23,13,'Left_Footfall01'],
    [24,14,'Left_Footfall'],
    [25,15,'Left_Arm_Muzzle'],
  ]],
  ['xsl0001', [
    [2,1,'Left_Leg_B01'],
    [4,1,'Right_Leg_B01'],
    [5,2,'Left_Leg_B02'],
    [7,3,'Left_Arm_B01'],
    [9,4,'Right_Leg_B02'],
    [10,5,'Left_Leg_B03'],
    [11,7,'Left_Arm_B02'],
    [13,9,'Right_Leg_B03'],
    [14,10,'Left_Ankle'],
    [17,13,'Right_Ankle'],
    [20,11,'Left_Turret_Muzzle'],
    [22,14,'Left_Foot'],
    [24,17,'Right_Foot'],
  ]],
])

const passengerSockets = new Map([
  ['xel0306',[10,0]], ['xrl0305',[15,0]], ['xsl0303',[12,0]],
  ['ual0303',[16,0]], ['url0301',[30,0]], ['url0303',[18,0]],
  ['xal0305',[16,0]], ['xsl0104',[12,1]], ['xsl0202',[12,2]],
  ['uel0303',[22,0]], ['xsl0301',[12,2]], ['xsl0304',[12,1]],
  ['ual0001',[19,0]], ['uel0001',[19,0]], ['url0001',[18,0]], ['xsl0001',[18,3]],
])

const waterParents = new Map([
  ['uab1102',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['uab1103',[-1,0,0,0,0,0,0,0,0,0,0]],
  ['uab1104',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['uab1105',[-1,0,0]],
  ['uab1106',[-1,0]],
  ['uab1201',[-1,0]],
  ['uab1302',[-1,0,0,0,0,0,0,0,0,0,0]],
  ['uab1303',[-1,0,0,0,0]],
  ['uab2104',[-1,0,0,1,3]],
  ['uab2204',[-1,0,0,0,0,0,0,1,0,0,7,10,0,0,11,14,14,14,15]],
  ['uab2301',[-1,0,0,0,0,0,0,3,0,7,9,0,10,0,12]],
  ['uab2304',[-1,0,0,0,0,0,0,0,1,8,0,0,0,9,9]],
  ['uab3101',[-1,0,0,0,0,0]],
  ['uab3104',[-1,0,0,0,0,0]],
  ['uab4201',[-1,0,0,0,1,0,0]],
  ['uab4203',[-1,0,0,0,0,0,0,0,0,0,0]],
  ['uab4302',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['uab5101',[-1]],
  ['ual0104',[-1,0,1,0,0,0,2]],
  ['ual0111',[-1,0,0,0,0,0,0,0,7,0]],
  ['ual0205',[-1,0,0,1,0,1,0,0,2,5,8,0,0,9,10,0,10]],
  ['ual0304',[-1,0,1,0,0,0,2]],
  ['ueb1102',[-1,0,0,0,0,0]],
  ['ueb1103',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb1201',[-1]],
  ['ueb1202',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb1302',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb1303',[-1,0]],
  ['ueb2204',[-1,0,0,1,3,3,4,5]],
  ['ueb2304',[-1,0,0,1,3,3,3,3,3,3]],
  ['ueb3101',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb3104',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb3201',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['ueb4201',[-1,0,0,1,3,4]],
  ['ueb4203',[-1,0]],
  ['ueb4302',[-1,0,0,0,0]],
  ['ueb5101',[-1]],
  ['urb0304',[-1,0,0,0,0,0,2,2,0,0,3,3,0,0,4,4,0,0,0,0,0,0,0,0,0,6,7,10,11,14,15]],
  ['urb1101',[-1]],
  ['urb1102',[-1,0,0,0,0]],
  ['urb1103',[-1,0,0,0,0,0,0,0,0,0]],
  ['urb1201',[-1,0,0]],
  ['urb1202',[-1,0,0,0,0,0,0,0,0,0]],
  ['urb1302',[-1,0,0,0,0,0,0,0,0,0]],
  ['urb1303',[-1,0]],
  ['urb2104',[-1,0,0,1,3,4,4]],
  ['urb2204',[-1,0,0,1,3,3,4,4,5,5]],
  ['urb2301',[-1,0,0,1,3,3,3,4,5,6]],
  ['urb2304',[-1,0,0,1,3,3,3,3,3,3,3,3]],
  ['urb3104',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['urb4201',[-1,0,0,1]],
  ['urb4203',[-1,0]],
  ['urb4302',[-1,0,0,0,0,0]],
  ['urb5101',[-1]],
  ['url0111',[-1,0,1,0,0,0,0]],
  ['url0205',[-1,0,1,0,0,0,2,2,2,2]],
  ['url0303',[-1,0,0,0,1,1,1,2,3,4,5,6,7,8,9,10,12,13,0,11,12,0,14,15]],
  ['url0306',[-1,0,0,0,0,0,0,0,0,0,0,0]],
  ['xeb0104',[-1,0,1,1,1,1,1]],
  ['xeb0204',[-1,0,1,1,1,1,1]],
  ['xel0209',[-1,0,0,0,0,0,0,2,0,0,0,0,0,7,0]],
  ['xrb0304',[-1,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['xrb3301',[-1,0,0,0,0,0]],
  ['xrl0002',[-1,0,0,0]],
  ['xrl0003',[-1,0,0,0]],
  ['xrl0004',[-1,0,0,0]],
  ['xrl0005',[-1,0,0,0]],
  ['xrl0302',[-1,0,1,1,1,1,2,3,4,5,0]],
  ['xrl0305',[-1,0,1,1,1,1,1,3,4,5,6,7,8,9,10,0,2,2,2]],
  ['xsb0304',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['xsb1101',[-1,0]],
  ['xsb1102',[-1,0,0,0,0,0,0,0,0,0]],
  ['xsb1103',[-1,0]],
  ['xsb1104',[-1,0]],
  ['xsb1105',[-1,0,0,0]],
  ['xsb1106',[-1,0,0,0,0]],
  ['xsb1201',[-1,0]],
  ['xsb1202',[-1,0,0]],
  ['xsb1301',[-1,0,0,0,0]],
  ['xsb1302',[-1,0,0,0]],
  ['xsb1303',[-1,0,0,0]],
  ['xsb2101',[-1,0,0,1,3,3]],
  ['xsb2104',[-1,0,0,1,3,3,3]],
  ['xsb2204',[-1,0,0,1,3,3,3]],
  ['xsb2301',[-1,0,1,1,3]],
  ['xsb2304',[-1,0,1,1,0,2,2]],
  ['xsb3101',[-1,0,0]],
  ['xsb3104',[-1,0,0,0,0,0,0,0,0]],
  ['xsb3201',[-1,0,0,0,0,0]],
  ['xsb4201',[-1,0,1,1,2]],
  ['xsb4203',[-1,0,0]],
  ['xsb4302',[-1,0,0,0,0,0,0,0,7]],
  ['xsb5101',[-1,0,0,0,0,0]],
  ['xsl0303',[-1,0,0,0,1,2,3,5,0,0,0,0,0,4,6,7]],
  ['uab0304',[-1,0,0,0,0,0,0,0,0,0]],
  ['uab1101',[-1,0]],
  ['ueb1101',[-1,0,0,0,0,0,0,1]],
  ['ueb1104',[-1,0,0,1]],
  ['urb1104',[-1,0]],
  ['urb1301',[-1,...Array(40).fill(0)]],
  ['xsa0302',[-1,0,0,0]],
  ['urb3202',[-1,...Array(14).fill(0),1,...Array(9).fill(0)]],
  ['urb3201',[-1,0,0,1,0,0,0,0,3,0,0,0]],
  ['drl0204',[-1,0,1,1,1,1,1,1,2,3,4,5,6,7,8,9,10,11,12,7,13,13,13]],
  ['uaa0302',[-1,0,0]],
  ['ual0103',[-1,0,1,0,2,2,2]],
  ['ual0106',[-1,0,0,0,1,3,4,5,0,2,2]],
  ['ual0201',[-1,0,1,0,0,0,2]],
  ['ual0202',[-1,0,0,0,0,0,0,0,0,0,6,7,8]],
  ['ual0208',[-1,0,0,0,0,0,0,0,3]],
  ['ual0309',[-1,0,0,0,0,0,0,0,0,4]],
  ['uea0104',[-1,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,5,6,7,8,9,10,25,26,27,28,29,30,2,2,2,3,3,3,3,3,3,11,12,13,14,15,16,17,18,19,20,21,22,23,24,31,31,34,35,36,39,39,40,41,42]],
  ['uea0203',[-1,0,0,0,0,1,1,2,2]],
  ['uea0302',[-1,0,0,0,0,0]],
  ['uea0304',[-1,0,0,0,0,0,2,0,2,2,4,5,6,6,6,6]],
  ['ueb4202',[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  ['uel0106',[-1,0,0,0,1,1,1,2,3,5,6,7,8,0,1,1,2,9,10]],
  ['uel0111',[-1,0,1,1,0,0,0,1]],
  ['uel0303',[-1,0,0,0,1,1,2,2,3,3,4,6,8,9,10,10,11,11,12,13,18,19,0,14,16,20,21]],
  ['uel0304',[-1,0,0,0,1,2,3,0,0,0,6]],
  ['uel0307',[-1,0,1,1,1,1,0,0,0,0]],
  ['uel0309',[-1,0,0,0,3,4,5,0,0,0,0,1,2,6,6,6]],
  ['ues0202',[-1,0,0,0,0,0,0,0,6,7,7,8,0,0,0,0,0,0,0,0,0,0,0,0,5,5,5,5,9]],
  ['ues0302',[-1,0,0,1,1,1,1,1,2,2,2,2,2,2,3,3,3,4,4,4,5,6,8,8,8,10,11,12,13,14,15,16,17,18,19,22,23,24,1,1,2,2,2,2,20,20,21,21,25,25,26,26,27,28]],
  ['ura0104',[-1,0,0,0,0,0,0,3,3,4,4,5,5,5,5,5,5,5,6,6,6,6,6,6,6,17,18,19,20,21,22,23,24,26,27,28,29,30,31,1,2,6,6,6,6,6,6,7,8,9,10,11,12,13,14,15,16,25,32]],
  ['ura0203',[-1,0,0,0,1,1]],
  ['url0101',[-1,0,0,0,0,0,0,0,1,2,3,4,5,6,7,7]],
  ['url0104',[-1,0,0,1,0,2,2,3]],
  ['url0106',[-1,0,0,0,1,2,3,4,5,6]],
  ['xal0305',[-1,0,1,1,1,1,1,2,3,4,5,6,8,9,10,11,0,7]],
  ['xel0306',[-1,0,0,0,0,0,0,0,4,4,0,4,4,4]],
  ['xes0205',[-1,0,0]],
  ['xsa0104',[-1,0,0,0,0,2,3,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,5,5,6,6,7]],
  ['xsb3202',[-1,0,0,0,0,0]],
  ['xsl0101',[-1,0,1,1,1,2,3,0,4,5,6]],
  ['xsl0104',[-1,0,1,1,1,1,1,2,3,4,5,6,1,7,7,8,9,10,11]],
  ['xsl0202',[-1,0,1,1,1,2,2,2,3,4,8,9,2,5,6,10,11]],
  ['xsl0309',[-1,0,0,1,2,0,3,3,4]],
])

const movementSelectors = new Map([
  ['uel0001', [
    [18,'Right_Upgrade',16],[28,'Right_Upgrade_Muzzle',18],
  ]],
  ['uel0301', [
    [20,'Cannon_Muzzle'],
  ]],
  ['url0001', [
    [8,'Chest_Left',2],[11,'Chest_Right',2],[19,'Turret_Muzzle_03',7],
  ]],
  ['url0101', [
    [1,'Front_Right_Leg_B01'],[2,'Middle_Right_Leg_B01'],[3,'Back_Right_Leg_B01'],
    [4,'Front_Left_Leg_B01'],[5,'Middle_Left_Leg_B01'],[6,'Back_Left_Leg_B01'],
    [8,'Front_Right_Leg_B02'],[9,'Middle_Right_Leg_B02'],[10,'Back_Right_Leg_B02'],
    [11,'Front_Left_Leg_B02'],[12,'Middle_Left_Leg_B02'],[13,'Back_Left_Leg_B02'],
  ]],
  ['url0301', [
    [1,'Right_Thigh'],[2,'Left_Thigh'],[4,'Right_Knee'],
    [5,'Left_Knee'],[14,'Right_Leg'],[15,'Left_Leg'],
    [19,'Right_Foot01'],[21,'Left_Foot01'],
  ]],
  ['xsl0001', [
    [15,'Left_Upgrade',11],[23,'Left_Upgrade_Muzzle',15],
  ]],
  ['xsl0101', [
    [9,'GroundKickup01'],[10,'GroundKickup02'],
  ]],
  ['xsl0104', [
    [3,'Leg_Upper_04'],[4,'Leg_Upper_03'],[5,'Leg_Upper_02'],
    [6,'Leg_Upper_01'],[8,'Leg_Lower_04'],[9,'Leg_Lower_03'],
    [10,'Leg_Lower_02'],[11,'Leg_Lower_01'],[15,'Leg_Foot_04'],
    [16,'Leg_Foot_03'],[17,'Leg_Foot_02'],[18,'Leg_Foot_01'],
  ]],
  ['xsl0301', [
    [16,'Left_Exhaust'],[17,'Right_Exhaust'],
  ]],
  ['xsl0303', [
    [8,'Exhaust_Right'],[9,'Exhaust_Left'],
  ]],
])

// T375 uses complete, coupled parent and selector sequences. Earlier
// layouts remain independently verifiable, including anonymous slots.
const navalLayouts = new Map([
  ['uab3202',[[-1,0,0,0,0,0,0,1,1,2,2,3,3,4,4,5],['UAB3202','Pivot1','Pivot2','Pivot3','Pivot4','Pivot5','Probe','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Tower_02']]],
  ['ual0401',[[-1,0,0,0,1,2,2,2,2,2,3,4,6,9,10,2,2,2,5,11,12,12,13,13,14],['UAL0401','Left_Leg_B01','Torso','Right_Leg_B01','Left_Leg_B02','Head','Left_Arm_B01','Lug7','Lug8','Right_Arm_B01','Right_Leg_B02','Left_Foot','Left_Arm_B02','Right_Arm_B02','Right_Foot','AttachSpecial02','AttachSpecial01','Projectile01','Head_Muzzle','Left_Footfall','Left_Arm_Muzzle01','Left_Arm_Muzzle02','Right_Arm_Muzzle01','Right_Arm_Muzzle02','Right_Footfall']]],
  ['uas0305',[[-1,0,0,0,0,0,0,1,1,2,2,3,3,4,4,5,0],['UAS0305','Lug1','Lug2','Lug3','Lug4','Tower_01','Probe','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Lug15','Muzzle_01']]],
  ['urb3102',[[-1,0,0,0,0,0,0,0,0,0,0,0,0,1,11,11,11,13,17,0,0,0,14,15,16,18],['URB3102','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Lug15','Lug16','Lug17','Lug18','Lug19','Lug20','Lug21','Lug22','Lug23','Lug24','Light07']]],
  ['urb3104',[[-1,0,0,1,1,1,1,1,3,4,5,1],['URB3104','Spinner','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Dish01','Dish02','Dish03','Light']]],
  ['urb3201',[[-1,0,0,1,1,1,1,1,3,4,5,1],['URB3201','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Dish01','Dish02','Dish03','Light']]],
  ['urb3202',[[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,15,16,0,0,0,12,13,14,17],['URB3202','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Deck02','Lug16','Lug17','Lug18','Lug19','Lug20','Lug21','Lug22','Lug23','Lug24']]],
  ['urs0305',[[-1,0,0,0,0,0,0,0,0,0,0,0,0,1,11,11,11,13,17,0,0,0,14,15,16,18],['URS0305','Lug1','Plunger','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Lug15','Lug16','Lug17','Lug18','Lug19','Lug20','Lug21','Lug22','Lug23','Lug24','Lug25']]],
  ['xsb3102',[[-1,0,0,0,0,0],['XSB3102','Lug1','Lug2','Lug3','Lug4','Lug5']]],
  ['xss0304',[[-1,0,0,0,3,4,0,0,0,0,0,1,2,4,4],['XSS0304','Right_Turret_Barrel','Left_Turret_Barrel','Front_Turret','Front_Turret_Barrel01','Lug5','Projectile01','Projectile02','Projectile03','Exhaust01','Exhaust02','Right_Turret_Muzzle','Left_Turret_Muzzle','Front_Turret_Muzzle01','Front_Turret_Muzzle02']]],
  ['xac0101',[[-1,0,0],['XAC0101','Lug1','Lug2']]],
  ['uab4301',[[-1,0,0],['UAB4301','Pod','Orb']]],
])

// T388 retains the whole ordered selector and parent sequence as one layout.
const productionLayouts = new Map([
  ['uab1103',[[-1,0,0,0,0,0,0,1,1,1,1],['UAB1103','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10']]],
  ['uab3101',[[-1,0,0,0,0,3],['UAB3101','Lug1','Lug2','B01','Floatation','Light']]],
  ['uab3102',[[-1,0,0,0,0,0,0,1,1,2,2,3,3,4,4,5],['UAB3102','Lug1','Lug2','Lug3','Lug4','Lug5','Probe','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Tower_02']]],
  ['uab3104',[[-1,0,0,0,0,1],['UAB3104','B01','B03','B02','Floatation','Light']]],
  ['ual0301',[[-1,0,0,0,1,2,3,3,3,4,5,6,7,11,12,0,3,8,13,14],['UAL0301','Lug1','Lug2','Torso','Lug4','Lug5','Arm_Right_B01','Arm_Left_B01','Turbine','Leg_Left_B03','Leg_Right_B03','Arm_Right_B02','Arm_Left_B02','Arm_Right_B03','Arm_Left_B03','AttachPoint','Lug16','Lug17','Arm_Right_Build','Arm_Left_Muzzle']]],
  ['ueb0304',[[-1,0,0,0,0,0,0],['UEB0304','Floatation','Left_Gate_FX','Right_Gate_FX','Attachpoint01','Attachpoint02','Attachpoint03']]],
  ['ueb1103',[[-1,0,1,1,1,1,4,4,5,5,6,8],['UEB1103','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['ueb1202',[[-1,0,1,1,1,1,4,4,5,5,6,8],['UEB1202','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['ueb3101',[[-1,0,0,1,2,2,2,2,3,3,3,3,3,2],['UEB3101','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Light']]],
  ['ueb3104',[[-1,0,0,1,2,2,2,2,3,3,3,3,3,2],['UEB3104','Lug1','Upper_Array','Lower_Array_Detail','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Light']]],
  ['ueb3201',[[-1,0,0,1,2,2,2,2,3,3,3,3,3,2],['UEB3201','Lug1','Upper_Array','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Light']]],
  ['ueb4202',[[-1,0,0,2,2,2,3,4,5,6,6,7,7,8,8],['UEB4202','B01','Spinner','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14']]],
  ['ueb4301',[[-1,0,0,2,2,2,3,4,5,6,6,7,7,8,8],['UEB4301','B01','Spinner','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14']]],
  ['uel0301',[[-1,0,0,0,1,2,3,3,3,3,3,4,5,6,7,13,14,15,0,3,8,10,10,16,17],['UEL0301','Lug1','Lug2','Torso','Lug4','Lug5','Arm_Left_B01','Arm_Right_B01','SAM','Head','Jetpack','Leg_Left_B03','Leg_Right_B03','Arm_Left_B02','Arm_Right_B02','Arm_Left_Barrel01','Arm_Right_B03','Arm_Left_Barrel02','AttachPoint','AttachSpecial01','Cannon_Muzzle','Lug21','Lug22','Arm_Right_Build','Arm_Left_Muzzle']]],
  ['urb0304',[[-1,0,0,0,0,1,2,2,2,2,3,3,3,3,4,4,4,4,0,0,0,0,0,0,0,6,7,10,11,14,15],['URB0304','Lug1','Lug2','Lug3','Lug4','Floatation','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14','Lug15','Lug16','Lug17','Attachpoint','Target_01','Target_02','Target_03','Target_04','Target_05','Target_06','Gate01_Right_FX','Gate01_Left_FX','Gate02_Right_FX','Gate02_Left_FX','Gate03_Right_FX','Gate03_Left_FX']]],
  ['urb1103',[[-1,0,1,1,2,2,2,3,3,3],['URB1103','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9']]],
  ['urb1202',[[-1,0,1,1,2,2,2,3,3,3],['URB1202','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9']]],
  ['urb4202',[[-1,0,0,0,0,2,2,2,2,6,7,8],['URB4202','Lug1','Shaft','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['urb4204',[[-1,0,0,0,0,2,2,2,2,6,7,8],['URB4204','Lug1','Shaft','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['urb4205',[[-1,0,0,0,0,2,2,2,2,6,7,8],['URB4205','Lug1','Shaft','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['urb4206',[[-1,0,0,0,0,2,2,2,2,6,7,8],['URB4206','Lug1','Shaft','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['urb4207',[[-1,0,0,0,0,2,2,2,2,6,7,8],['URB4207','Lug1','Shaft','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','Lug11']]],
  ['url0301',[[-1,0,0,0,1,2,3,3,3,3,3,3,3,3,4,5,10,11,12,14,14,15,15,16,16,17,18,25,26,27,0,6,6,6,7,7,8,8,23,24,28,29],['URL0301','Right_Thigh','Left_Thigh','Torso','Right_Knee','Left_Knee','Torpedo','Turbine','Rez_Protocol','Power_Pack','AA_Gun','Right_Shoulder','Left_Shoulder','Head','Right_Leg','Left_Leg','Turret','Right_Arm01','Left_Arm02','Right_Foot01','Right_Foot02','Left_Foot01','Left_Foot02','Barrel01','Barrel02','Right_Arm02','Left_Elbow','Right_Elbow','Engineering_Arm','Pulse_Laser','AttachPoint','Lug31','Lug32','Lug33','Lug34','Lug35','Lug36','Lug37','Muzzle02','Muzzle01','Build','Laser']]],
  ['xea0306',[[-1,0,0,0,0,0,4,4,4,5,5,6,6,7,8,8,9,9,10,10,12,13,17,18,19,19,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,11,14,15,16,20,20,20,20,20,20,21,21,21,21,21,21,22,22,22,22,22,22,23,23,23,23,23,23,24,25],['XEA0306','Lug1','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Lug9','Lug10','BackLeft_Engine','AA_Turret02','AA_Turret01','PlasmaGun01','FrontLeft_Engine','BackRight_Engine','AA_Turret03','AA_Turret04','Lug19','AA_Turret02_Barrel02','AA_Turret01_Barrel01','AA_Turret03_Barrel03','AA_Turret04_Barrel04','FrontRight_Engine','PlasmaGun02','Attachpoint_Small28','Attachpoint_Small27','Attachpoint_Small26','Attachpoint_Small25','Attachpoint_Small24','Attachpoint_Small23','Attachpoint_Small22','Attachpoint_Small21','Attachpoint_Small20','Attachpoint_Small19','Attachpoint_Small18','Attachpoint_Small17','Attachpoint_Small16','Attachpoint_Small15','Attachpoint_Small14','Attachpoint_Small13','Attachpoint_Small12','Attachpoint_Small11','Attachpoint_Small10','Attachpoint_Small09','Attachpoint_Small08','Attachpoint_Small07','Attachpoint_Small06','Attachpoint_Small05','Attachpoint_Small04','Attachpoint_Small03','Attachpoint_Small02','Attachpoint_Small01','Attachpoint_Med24','Attachpoint_Med23','Attachpoint_Med22','Attachpoint_Med21','Attachpoint_Med20','Attachpoint_Med19','Attachpoint_Med18','Attachpoint_Med17','Attachpoint_Med16','Attachpoint_Med15','Attachpoint_Med14','Attachpoint_Med13','Attachpoint_Med12','Attachpoint_Med11','Attachpoint_Med10','Attachpoint_Med09','Attachpoint_Med08','Attachpoint_Med07','Attachpoint_Med06','Attachpoint_Med05','Attachpoint_Med04','Attachpoint_Med03','Attachpoint_Med02','Attachpoint_Med01','Attachpoint_Lrg12','Attachpoint_Lrg11','Attachpoint_Lrg10','Attachpoint_Lrg09','Attachpoint_Lrg08','Attachpoint_Lrg07','Attachpoint_Lrg06','Attachpoint_Lrg05','Attachpoint_Lrg04','Attachpoint_Lrg03','Attachpoint_Lrg02','Attachpoint_Lrg01','BackLeft_Engine_Exhaust','PlasmaGun01_Muzzle','FrontLeft_Engine_Exhaust','BackRight_Engine_Exhaust','AA_Turret02_Muzzle01','AA_Turret02_Muzzle02','AA_Turret02_Muzzle03','AA_Turret02_Muzzle04','AA_Turret02_Muzzle05','AA_Turret02_Muzzle06','AA_Turret01_Muzzle02','AA_Turret01_Muzzle05','AA_Turret01_Muzzle04','AA_Turret01_Muzzle06','AA_Turret01_Muzzle01','AA_Turret01_Muzzle03','AA_Turret03_Muzzle06','AA_Turret03_Muzzle04','AA_Turret03_Muzzle03','AA_Turret03_Muzzle05','AA_Turret03_Muzzle02','AA_Turret03_Muzzle01','AA_Turret04_Muzzle01','AA_Turret04_Muzzle02','AA_Turret04_Muzzle03','AA_Turret04_Muzzle04','AA_Turret04_Muzzle05','AA_Turret04_Muzzle06','FrontRight_Engine_Exhaust','PlasmaGun02_Muzzle']]],
  ['xrb0304',[[-1,0,0,0,1,1,2,2,3,3,5,7,8],['xrb0304','Lug1','Lug2','TurretT3','Lug4','Lug5','Lug6','Lug7','B03','Door3_B03','Attachpoint01','Attachpoint02','Attachpoint03']]],
  ['xsb3101',[[-1,0,1],['XSB3101','Array','Lug2']]],
  ['xsb3104',[[-1,0,0,0,1,1,2,3,3],['XSB3104','Array02','Array01','Array03','Orb','Lug5','Lug6','Orb02','Lug8']]],
  ['xsb3201',[[-1,0,0,1,2,2],['XSB3201','Array01','Array02','Lug3','Orb','Lug5']]],
  ['xsb4202',[[-1,0],['XSB4202','Orb']]],
  ['xsb4301',[[-1,0],['XSB4301','Orb']]],
  ['xac2101',[[-1,0,0,0,0],['XAC2101','Lug1','Lug2','Lug3','Lug4']]],
])

// The two beam layouts have different scales and identical slot order.
const beamEnds = [6,1,3,5,2,7,4,8,11,10,9,14,13,12].map(i=>'Energy_Beam_'+String(i).padStart(2,'0'))
const structureEnds = new Map([
  ['uac1101',beamEnds],
  ['xsc1101',beamEnds],
  ['uec1501',['Left02','Left04','Right02','Right03','Left01','Left03','Right01','Right04',
    'Left_05','Right05','Right06'].map(side=>'Smoke_'+side)],
  ['urc1501',['Left01','Left02','Left03','Right01','Left04','Right03','Right04','Left05',
    'Right05','Center01','Center02','Right02'].map(side=>'Smoke_'+side)]
])

// T473. The solitary roots and the flat hierarchies below are the only
// additional compound frames. All unnamed children keep their numbered links.
const landSingles = [
  'uab5103','uac1201','uac1301','uac1501','uac1902','uec1101','uec1201','uec1301',
  'urb5103','urc1101','urc1201','urc1301','urc1302','urc1901','urc1902','xac1101',
  'xec1301','xec1401','xec1501','xsc1401','xsc9002',
  ...[['uec19',7],['xec80',20],['xec90',11],['xrc80',20],['xrc81',20],['xsc80',20]]
    .flatMap(([prefix,n])=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0')))
]
const landEnds = new Map([
  ...landSingles.map(id=>[id,[]]),
  ['uec0001',4],['urc0001',2],['uxb0000',30],['xab1401',['Orb']],
  ['xrc1101',7],['xrc1502',structureEnds.get('urc1501')],['xrc2201',9],
  ['xsc0001',2],['xsc1201',1],['xsc1301',1],['xsc1501',1],['xsc1901',18],['xsc2201',6]
].map(([id,links])=>[id,Array.isArray(links) ? links : Array.from({length:links},(_,i)=>'Lug'+(i+1))]))
landEnds.get('xrc1101')[0]='Jammer'
landEnds.get('xrc2201')[5]='TargetBone01'
landEnds.get('xrc2201')[8]='TargetBone03'
landEnds.get('xsc1901').splice(11,7,...[3,4,5,6,7,1,2].map(n=>'FX_0'+n))
const landProps = new Set(['uef_condo01','uef_power01','uef_warehouse01'])

// T486. Keep the existing flat layouts available to the earlier editions.
const hydroLayout=new Map([
  ['uab1102',[[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,13,13,13,13,13,14,15,16,17,18,19,24,24,24],
    Array.from({length:28},(_,i)=>i===0?'UAB1102':i===14?'Extension02':'Lug'+i)]]
])

const extractorLayouts=new Map([
  ['uab1302',[-1,0,0,0,0,0,0,1,1,1,1]],
  ['ueb1302',[-1,0,1,1,1,1,4,4,5,5,6,8]],
  ['urb1302',[-1,0,1,1,2,2,2,3,3,3]],
  ['xsb1302',[-1,0,0,0]]
].map(([id,path])=>[id,[path,path.map((_,i)=>i?'Lug'+i:id.toUpperCase())]]))

const powerLayouts=new Map([
  ['uab1303',[[-1,0,1,1,1],['UAB1303','B04','B01','B02','B03']]],
  ['ueb1101',[[-1,0,0,2,2,2,2,1],['UEB1101','B01','B02','B03','B06','B04','B05','Exhaust01']]],
])

const staticRiderLayouts=new Map([
  ['url0111',[[-1,0,1,0,0,0,2],['URL0111','Launcher','Missile','Exhaust_Left','Exhaust_Right','AttachPoint','Lug6']]]
])

const structureDamageLayouts=new Map([
  ['uab1104',[[-1,0,0,0,0,0,0,0,1,1,1,1,1,1,1],['UAB1104','Axis','Lug2','Lug3','Lug4','Lug5','Lug6','Lug7','Ring','Lug9','Lug10','Lug11','Lug12','Lug13','Lug14']]],
  ['uab2204',[[-1,0,0,0,0,0,0,1,1,0,7,10,11,11,11,14,14,14,15],['UAB2204','Turret','Lug2','Lug3','Lug4','Lug5','Floatation','B01','Lug8','Lug9','B02','B03','Lug12','Lug13','Barrel_Right','Barrel_Left','Turret_Right_Muzzle','WepFocus','Turret_Left_Muzzle']]],
])

const mobileDamageLayouts=new Map([
  ['ual0205',[[-1,0,0,1,1,1,2,2,2,5,8,0,9,9,10,10,10],['UAL0205','Fuselage_L','Fuselage_R','Lug3','Lug4','Platform_L','Lug6','Lug7','Platform_R','Barrel_L','Barrel_R','AttachPoint','Lug12','Muzzle_L01','WepFocus','Lug15','Muzzle_R01']]],
  ['xsl0401',[[-1,0,1,1,1,1,1,1,1,3,4,5,6,9,10,11,11,12,12,13,14,16,17,17,18,15,17,19,20,21,24],['XSL0401','pelvis','Torso','Right_Leg_B01','Left_Leg_B17','Chest_B01','Chest_B03','Lug7','Head','Right_Leg_B02','Left_Leg_B14','Left_Arm_B10','Right_Arm_B07','Right_Leg_B03','Left_Leg_B15','Left_Arm_B07','Left_AA_Turret03','Right_Arm_B03','Right_AA_Turret02','Right_Ankle','Left_Ankle','Left_AA_Barrel03','Top_Claw','Bottom_Claw','Right_AA_Barrel02','LeftHand_Muzzle','RightHand_Muzzle','Right_Foot','Left_Foot','Left_AA_Muzzle','Right_AA_Muzzle']]],
  ['url0401',[[-1,0,0,1,2,2,5,5,5,5,5,5,6,7,8,9,10,11,12,13,14,15,16,17,0,0,0,0,4,18,19,20,21,22,23],['URL0401','Lug1','Turret_Aim','Lug3','Turret_Aim_Barrel','Turret_Fake','Turret_Barrel_D_B01','Turret_Barrel_E_B01','Turret_Barrel_F_B01','Turret_Barrel_B_B01','Turret_Barrel_C_B01','Turret_Barrel_A_B01','Turret_Barrel_D_B02','Turret_Barrel_E_B02','Turret_Barrel_F_B02','Turret_Barrel_B_B02','Turret_Barrel_C_B02','Turret_Barrel_A_B02','Turret_Barrel_D_B03','Turret_Barrel_E_B03','Turret_Barrel_F_B03','Turret_Barrel_B_B03','Turret_Barrel_C_B03','Turret_Barrel_A_B03','Exhaust_Right','Exhaust_Left','Exhaust_Right_Front','Exhaust_Left_Front','Turret_Aim_Barrel_Muzzle','Lug29','Lug30','Lug31','Lug32','Lug33','Lug34']]],
])

const openerDamageLayouts=new Map([
  ['uab2301',[[-1,0,0,0,0,0,0,3,3,7,9,10,10,10,12],['UAB2301','Floatation','Lug2','Turret','Lug4','Lug5','Lug6','Turret_Pivot','Lug8','Turret_Barrel','Turret_Barrel_Recoil','Lug11','Barrel','Lug13','Turret_Muzzle']]],
  ['uab2303',[[-1,0,0,0,1,4,5,6,6,8,8,6],['UAB2303','Turret','Lug2','Lug3','B01','B02','Turret_Barrel','Turret_Recoil','Lug8','Lug9','Lug10','Turret_Muzzle']]],
  ['uab2304',[[-1,0,0,1,1,1,1,1,1,8,9,9,9,9,9],['UAB2304','Turret','Floatation','Lug3','Lug4','Lug5','Lug6','Lug7','B05','Turret_Barrel','Lug10','Lug11','Lug12','Turret_Muzzle02','Turret_Muzzle01']]],
  ['xsb2302',[[-1,0,1,1,1,2,2,2,2,2],['XSB2302','Turret','Turret_B01','Lug3','Lug4','Lug5','Lug6','Lug7','Lug8','Turret_Muzzle']]],
  ['xsb2303',[[-1,0,1,2,2,2,2],['XSB2303','Turret','Turret_Recoil','Lug3','Lug4','Lug5','Turret_Muzzle']]],
  ['xsb2304',[[-1,0,1,1,2,2,2],['XSB2304','Turret','Turret_Barrel','Light','Lug4','Muzzle01','Muzzle02']]],
])

function linkedLayout({ path, detail, joints, scale }) {
  const root = joints[0][0]
  const gun = path==='/units/uxl0021/uxl0021_lod0.scm' && Array.isArray(joints[0][3])
  const beam = path==='/units/xsl0402/xsl0402_lod0.scm' && Array.isArray(joints[0][3])
  const id = gun ? 'uxl0021' : root === 'XSB3102' && path==='/units/xsb3202/xsb3202_lod0.scm' ? 'xsb3202'
    : root === 'DAL311' ? 'dal0310' : root === 'xsb4202' ? 'xsb4201' : root.toLowerCase()
  if (id === 'uaa0310' && joints[4]?.[0] === 'Lug4' && joints[14]?.[1] === 4) return false
  const oldPod = id === 'uel0301' && joints[17]?.[0] === 'Lug17'
  const measuredLayout = [productionLayouts,navalLayouts,extractorLayouts,hydroLayout,staticRiderLayouts,powerLayouts,structureDamageLayouts,mobileDamageLayouts,openerDamageLayouts].map(rows=>rows.get(id)).find(row=>
    row && row[0].length===joints.length &&
    row[0].every((parent,i)=>parent===joints[i][1] && row[1][i]===joints[i][0]))
  const prior = waterParents.get(id)
  const raisedRing = id==='uab1104' && joints[8]?.[1]===1
  if (raisedRing) check(joints[1]?.[0]==='Axis' && joints[8][0]==='Ring', 'Invalid target selector')
  const cargoSlot = id==='url0303' && joints[21]?.[1]===13
  if (cargoSlot) check(joints[21][0]==='Lug21' && joints[20]?.[1]===12, 'Invalid transport loss layout')
  const measured = raisedRing ? prior.with(8,1) : cargoSlot ? prior.with(21,13) : prior
  const corrected = measured && measured.every((p,i)=>joints[i]?.[1]===p)
  const prop=landProps.has(id)
  const endpoints = prop ? [] : structureEnds.get(id) ?? landEnds.get(id)
  const parents = endpoints ? [-1,...Array(endpoints.length).fill(0)]
    : gun ? [-1,0,1,2] : beam ? [-1,...Array(15).fill(0)]
    : measuredLayout ? measuredLayout[0] : corrected ? measured : oldPod ? [-1,0,0,0,1,2,0,0,0,0,3,4,5,0,0,3,3,0,0,3,0,0,0,16,15]
    : id === 'xel0209' && joints[6]?.[0] === 'Arm02' && joints[6][1] === 0 &&
      joints[8]?.[0] === 'Lug8' && joints[8][1] === 6 && joints[14]?.[0] === 'Arm_Muzzle' && joints[14][1] === 8 &&
      joints[11]?.[0] === 'Dust02' && joints[12]?.[0] === 'Dust01'
    ? [-1,0,0,0,0,0,0,2,6,0,0,3,4,7,8]
    : id === 'xel0209' && joints[11]?.[1] === 3 && joints[11][0] === 'Dust02' && joints[12]?.[0] === 'Dust01'
    ? [-1,0,0,0,0,0,0,2,0,0,0,3,4,7,0]
    : id === 'ual0303' && joints[4]?.[1] === 0
    ? [-1,0,0,0,0,0,1,2,3,4,5,7,8,9,10,0,0,6]
    : id === 'uea0107' && joints[24]?.[0] === 'Attachpoint_Lrg_02'
    ? [-1,0,0,1,1,1,1,2,2,2,2,3,4,5,6,7,8,9,10,0,0,1,1,1,1,1,2,2,11,12,15,18]
    : id === 'ues0203' && joints[4]?.[1] === 0
    ? [-1,0,0,2,0,0,0,0,0,0,0,0,3]
    : id === 'xsa0104' && joints[41]?.[1] === 7
    ? [-1,0,0,0,0,2,3,4,...Array(29).fill(0),5,5,6,6,7]
    : id === 'ual0105' && joints[10]?.[1] === 1
    ? [-1,0,0,0,0,0,0,0,0,0,1]
    : id === 'uel0105' && joints[5]?.[1] === 4
    ? [-1,0,0,0,3,4,0,0,0,0,1,2,5]
    : id === 'url0105' && joints[8]?.[1] === 1
    ? [-1,0,0,0,0,0,0,0,1,2]
    : id === 'xsl0201' && joints[3]?.[1] === 2
    ? [-1,0,1,2,0,0,0,2]
    : id === 'xsa0107' && joints[15]?.[1] === 1
    ? [-1,...Array(14).fill(0),1]
    : id === 'ual0205' && joints[7]?.[1] === 2
    ? [-1,0,0,1,0,1,0,2,2,5,8,0,9,9,10,10,10]
    : id === 'xea3204' && joints[6]?.[1] === 3
    ? [-1,0,0,0,2,1,3,4]
    : id === 'xea3204' && joints[5]?.[1] === 1
    ? [-1,0,0,0,2,1,0,4]
    : linkedParents.get(id)
  if (!parents || !Array.isArray(joints[0][3])) return false
  const expectedRoot = gun ? 'UEL0103' : id === 'xsb3202' ? 'XSB3102' : id === 'dal0310' ? 'DAL311' : id === 'xsb4201' ? 'xsb4202'
    : ['xrb0304','xss0302','xrb2308','xsb2305','xsb2108'].includes(id) ? id : id.toUpperCase()
  const linkedPath = prop ? '/env/structures/props/'+id+'_lod0.scm' : '/units/'+id+'/'+id+'_lod0.scm'
  check(path === linkedPath && detail === 0 &&
    root === expectedRoot && joints.length === parents.length, 'Invalid linked model')
  if (id === 'url0101' || id === 'xrl0302') {
    const factor = id === 'url0101' ? .027 : .054
    check(vector(scale).every(v => v === 1/factor), 'Invalid walker scale')
  }
  let names = endpoints ? [root,...endpoints]
    : gun ? ['UEL0103','Turret','Turret_Barrel','Turret_Muzzle']
    : beam ? ['XSL0402','Outer_Tentaclebase',...Array.from({length:13},(_,i)=>'Lug'+(i+2)),'Muzzle']
    : oldPod ? undefined
    : id === 'xsa0104' && joints[41]?.[1] === 7
    ? { ...linkedSelectors.get(id),
        2:'Left_Turret',3:'Right_Turret',4:'Center_Turret',
        5:'Left_Turret_Barrel',6:'Right_Turret_Barrel',7:'Center_Turret_Barrel',
        37:'Left_Turret_Barrel_Muzzle01',38:'Left_Turret_Barrel_Muzzle02',
        39:'Right_Turret_Barrel_Muzzle01',40:'Right_Turret_Barrel_Muzzle02',
        41:'Center_Turret_Barrel_Muzzle' }
    : linkedSelectors.get(id)
  const [socket,socketParent] = passengerSockets.get(id) ?? []
  const supports = new Map()
  if (id==='url0401' && joints[12]?.[1]===6) {
    for (const [slot,parent] of [[3,1],[12,6],[13,7],[16,10],[17,11],[18,12],
      [19,13],[22,16],[23,17],[30,19],[33,22],[34,23]]) supports.set(slot,parent)
  }
  // T509 and T510 use the complete observed hierarchy or its predecessor.
  const aircraft = id==='xea0002' ? [[2,1],[8,1],[9,1],[10,2],[12,9],[13,10],[14,12],[15,3],[16,4]]
    : id==='daa0206' ? [[2,1],[3,1]]
    : id==='xsa0402' ? [[11,1]] : []
  if (aircraft.some(([slot])=>joints[slot][1]!==parents[slot])) {
    for (const [slot,parent] of aircraft) {
      check(joints[slot][1]===parent, 'Incomplete aircraft waterline hierarchy')
      supports.set(slot,parent)
    }
  }
  if (id === 'ura0401' && joints.slice(13,19).some(r=>r[1]!==0)) {
    for (let slot=13;slot<=18;slot++) {
      check(joints[slot][0]==='Lug'+slot && joints[slot][1]===slot-12, 'Invalid impact hierarchy')
      supports.set(slot,slot-12)
    }
  }
  if (id === 'url0306' && joints.some(([name,parent],i)=>i>0 && parent!==0)) {
    for (const [slot,parent] of [[2,1],[3,1],[4,1],[5,2],[6,3],[7,4],[11,1]]) {
      check(joints[slot][0]==='Lug'+slot && joints[slot][1]===parent, 'Invalid carried unit hierarchy')
      supports.set(slot,parent)
    }
  }
  const movement = movementSelectors.get(id)
  if (movement && movement.some(([i,label])=>joints[i][0]===label &&
      label!=='Right_Upgrade' && label!=='Left_Upgrade')) {
    names = {...names}
    for (const [i,label,parent] of movement) {
      names[i] = label
      if (parent!==undefined) supports.set(i,parent)
    }
  }
  // T499 commanders change each set of upgrade parents as one layout.
  const upgrades = id==='ual0001' ? [[16,14,'Left_Upgrade'],[18,15,'Right_Upgrade']]
    : id==='uel0001' ? [[17,15,'Left_Upgrade'],[27,17,'Left_Upgrade_Muzzle']]
    : id==='url0001' ? [[17,15,'Right_Upgrade']]
    : id==='xsl0001' ? [[16,12,'Right_Upgrade']] : []
  if (upgrades.some(([i,p])=>joints[i]?.[1]===p)) {
    for (const [slot,parent,label] of upgrades) {
      check(joints[slot][0]===label && joints[slot][1]===parent, 'Invalid commander upgrade layout')
      supports.set(slot,parent)
    }
  }
  // T356 reparents these two pairs together. Previous layouts keep
  // both parents at the root, including those with the same labels.
  const contactPair = id === 'url0301' ? [[19,14],[21,15]]
    : id === 'xsl0301' ? [[16,8],[17,9]] : undefined
  if (contactPair?.some(([i])=>joints[i][1]!==0)) {
    for (const [i,parent] of contactPair) {
      const selector = movement.find(([slot])=>slot===i)[1]
      check(joints[i][0]===selector && joints[i][1]===parent, 'Invalid paired travel contact')
      supports.set(i,parent)
    }
  }
  if (id === 'uea0104' && joints[34][0] === 'Back_Left_Engine_P01') {
    for (const [slot,parent] of [[5,1],[8,1],[9,1],[10,1],[27,4],[28,4],[29,4],[30,4],
      [34,8],[35,9],[40,28],[41,29],[68,34],[69,35],[73,40],[74,41]])
      supports.set(slot,parent)
    for (const [end,body,upper,lower,barrel,elevation,outlet] of [
      ['Back',1,5,10,31,36,66],['Front',4,27,30,39,42,71],
    ]) {
      const turret = end+'_Up_Turret'
      const left = end+'_Left_Engine', right = end+'_Right_Engine'
      for (const [slot,selector] of [
        [body,body === 1 ? 'Char04' : 'Char01'],[upper,turret],[lower,end+'_Down_Turret'],
        [barrel,turret+'_Barrel01'],[elevation,end+'_Down_Barrel'],
        [outlet,end+'_Up_Muzzle01'],[outlet+1,end+'_Up_Muzzle02'],[outlet+4,end+'_Down_Muzzle'],
        [lower-2,left],[lower-1,right],[elevation-2,left+'_P01'],[elevation-1,right+'_P01'],
        [outlet+2,end+'_Left_Exhaust'],[outlet+3,end+'_Right_Exhaust'],
      ]) check(joints[slot][0] === selector, 'Invalid carrier selector')
    }
  }
  if (socket && joints[socket][0] === 'AttachPoint') supports.set(socket,socketParent)
  if (walkingLayout(id,scale,joints)) {
    for (const [slot,parent,name] of walkingLinks.get(id)) {
      check(joints[slot][0] === name, 'Invalid walker selector')
      supports.set(slot,parent)
    }
  }
  for (const [index,[label,parent,rest,frame,local,rotation]] of joints.entries()) {
    if (names?.[index] && !(index === socket && label === 'AttachPoint'))
      check(label === names[index], 'Invalid linked selector')
    check(parent === (measuredLayout ? parents[index] : supports.get(index) ?? parents[index]), 'Invalid linked parent')
    const base = parent < 0 ? [0,0,0] : joints[parent][2]
    const q = parent < 0 ? [1,0,0,0] : joints[parent][3]
    const matrix = inverseBindFrame(base, q)
    const [w,x,y,z] = q
    const [a,b,c,d] = vector(rotation, 4)
    const world = [w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c+y*a+z*b-x*d,w*d+z*a+x*c-y*b]
    check(vector(frame, 4).every((v,i) => v === world[i]), 'Inconsistent joint orientation')
    const offset = vector(local)
    const tolerance = 32 * Number.EPSILON * Math.max(1,Math.hypot(...base),Math.hypot(...offset))
    for (const [i,value] of vector(rest).entries()) {
      const expected = offset.reduce((sum,v,j) => sum + v * matrix[i*4+j], base[i])
      check(Math.abs(value-expected) <= tolerance, 'Inconsistent joint position')
    }
  }
  return true
}

function registrationMatrix(path, parent, rest, frame, local, rotation) {
  check(/^\/env\/(?:desert|evergreen|lava|redrocks|swamp|tropical|tundra)\/props\/trees\/groups\/\w+_lod0\.scm$/.test(path) &&
    parent === 0 && vector(rest).every((n,i) => n === local[i]), 'Unexpected tree frame')
  const m = vector(frame,12)
  check(m.every(x => x === Math.fround(x)), 'Invalid frame precision')
  const expected = inverseBindFrame(rest,rotation)
  const rows = []
  for (let i=0; i<4; i++) {
    const row = m.slice(3*i,3*i+3)
    check(row.every((x,j) => Math.abs(x-expected[4*i+j]) <= (i === 3 ? .0001 : .000002)), 'Invalid tree rest')
    rows.push(...row, i === 3 ? 1 : 0)
  }
  return rows
}

// T566. Four power plants also supply the bind used for their wreckage.
// The ordinary unit continues to use local controls and animation.
const wreckageNames=new Map([
  ['ueb2108',['UEB2108','Lug1','Lug2','Muzzle','Lug4','Lug5','Lug6','Lug7']],
  ['ueb4302',['UEB4302','Lug1','Lug2','Floatation','Turret_Muzzle01']],
  ['urb1201',['URB1201','Panels','FX']],
  ['xsb1101',['XSB1101','Orb']],
  ['xsb1201',['XSB1201','B01']],
  ['xsb1301',['XSB1301','Orb','TargetBone01','TargetBone02','TargetBone03']]
])

function wreckageFrames({path,detail,joints,propBasis}) {
  const id=path.split('/')[2], names=wreckageNames.get(id)
  check(names && path==='/units/'+id+'/'+id+'_lod0.scm' && detail===0 &&
    names.length===joints.length && Array.isArray(propBasis) && propBasis.length===joints.length,
    'Unexpected wreckage model')
  if (id==='ueb4302') {
    const bytes=Buffer.alloc(48*joints.length)
    propBasis.forEach((row,i)=>writeFloats(bytes,48*i,vector(row,12)))
    check(createHash('sha256').update(bytes).digest('hex')===
      '52b87779c88315db065ea808d31915c1ea9e13fa3cc580fe1d709ebbc86f5af0','Invalid UEB4302 wreckage basis')
  }
  return joints.map(([label,parent,rest,frame],i)=>{
    check(label===names[i] && parent===(i===0 ? -1 : 0), 'Invalid wreckage selector')
    const reference=inverseBindFrame(vector(rest),vector(frame,4))
    const values=vector(propBasis[i],12)
    const tolerance=id==='ueb4302' && (i===1||i===2) ? 2e-6 : 1e-6
    const matrix=[]
    for (let j=0;j<12;j++) {
      const x=values[j]
      check(x===Math.fround(x) && Math.abs(x-reference[matrix.length])<=(j<9 ? tolerance : 1e-5),
        'Invalid wreckage basis')
      matrix.push(x)
      if (j%3===2) matrix.push(j===11 ? 1 : 0)
    }
    return matrix
  })
}

export function encodeMesh(mesh) {
  const wreckage=mesh.propBasis===undefined ? undefined : wreckageFrames(mesh)
  const { joints } = mesh
  const { offsets, end } = labelTable(joints, 64, 6)
  const linked = linkedLayout(mesh)
  const missile = linked && ({ UEL0001: 22, XSL0001: 19 })[joints[0][0]]
  const linkedShip = linked && joints[0][0] === 'XES0307'
  const rear = joints.flatMap((r, i) => r[3] === 'aft' ? [i] : [])
  if (rear.length) {
    check(mesh.path === '/units/xes0307/xes0307_lod0.scm' && mesh.detail === 0 &&
      joints.length === 19 && rear.join() === '3,6', 'Invalid aft pair')
    const match = (i, name, parent, q) => {
      const joint = joints[i]
      check(joint[0] === name && joint[1] === parent &&
        vector(joint[5], 4).every((x, j) => x === q[j]), 'Invalid aft joint')
    }
    match(3, 'Back_Turret', 0, [0,0,-1,0])
    match(6, 'Back_Turret_Barrel', 3, [1,0,0,0])
  }
  const { vertices, indices, palette } = tessellate(mesh)
  const reserved = linked && {
    UEL0203:[3,4,5,6,7,8,9], UEL0202:[3,4,5,6,7], UEB2101:[3], UEB2104:[2,4,5],
    UEA0102:[1,2,3,4], UEL0103:[4,5,6,7], UEL0104:[3,4,5,6,7],
    UEL0101:[3,4,5], UEL0201:[3,4,5,6],
    UAB2301:[14], URB2301:[7,8,9], UAB2303:[11], UEB2303:[4,5,6],
    URB2303:[4], UEB2302:[5], URB2302:[4,5,6], UEB2401:[6,7,8,9,10],
    xrb2308:[6,7,8,9,10,11],
    UAB2108:[1,6], UEB2108:[3], URB2108:[9,10,11,12], xsb2108:[8],
    UEB2301:[4,5,6], UEB2304:[4,5,6,7,8,9], UAL0101:[4], UAL0103:[4],
    UAB2305:[12], UEB2305:[5], URB2305:[7], xsb2305:[10],
  }[joints[0][0]]
  if (reserved) check(!vertices.some(v => reserved.includes(v.joint)), 'Weighted gun selector')
  if (rear.length || linkedShip) {
    const affected = vertices.filter(r => r.joint === 3 || r.joint === 6)
    check(affected.length === 684, 'Changed aft surface')
    const pivot = linkedShip ? -33.458824157714844 : vector(joints[3][2])[2]
    for (const { values } of affected) {
      for (let k = 0; k < 12; k += 3) {
        values[k] = 0 - Math.fround(values[k])
        values[k + 2] = (k === 0 ? pivot + pivot : 0) - Math.fround(values[k + 2])
      }
    }
  }
  const v = end + 108 * joints.length
  const i = v + 68 * vertices.length
  const b = header(i + 2 * indices.length, 'MODL',
    [5, end, palette, v, 0, vertices.length, i, indices.length, 0, 0, joints.length], offsets)

  joints.forEach(([label, parent, rest, frame, local, rotation], j) => {
    check(Number.isInteger(parent) && (j === 0 ? parent === -1 : parent >= 0 && parent < j), 'Invalid parent')
    const inverse = wreckage ? wreckage[j] : Array.isArray(frame) && frame.length === 12
      ? registrationMatrix(mesh.path,parent,rest,frame,local,rotation)
      : inverseBindFrame(vector(rest), frame === 'aft' ? [0,0,-1,0] : frame)
    const at = end + j * 108
    writeFloats(b, at, [...inverse, ...vector(local), ...vector(rotation, 4)])
    b.writeUInt32LE(offsets.get(label), at + 92)
    b.writeInt32LE(parent, at + 96)
  })
  vertices.forEach(({ values, joint }, j) => {
    writeFloats(b, v + 68 * j, values)
    check(joint !== missile, 'Weighted missile socket')
    check(!linked || joints[0][0] !== 'XRL0302' || joint !== 10, 'Weighted passenger socket')
    check(linked || !Array.isArray(joints[joint][3]), 'Weighted compound control')
    b[v + 68 * j + 64] = joint
  })
  indices.forEach((index, j) => b.writeUInt16LE(index, i + 2 * j))
  return b
}

function checkPath(path) {
  check(typeof path === 'string' && path.startsWith('/') && path === path.toLowerCase(), 'Invalid path')
  check(!/[^\x20-\x7e]|[<>:"\\|?*]/.test(path), 'Unsafe path ' + path)
  for (const component of path.slice(1).split('/')) {
    check(component.length && !/[. ]$/.test(component), 'Unsafe path component in ' + path)
    check(!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/.test(component), 'Reserved path ' + path)
  }
}

function parseTable(text, name, encode) {
  check(text.endsWith('\n') && !text.includes('\r'), name + ' requires LF after each record')
  let previous = ''
  return text.slice(0, -1).split('\n').map((line, i) => {
    try {
      const row = JSON.parse(line)
      checkPath(row.path)
      check(previous < row.path, 'Duplicate or unordered path ' + row.path)
      previous = row.path
      return { row, encode }
    } catch (error) {
      throw new Error(name + ' line ' + (i + 1) + ' ' + error.message, { cause: error })
    }
  })
}

export function checksums(meshes, clips) {
  const rows = [...parseTable(meshes, 'meshes', encodeMesh), ...parseTable(clips, 'clips', encodeClip)]
  const paths = new Set()
  for (const { row: { path } } of rows) {
    check(!paths.has(path), 'Duplicate path ' + path)
    paths.add(path)
  }
  for (const path of paths) {
    for (let i = path.indexOf('/', 1); i >= 0; i = path.indexOf('/', i + 1)) {
      check(!paths.has(path.slice(0, i)), 'Conflicting path ' + path)
    }
  }
  rows.sort((a, b) => a.row.path < b.row.path ? -1 : 1)
  const lines = ['path\tbytes\tsha256']
  for (const { row, encode } of rows) {
    try {
      const b = encode(row)
      lines.push([row.path, b.length, createHash('sha256').update(b).digest('hex')].join('\t'))
    } catch (error) {
      throw new Error(row.path + ' ' + error.message, { cause: error })
    }
  }
  return lines.join('\n') + '\n'
}

if (import.meta.main) {
  const directory = process.argv[2] ?? join(import.meta.dirname, '..')
  const meshes = readFileSync(join(directory, 'meshes.jsonl'), 'utf8')
  const clips = readFileSync(join(directory, 'clips.jsonl'), 'utf8')
  process.stdout.write(checksums(meshes, clips))
}
