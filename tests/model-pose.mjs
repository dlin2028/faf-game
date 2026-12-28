import assert from 'node:assert/strict'
import { add, dot, mul, unit } from '../generators/model/joints.mjs'
import { product } from '../generators/model/frames.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { world } from '../spec/reference/fixtures/T82/frame.mjs'

export function decoded(clip) {
  const {frames,tracks} = clip
  const data = encodeClip(clip)
  const start = data.readUInt32LE(28)+28+8
  return new Map(tracks.map(([name],i) => [name,Array.from({length:frames},(_,frame) => {
    const offset = start + i*28 + frame*(8+28*tracks.length)
    return Array.from({length:7},(_,j) => data.readFloatLE(offset+4*j))
  })]))
}

export function playback(joints,tracks,slot,scale,index) {
  const chain = []
  while (slot !== -1) {
    const [name,parent,,,local,rotation] = joints[slot]
    const sample = tracks.get(name)?.[index]
    chain.unshift(sample ? {local:sample.slice(0,3),rotation:sample.slice(3)} : {local,rotation})
    assert.ok(parent < slot)
    slot = parent
  }
  return world(chain,[0,0,0,1,0,0,0],scale)
}

export function between(poses,t) {
  const i = Math.floor(t), f = t-i
  const result = new Map()
  for (const [name,samples] of poses) {
    const a = samples[i], b = samples[i+1]
    const mix = (from,to) => add(mul(from,1-f),mul(to,f))
    const q = a.slice(3), r = b.slice(3)
    const rotation = unit(mix(q,dot(q,r) < 0 ? mul(r,-1) : r))
    result.set(name,[[...mix(a.slice(0,3),b.slice(0,3)),...rotation]])
  }
  return result
}

export function skinFloor(vertices,slot,bind,pose,scale) {
  const [w,x,y,z] = bind.slice(3)
  const spin = product(pose.slice(3),[w,-x,-y,-z])
  const inverse = [spin[0],-spin[1],-spin[2],-spin[3]]
  let floor = Infinity
  for (let j=0;j<vertices.length;j+=17) {
    if (vertices[j+16] !== slot) continue
    const point = vertices.slice(j,j+3).map((n,i) => n*scale-bind[i])
    const rotated = product(product(spin,[0,...point]),inverse)
    floor = Math.min(floor,pose[1]+rotated[2])
  }
  return floor
}
