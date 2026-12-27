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

function inverseBind({ rest: [x,y,z], pitch, restRotation }) {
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

export function writeSCM({ bones }, { vertices, indices, skin }, count) {
  const names = encodeNames(bones.slice(0, count).map(b => b.name))
  const B = align(64 + names.length)
  const V = B + count * 108
  const N = vertices.length / 17
  const I = V + 68 * N
  const M = indices.length
  if (!(count > 0 && count <= bones.length && skin >= 1 && skin <= Math.min(count, 80) &&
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
    floats(out, start, [...inverseBind(bones[i]), ...local, ...rotation])
    out.writeUInt32LE(offset, start + 92)
    out.writeInt32LE(parent, start + 96)
    offset += name.length + 1
  }
  for (let i = 0, at = V; i < vertices.length; i += 17, at += 68) {
    floats(out, at, vertices.slice(i, i + 16))
    const bone = vertices[i + 16]
    if (!(bone >= 0 && bone < skin)) throw RangeError('Vertex outside bone palette')
    if (bones[bone].restRotation !== undefined) throw RangeError('Weighted compound control')
    out[at + 64] = bone
  }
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
