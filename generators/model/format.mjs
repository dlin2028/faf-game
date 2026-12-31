import batteries from '../../spec/inventory/ground-batteries.json' with { type:'json' }
import { checkFrames } from './frames.mjs'
import { inverseSocket } from './tree-frame.mjs'

const align = x => 4 * Math.ceil(x / 4)
const floats = (buf, pos, values) => {
  for (const v of values) {
    if (!Number.isFinite(Math.fround(v))) throw RangeError('Non-finite pose or vertex')
    pos = buf.writeFloatLE(v, pos)
  }
}
const words = (buf, pos, values) => {
  for (const v of values) pos = buf.writeUInt32LE(v, pos)
}

function encodeNames(names) {
  if (!names.length || new Set(names).size !== names.length ||
      !names.every(s => /^[!-~]+$/.test(s))) throw Error('Invalid bone names '+JSON.stringify(names))
  return Buffer.from(names.join('\0') + '\0', 'ascii')
}

function inverseBind({ rest: [x,y,z], pitch, restRotation, aft }) {
  if (aft) restRotation = [0,0,-1,0]
  if (restRotation !== undefined) {
    if (!Array.isArray(restRotation) || restRotation.length !== 4 || !restRotation.every(Number.isFinite))
      throw RangeError('Invalid rest rotation')
    const length = Math.hypot(...restRotation)
    if (!length || !Number.isFinite(length)) throw RangeError('Invalid rest rotation length')
    const [w,i,j,k] = restRotation.map(v=>v/length)
    const rows = [
      [1-2*(j*j+k*k),2*(i*j-w*k),2*(i*k+w*j)],
      [2*(i*j+w*k),1-2*(i*i+k*k),2*(j*k-w*i)],
      [2*(i*k-w*j),2*(j*k+w*i),1-2*(i*i+j*j)]
    ]
    const shift = [0,1,2].map(t=>-(0+rows[0][t]*x+rows[1][t]*y+rows[2][t]*z))
    return [...rows.flatMap(row=>[...row,0]),...shift,1]
  }
  if (!pitch) return [1,0,0,0, 0,1,0,0, 0,0,1,0, -x,-y,-z,1]
  const c = Math.cos(pitch), s = Math.sin(pitch)
  return [1,0,0,0, 0,c,-s,0, 0,s,c,0, -x,-c*y-s*z,s*y-c*z,1]
}

function rearPivot(path, bones, count) {
  if (!bones.some(b => b.aft)) return
  const turret = bones[3], barrel = bones[6]
  if (path !== '/units/xes0307/xes0307_lod0.scm' || count !== 19 || bones.length !== 19 ||
      !turret.aft || !barrel.aft || bones.some((b, i) => b.aft && (i !== 3 && i !== 6 || b.pitch || b.restRotation)) ||
      turret.name !== 'Back_Turret' || turret.parent !== 0 || turret.rotation?.join() !== '0,0,-1,0' ||
      barrel.name !== 'Back_Turret_Barrel' || barrel.parent !== 3 || barrel.rotation !== undefined)
    throw Error('Invalid rear frame')
  return turret.rest[2]
}

export function writeSCM(design, { vertices, indices, skin }, count) {
  const { bones, path, linked } = design
  if (linked) checkFrames(design, count, true)
  else if (design.propBasis!==undefined || design.powerBase) throw Error('Unverified wreckage frame')
  const silo = linked && ['uab2305','ueb2305','urb2305','xsb2305'].includes(design.id)
  const firing = linked && ['uab2108','ueb2108','urb2108','xsb2108','ueb2301','ueb2304','ual0101','ual0103'].includes(design.id)
  const reserved = linked && (silo || firing || Object.hasOwn(batteries,design.id)) &&
    bones.map(b => /Muzzle|^Exhaust_|^Target|^Projectile/.test(b.name) ||
      (design.id === 'uab2108' && (b.i === 1 || b.i === 6)))
  const vehicle = linked && ['uel0101','uel0201','uel0104','uel0202','uel0203'].includes(design.id)
  const socket = linked && (design.id === 'xsl0001' ? 19 : design.id === 'uel0001' ? 22 : -1)
  const pivot = linked && design.id === 'xes0307' ? -33.458824157714844 : rearPivot(path, bones, count)
  const names = encodeNames(bones.slice(0, count).map(b => b.name))
  const B = align(64 + names.length)
  const V = B + count * 108
  const N = vertices.length / 17
  const I = V + 68 * N
  const M = indices.length
  if (!(Number.isInteger(count) && count > 0 && count <= bones.length &&
      Number.isInteger(skin) && skin >= 1 && skin <= Math.min(count, 80) &&
      Number.isInteger(N) && N >= 3 && N < 65536 && M >= 3 && M % 3 === 0))
    throw RangeError('Unrenderable mesh')
  const out = Buffer.alloc(I + 2 * M)
  out.write('MODL')
  words(out, 4, [5, B, skin, V, 0, N, I, M, 0, 0, count])
  names.copy(out, 64)
  let offset = 64
  for (let i = 0; i < count; ++i) {
    const { name, parent, local, rotation = [1,0,0,0] } = bones[i]
    if (i === 0 ? parent !== -1 : !(parent >= 0 && parent < i)) throw RangeError('Invalid parent for ' + name)
    const start = B + 108 * i
    const socketFrame = design.rootPlants && i > 0
    if (socketFrame && (!/^\/env\/(?:desert|evergreen|lava|redrocks|swamp|tropical|tundra)\/props\/trees\/groups\/\w+_lod0\.scm$/.test(path) || bones[i].restRotation?.length !== 12))
      throw Error('Invalid tree socket')
    const basis=design.propBasis?.[i]
    const inverse = basis
      ? [0,3,6,9].flatMap(k=>[...basis.slice(k,k+3),Number(k===9)])
      : socketFrame ? inverseSocket(bones[i]) : inverseBind(bones[i])
    floats(out, start, [...inverse, ...local, ...rotation])
    out.writeUInt32LE(offset, start + 92)
    out.writeInt32LE(parent, start + 96)
    offset += name.length + 1
  }
  let turned = 0
  for (let i = 0, at = V; i < vertices.length; i += 17, at += 68) {
    const bone = vertices[i + 16]
    if (!(Number.isInteger(bone) && bone >= 0 && bone < skin)) throw RangeError('Vertex outside bone palette')
    if (linked && ((design.id === 'ueb2101' && bone === 3) ||
        (design.id === 'ueb2104' && (bone === 2 || bone > 3)))) throw RangeError('Weighted battery selector')
    if (linked && design.id === 'uea0102' && bone !== 0 && bone !== 5) throw RangeError('Weighted exhaust or trail')
    if (linked && design.id === 'uel0103' && bone > 3) throw RangeError('Weighted artillery selector')
    if (vehicle && bone > 2) throw RangeError('Weighted vehicle selector')
    if (reserved && reserved[bone]) throw RangeError('Weighted gun selector')
    if (bone === socket) throw RangeError('Weighted missile socket')
    if (linked && design.id === 'xrl0302' && bone === 10) throw RangeError('Weighted passenger socket')
    if (!linked && bones[bone].restRotation !== undefined) throw RangeError('Weighted compound control')
    const values = vertices.slice(i, i + 16)
    if (pivot !== undefined && (bone === 3 || bone === 6)) {
      for (const j of [0,2,3,5,6,8,9,11])
        values[j] = (j === 2 ? 2 * pivot : 0) - Math.fround(values[j])
      turned++
    }
    floats(out, at, values)
    out[at + 64] = bone
  }
  if (pivot !== undefined && turned !== 684) throw Error('Changed rear geometry')
  let at = I
  for (const j of indices) {
    if (!(j >= 0 && j < N)) throw RangeError('Invalid triangle vertex')
    at = out.writeUInt16LE(j, at)
  }
  return out
}

export function writeSCA(frames, duration, tracks) {
  const names = encodeNames(tracks.map(t => t.name))
  const A = align(32 + names.length)
  if (!(frames >= 2 && Number.isInteger(frames) && duration > 0 &&
      Math.fround(duration) === duration)) throw RangeError('Invalid clip timing')
  const out = Buffer.alloc(A + 28 + frames * (8 + 28 * tracks.length))
  out.write('ANIM')
  words(out, 4, [5, frames])
  out.writeFloatLE(duration, 12)
  words(out, 16, [tracks.length, 32, 0, A])
  names.copy(out, 32)
  out.writeFloatLE(1, A + 12)
  let at = A + 28
  for (let i = 0; i < frames; ++i) {
    at += 8
    const t = i / (frames - 1)
    for (const track of tracks) {
      floats(out, at, track.sample(t))
      at += 28
    }
  }
  return out
}
