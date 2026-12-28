import { product } from './frames.mjs'

const add = (a,b) => a.map((v,i) => v+b[i])
const sub = (a,b) => a.map((v,i) => v-b[i])
const mul = (a,s) => a.map(v => v*s)
const dot = (a,b) => a.reduce((sum,x,i) => sum+x*b[i],0)
const length = v => Math.hypot(...v)
const inverse = ([w,x,y,z]) => [w,-x,-y,-z]
const rotate = (q,v) => product(product(q,[0,...v]),inverse(q)).slice(1)

function unit(v) {
  const d = length(v)
  if (!(d > 1e-8)) throw Error('Degenerate support leg')
  return mul(v,1/d)
}

function swing(from,to) {
  const [x,y,z] = unit(from)
  const [a,b,c] = unit(to)
  return unit([1+x*a+y*b+z*c,y*c-z*b,z*a-x*c,x*b-y*a])
}

function solve(upper,lower,origin,goal) {
  const a = length(upper), b = length(lower)
  const ray = sub(goal,origin)
  const axis = unit(ray)
  const near = Math.abs(a-b)+.001
  const far = .98*(a+b)
  if (near >= far) throw Error('Invalid support leg lengths')
  const d = Math.max(near,Math.min(far,length(ray)))
  const hip = sub(goal,mul(axis,d))
  const along = (a*a-b*b+d*d)/(2*d)
  const bend = unit(sub([0,0,1],mul(axis,axis[2])))
  const thigh = add(mul(axis,along),mul(bend,Math.sqrt(Math.max(0,a*a-along*along))))
  const shin = sub(mul(axis,d),thigh)
  return {hip,thigh:swing(upper,thigh),shin:swing(lower,shin)}
}

export function supportSteps({bones,legs,dims,support},motion) {
  const body = motion.slice(6)
  const moving = new Map(body.map(t => [t.name,t]))
  const names = new Set(moving.keys())
  if (legs.length !== 2 || body.length !== names.size) throw Error('Invalid support gait')
  function world(i,t) {
    const b = bones[i]
    const row = moving.get(b.name)?.sample(t)
    const pos = row ? row.slice(0,3) : b.local
    const q = unit(row ? row.slice(3) : b.rotation)
    if (b.parent < 0) return {pos,q}
    const parent = world(b.parent,t)
    return {pos:add(parent.pos,rotate(parent.q,pos)),q:product(parent.q,q)}
  }
  const tracks = []
  for (const [i,{hip,knee,shoe,contact,phase}] of legs.entries()) {
    const start = bones[hip], hinge = bones[knee], foot = bones[shoe]
    if (hinge.parent !== hip || foot.parent !== knee ||
        (shoe !== contact && bones[contact].parent !== shoe)) throw Error('Broken support leg')
    const a = hinge.local, b = foot.local
    const span = length(a)+length(b)
    const drop = start.rest[1]-foot.rest[1]
    const travel = Math.min(.124*dims[2],.72*Math.sqrt(Math.max(0,span*span-drop*drop)))
    const [,,,low,high] = support.feet[i]
    const base = bones[contact].rest[1]
    function pose(t) {
      const angle = (t === 1 ? 0 : t)*2*Math.PI + phase*Math.PI
      const lift = Math.max(0,Math.cos(angle))**2
      const y = (low+(high-low)*lift)/support.scale-base
      const goal = add(foot.rest,[0,y,travel*Math.sin(angle)])
      const parent = world(start.parent,t)
      const joint = add(parent.pos,rotate(parent.q,start.local))
      const {hip,thigh,shin} = solve(a,b,joint,goal)
      const back = inverse(parent.q)
      return [
        [...rotate(back,sub(hip,parent.pos)),...product(back,thigh)],
        [...a,...product(inverse(thigh),shin)],
        [...b,...inverse(shin)],
      ]
    }
    for (const [j,bone] of [start,hinge,foot].entries()) {
      if (motion[tracks.length]?.name !== bone.name || names.has(bone.name)) throw Error('Invalid leg binding')
      names.add(bone.name)
      tracks.push({name:bone.name,sample:t => pose(t)[j]})
    }
  }
  return tracks.concat(body)
}
