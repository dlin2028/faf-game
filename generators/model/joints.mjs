import { product, pitch } from './frames.mjs'

export const add = (a,b) => a.map((v,i) => v+b[i])
export const sub = (a,b) => a.map((v,i) => v-b[i])
export const mul = (a,s) => a.map(v => v*s)
export const dot = (a,b) => a.reduce((sum,x,i) => sum+x*b[i],0)
export const length = v => Math.hypot(...v)
export const inverse = ([w,x,y,z]) => [w,-x,-y,-z]
export const rotate = (q,v) => product(product(q,[0,...v]),inverse(q)).slice(1)

export function unit(v) {
  const d = length(v)
  if (!(d > 1e-8)) throw Error('Degenerate joint direction')
  return mul(v,1/d)
}

export function normal([x,y,z],[a,b,c]) {
  return unit([y*c-z*b,z*a-x*c,x*b-y*a])
}

export function swing(from,to) {
  const [x,y,z] = unit(from)
  const [a,b,c] = unit(to)
  return unit([1+x*a+y*b+z*c,y*c-z*b,z*a-x*c,x*b-y*a])
}

const radians = Math.PI/180
const yaw = a => [Math.cos(a/2),0,Math.sin(a/2),0]
const roll = a => [Math.cos(a/2),0,0,Math.sin(a/2)]

export function turn(y,p,r) {
  return product(product(yaw(y*radians),pitch(p*radians)),roll(r*radians))
}

export function footTravel(angle,distance) {
  const cycle = angle/(2*Math.PI) + .25
  const phase = cycle - Math.floor(cycle)
  const swing = Math.min(1,2*phase)
  const advance = swing*swing*(3-2*swing)
  return distance*(advance-.25-phase)
}

export function bend(start,end,a,b,pole) {
  const ray = sub(end,start)
  const d = length(ray)
  if (!(Math.abs(a-b) < d && d < a+b)) throw Error('Unreachable joint')
  const axis = unit(ray)
  const along = (a*a-b*b+d*d)/(2*d)
  const offset = unit(sub(pole,mul(axis,dot(axis,pole))))
  return add(start,add(mul(axis,along),mul(offset,Math.sqrt(Math.max(0,a*a-along*along)))))
}

export function withinReach(from,to,reach) {
  const d = sub(to,from)
  return length(d) > reach ? add(from,mul(unit(d),reach)) : to
}

export function hingedLeg({ current, rest, span, aim, bind, place },links,target,sign) {
  const [hip,knee,hock,foot] = links
  const start = current(hip).p
  const a = span(knee), b = span(hock), c = span(foot)
  const end = withinReach(start,target,.995*(a+b+c))
  const d = length(sub(end,start))
  const low = Math.max(Math.abs(d-a),Math.abs(b-c))
  const high = Math.min(d+a,b+c)
  const neutral = length(sub(rest(knee),rest(foot)))
  const reach = Math.min(high-.002,Math.max(low+.002,neutral))
  const first = bend(start,end,a,reach,[0,0,sign])
  const second = bend(first,end,b,c,[0,0,-sign])
  aim(hip,knee,start,first)
  aim(knee,hock,first,second)
  aim(hock,foot,second,end)
  place(foot,bind(foot))
}

export function skeleton(bones,scale,controls) {
  const world = new Map()
  const keys = new Map()
  const rest = i => mul(bones[i].rest,scale)
  const bind = i => unit(bones[i].restRotation)
  const span = i => length(bones[i].local)*scale

  function place(i,orientation,local=bones[i].local) {
    const bone = bones[i]
    if (keys.has(i)) throw Error('Repeated joint')
    const parent = current(bone.parent)
    const measured = controls?.get(i)
    let rotation = bone.rotation
    if (measured) {
      local = measured.slice(0,3)
      rotation = measured.slice(3)
      if (orientation) keys.set(i,measured)
    } else if (orientation) {
      rotation = unit(product(inverse(parent.q),orientation))
      if (dot(rotation,bone.rotation) < 0) rotation = mul(rotation,-1)
      keys.set(i,[...local,...rotation])
    }
    const p = add(parent.p,rotate(parent.q,mul(local,scale)))
    const pose = {p,q:unit(product(parent.q,rotation))}
    world.set(i,pose)
    return pose
  }

  function current(i) {
    if (i === -1) return {p:[0,0,0],q:[1,0,0,0]}
    return world.get(i) ?? place(i)
  }

  function aim(i,next,from,to) {
    const turn = swing(sub(rest(next),rest(i)),sub(to,from))
    place(i,product(turn,bind(i)))
  }

  function offset(i,angles,delta = [0,0,0]) {
    const b = bones[i]
    const q = product(b.rotation,turn(...angles))
    const world = product(current(b.parent).q,q)
    place(i,world,add(b.local,mul(delta,1/scale)))
  }

  return { keys, rest, bind, span, place, current, aim, offset }
}

export function sampleJoints(bones,sample,loop,controls) {
  function at(t) {
    const keys = controls?.(t)
    const pose = sample(loop && t === 1 ? 0 : t,keys)
    if (keys) for (const [slot,key] of keys) pose.set(slot,key)
    return pose
  }
  let last = 0, pose = at(0)
  return Array.from(pose.keys()).sort((a,b) => a-b).map(i => ({
    name:bones[i].name,
    sample(t) {
      if (t !== last) {
        pose = at(t)
        last = t
      }
      return pose.get(i).slice()
    },
  }))
}
