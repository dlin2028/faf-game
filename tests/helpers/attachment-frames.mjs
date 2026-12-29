import { edition } from '../../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../../spec/forms/reproduction/reproduce.mjs'
import { chain, clip, compose, interpolate, inv, join, model, rotate } from '../../spec/v2/evaluate.mjs'
import { decode, table } from './weapon-models.mjs'

const f = Math.fround
export const inventory = name => table('../../v2/attachments/'+name)
export const controls = Object.groupBy(inventory('controls'), r=>r.key)
const roster = new Map(inventory('roster').map(u=>[u.id,u]))
export const scale = id => decode(roster.get(id).scaleBits)[0]
export const scaled = (id,key) => key.map((x,i)=>i<3 ? f(x*scale(id)) : x)

export function simulationFrames(label) {
  const { meshes, clips } = edition(label)
  const assets = new Map((meshes+clips).trimEnd().split('\n').map(line=>{
    const r = JSON.parse(line)
    return [r.path,r]
  }))
  const cache = new Map()
  function bytes(path) {
    if (!assets.has(path)) return null
    if (!cache.has(path)) {
      const encode = path.endsWith('.sca') ? encodeClip : encodeMesh
      cache.set(path,encode(assets.get(path)))
    }
    return cache.get(path)
  }

  const rigs = new Map(), playback = new Map()
  function rig(id) {
    if (!rigs.has(id)) {
      // A retained provider is represented only by its screened functional path.
      const u = roster.get(id)
      const points = u.provider.endsWith('.nx2') ? controls[id].map(p=>({
        name:p.selector, parent:+p.parent, rest:decode(p.XYZ_WXYZ)
      })) : model(bytes(u.model))
      rigs.set(id,points)
    }
    return rigs.get(id)
  }
  function action(id,name) {
    const path = '/units/'+id+'/'+id+'_'+name+'.sca'
    if (!playback.has(path)) playback.set(path,clip(bytes(path)))
    return playback.get(path)
  }
  function evaluate(id,slot,body,layers=[],spin,aim) {
    const points = rig(id)
    let world = body, local
    for (const index of chain(points,slot)) {
      const {rest,name} = points[index]
      local = scaled(id,rest)
      if (spin && index===3) local = [...local.slice(0,3),...compose(spin,local.slice(3))]
      for (const [c,phase] of layers) {
        const n = c.tracks.indexOf(name)
        if (n<0) continue
        const delta = join(interpolate(c,n,phase),inv(rest))
        local = join(scaled(id,delta),local)
      }
      if (aim && (index===1 || index===15)) {
        const yaw = decode(aim.headingBits)[0], pitch = decode(aim.pitchBits)[0]
        const axis = index===1 ? [f(Math.cos(yaw/2)),0,f(Math.sin(yaw/2)),0]
          : [f(Math.cos(-pitch/2)),f(Math.sin(-pitch/2)),0,0]
        local = [...local.slice(0,3),...compose(axis,local.slice(3))]
      }
      world = join(local,world)
    }
    const observed = [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
    return {world,local,observed}
  }

  return { bytes, rig, action, evaluate }
}
