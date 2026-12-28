import mounts from '../../spec/inventory/line-mounts.json' with { type: 'json' }
import { product, checkFrames } from './frames.mjs'
import { add, sub, mul, length, unit, turn, bend, swing, skeleton } from './joints.mjs'
import { walkRig } from './mounts.mjs'

const moves = {
  ual0303:[121,4],
  url0303:[33,3.2],
  xal0305:[121,4],
  xel0305:[61,2],
  xsl0202:[29,14/15],
  xsl0304:[61,2],
}

function stepper(design) {
  const { id,bones } = design
  const { scale } = mounts[id]
  const joints = skeleton(bones,scale)
  function offset(i,angles,delta = [0,0,0]) {
    const b = bones[i]
    const q = product(b.rotation,turn(...angles))
    const world = product(joints.current(b.parent).q,q)
    joints.place(i,world,add(b.local,mul(delta,1/scale)))
  }
  return { ...joints, offset }
}

function withinReach(from,to,reach) {
  const d = sub(to,from)
  return length(d) > reach ? add(from,mul(unit(d),reach)) : to
}

function outriggerWalk(rig,{ current, rest, bind, span, aim, place },stride,lift) {
  for (const [index,[hip,knee,sole]] of rig.supports.entries()) {
    const side = index ? -1 : 1
    const start = current(hip).p
    const [x,,z] = rest(sole)
    const a = span(knee), b = span(sole)
    const foot = withinReach(start,[x,.095+.115*Math.max(0,side*lift),z+side*.23*stride],.995*(a+b))
    const pivot = bend(start,foot,a,b,[side*.14,0,-1])
    aim(hip,knee,start,pivot)
    aim(knee,sole,pivot,foot)
    place(sole,bind(sole))
  }
}

function hingedLeg({ current, rest, span, aim, bind, place },links,target,sign) {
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

function bolter(j,s,c,w,h) {
  j.offset(0,[0,3.3+3.5*w,0],[-.001+.088*s,.041+.05*h,.037+.095*w])
  j.offset(1,[0,1.3,0])
  j.offset(4,[-1,-5.3,10.8])
  j.offset(5,[-.3,-2.9,6.1])
  j.offset(9,[-.1,1.5,-2.9])
  j.offset(10,[4.9,0,0])
  j.offset(14,[-.73,-.23,-7.98])
  j.offset(15,[-4.2,-.62,-6.11])
  const lift = k => .091+.285*(.5+.5*k*c)**2
  hingedLeg(j,[2,7,12,16],[-.258,lift(1),.047+.647*s],-1)
  hingedLeg(j,[3,8,13,17],[.256,lift(-1),.047-.647*s],-1)
}

function plasma(j,s,c,w,h) {
  j.offset(1,[10*s,3.4-1.8*w,0],[-.002,-.075+.022*h,.122+.033*w])
  j.offset(4,[-10*s,0,0],[.002,-.047+.015*h,-.006])
  j.offset(7,[0,1.3,0],[0,0,-.019])
  const lift = k => .206+.263*(.5+.5*k*c)**2
  hingedLeg(j,[2,5,8,10],[.29,lift(1),.003+.303*s],1)
  hingedLeg(j,[3,6,9,11],[-.292,lift(-1),.004-.303*s],1)
}

function dual(j,s,c,w,h) {
  j.offset(1,[4*s,6.7+5.1*w,0],[.016*c,.03+.039*h,.096+.054*w])
  j.offset(2,[.5-4.2*s,-18.4+7.2*h,1.1*c])
  j.offset(5,[-.6+1.3*c,17.8-9.4*h,0])
  j.offset(6,[-.2-1.3*c,17.8-9.6*h,0])
  j.offset(13,[0,0,0],[0,-.001,0])
  const lift = k => .032+.202*(.5+.5*k*c)
  hingedLeg(j,[3,8,10,15],[.138,lift(1),-.185+.316*s],1)
  hingedLeg(j,[4,9,11,16],[-.16,lift(-1),-.224-.315*s],1)
}

export const stabilizers = [[2,7,1,-1],[3,8,1,1],[5,10,-1,1],[6,11,-1,-1]]

export function pad(p,s,d) {
  return [p[0]+s*.061,.054,p[2]+d*.134]
}

function artillery(design,t,deploy) {
  const angle = Math.PI*2*t
  const s = Math.sin(angle), c = Math.cos(angle), w = Math.sin(2*angle), h = Math.cos(2*angle)
  const eased = t*t*(3-2*t)
  const unit = mounts.xsl0304.scale
  const bones = design.bones.map(b => {
    if (b.i < 2 || b.i > 6) return b
    let delta
    if (deploy) delta = [0,.07,-.13]
    else if (b.i === 2 || b.i === 6) delta = [0,.068+.06*(b.i === 2 ? c : -c),0]
    else return b
    return { ...b, local:add(b.local,mul(delta,1/unit)) }
  })
  const j = stepper({ ...design,bones })
  if (deploy) {
    j.offset(1,[0,-4-6*eased-6*(1-c),0],[0,-.14-.16*eased,.105+.05*eased])
    j.offset(4,[0,0,0])
  } else {
    j.offset(1,[2*s,-2.5+3*w,2*c],[-.003,-.001+.035*h,.005+.018*w])
    j.offset(9,[1.9*c,2.3+1.1*h,0])
  }
  for (const [hip,knee,side,dir] of stabilizers) {
    const origin = j.current(hip).p
    const pivot = j.rest(knee)
    const base = pad(pivot,side,dir)
    const sign = side*dir
    const stride = deploy ? [side*.09*eased,0,dir*.046*eased] : [0,.14*Math.max(0,sign*c),.213*sign*s]
    const a = j.span(knee), b = length(sub(base,pivot))
    const foot = withinReach(origin,add(base,stride),.993*(a+b))
    const joint = bend(origin,foot,a,b,sub(pivot,j.rest(hip)))
    j.aim(hip,knee,origin,joint)
    const rotation = swing(sub(base,pivot),sub(foot,joint))
    j.place(knee,product(rotation,j.bind(knee)))
  }
  return j.keys
}

function stride(design,t) {
  const a = 2*Math.PI*t
  const s = Math.sin(a), c = Math.cos(a), w = Math.sin(2*a), h = Math.cos(2*a)
  const j = stepper(design)
  switch (design.id) {
    case 'ual0303': {
      const rise = (.00335*h+.0068*w)*(1+.9*(.897*h-.443*w))
      j.offset(0,[0,.636+1.74*h,0],[0,.018+rise,-.001-.0238*h])
      j.offset(6,[0,.288-.96*h+.64*w,0])
      break
    }
    case 'xal0305':
      j.offset(0,[0,0,0],[-.001,0,-.001])
      j.offset(1,[0,-1.5+2.5*w,0],[.001,.025+.047*h,.053+.043*w])
      j.offset(2,[0,0,0],[0,-.009+.009*h,0])
      break
    case 'url0303': bolter(j,s,c,w,h); return j.keys
    case 'xel0305': plasma(j,s,c,w,h); return j.keys
    case 'xsl0202': dual(j,s,c,w,h); return j.keys
    default: throw Error('Unknown walker')
  }
  outriggerWalk(walkRig(design.id,design.edition),j,s,c)
  return j.keys
}

export function lineAction(design,frames,duration,deploy) {
  const { id,bones } = design
  const [count,time] = deploy && id === 'xsl0304' ? [31,1] : moves[id] ?? []
  if (frames !== count || duration !== Math.fround(time) || (deploy && id !== 'xsl0304'))
    throw Error('Invalid platform action on ' + id)
  checkFrames(design,mounts[id].slots)
  const sample = t => id === 'xsl0304' ? artillery(design,t,deploy) : stride(design,t)
  let last = 0, pose = sample(0)
  return Array.from(pose.keys()).sort((a,b) => a-b).map(i => ({
    name:bones[i].name,
    sample(t) {
      if (!deploy && t === 1) t = 0
      if (t !== last) {
        pose = sample(t)
        last = t
      }
      return pose.get(i).slice()
    },
  }))
}
