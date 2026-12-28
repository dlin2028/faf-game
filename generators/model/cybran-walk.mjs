import rigs from '../../spec/inventory/cybran-legs.json' with { type: 'json' }
import { hasDiagonalSupport } from '../../spec/inventory/edition.mjs'
import { checkFrames, frame, product } from './frames.mjs'
import { walkControls } from './walk-controls.mjs'
import {
  add, sub, mul, swing, inverse, rotate, turn, bend, normal, skeleton, sampleJoints,
} from './joints.mjs'

function foothold(start,goal,reach,fixedWidth = false) {
  const [x,y,z] = sub(goal,start)
  const limit = Math.sqrt(reach*reach-y*y)
  if (!Number.isFinite(limit)) throw Error('Unreachable foot height')
  if (fixedWidth) {
    const depth = Math.sqrt(Math.max(0,limit*limit-x*x))
    if (Math.abs(x) > limit) throw Error('Unreachable track width')
    return add(start,[x,y,Math.sign(z)*Math.min(depth,Math.abs(z))])
  }
  const k = Math.min(1,limit/Math.hypot(x,z))
  return add(start,[x*k,y,z*k])
}

function runner(j,{ hip,knee,shoe,phase },s,c) {
  const dir = phase ? -1 : 1
  const [x,,z] = j.rest(shoe)
  const start = j.current(hip).p
  const a = j.span(knee), b = j.span(shoe)
  const lift = .118*Math.max(0,dir*c)**2
  const end = foothold(start,[x,.039+lift,z+.137*dir*s],.992*(a+b))
  const pole = [Math.sign(x),.79,Math.sign(z)*.45]
  const pivot = bend(start,end,a,b,pole)
  foldLeg(j,hip,knee,shoe,start,pivot,end)
  j.place(shoe,j.bind(shoe))
}

function suspended({ bones,legs },t,controls) {
  const { scale } = rigs.drl0204
  const j = skeleton(bones,scale,controls)
  const a = 2*Math.PI*t, s = Math.sin(a), c = Math.cos(a), h = Math.cos(2*a)
  j.offset(0,[0,0,0])
  j.offset(1,[4.92+5.61*s,-2.74+2.68*c,.84+2*s],[0,.054-.03*h,-.002+.033*c])
  for (const leg of legs) runner(j,leg,s,c)

  const deck = j.current(1)
  const pivot = [.0064+.0058*s,.4905-.0238*h,.006+.0037*c]
  const local = mul(rotate(inverse(deck.q),sub(pivot,deck.p)),1/scale)
  j.place(7,turn(-.1+.62*c,-.07+.3*s,-.21+.48*s),local)
  j.offset(13,[.045,-.043,-.36])
  for (const i of [16,17,18,20,21,22]) j.offset(i,[0,0,0])
  return j.keys
}

export function rocketWalk(design,frames,duration,path) {
  if (design.id !== 'drl0204' || frames !== 46 || duration !== 1.5 || design.legs.length !== 4)
    throw Error('Invalid rocket walk')
  checkFrames(design,rigs.drl0204.slots)
  const controls = walkControls(design,path,frames,duration,rigs.drl0204.scale)
  return sampleJoints(design.bones,(t,keys) => suspended(design,t,keys),true,controls)
}

const watches = [
  [9,.5,4.41,2.33,1.94,.002,1.8],
  [12,0,3.96,-2.19,1.59,-.045,1.24],
  [3,0,-4.4,2.35,1.95,.002,1.8],
  [6,.5,-3.96,-1.98,1.67,-.045,1.24],
]

const flares = [
  [.158,-1.9,2.57,2.43],
  [.17,11.34,2.58,2.82],
  [.176,3.35,13.88,-6.46],
  [-.158,-11.12,-.89,3.25],
  [-.17,.94,8.26,1.2],
  [-.176,.28,.05,.02],
]

export function controlPoints(design) {
  const { slots, scale, frames } = rigs.xrl0403
  if (design.path !== '/units/xrl0404/xrl0404_lod0.scm' || frames.length !== slots)
    throw Error('Expected XRL0404 controls')
  const bones = []
  for (const [i,parent,name,p,q] of frames) {
    const seen = design.bones[i]
    if (i !== bones.length || (i === 0 ? parent !== -1 : !bones[parent]) ||
        (seen?.external && seen.name !== name)) throw Error('Unexpected XRL0404 selector '+i)
    const local = p.map(x => Math.fround(x/scale))
    const rotation = q.map(Math.fround)
    bones.push({ name,parent,local,rotation,...frame(bones[parent],local,rotation) })
  }
  return bones
}

function hinge(j,foot,goal,fixedHip) {
  const hip = foot-2, knee = foot-1
  if (fixedHip) {
    const pivot = j.current(knee).p
    const [x,drop,z] = sub(goal,pivot)
    const y = Math.max(drop,-.9*j.span(foot))
    const radius = Math.sqrt(j.span(foot)**2-y*y)
    const k = radius/Math.hypot(x,z)
    if (!Number.isFinite(k)) throw Error('Unreachable measured support')
    j.aim(knee,foot,pivot,add(pivot,[x*k,y,z*k]))
    return
  }
  const start = j.current(hip).p
  const a = j.span(knee), b = j.span(foot)
  const end = foothold(start,goal,.996*(a+b),true)
  const pivot = bend(start,end,a,b,[0,1,0])
  foldLeg(j,hip,knee,foot,start,pivot,end)
}

function foldLeg(j,hip,knee,foot,start,pivot,end) {
  const upper = sub(j.rest(knee),j.rest(hip))
  const lower = sub(j.rest(foot),j.rest(knee))
  const thigh = sub(pivot,start), shin = sub(end,pivot)
  const swingTo = swing(upper,thigh)
  const twist = swing(rotate(swingTo,normal(upper,lower)),normal(thigh,shin))
  const hipTurn = product(twist,swingTo)
  j.place(hip,product(hipTurn,j.bind(hip)))
  const fold = swing(rotate(hipTurn,lower),shin)
  j.place(knee,product(product(fold,hipTurn),j.bind(knee)))
}

function extension(angle) {
  return Math.sin(angle-.35)
}

function tread(bones,t,diagonal,controls) {
  const j = skeleton(bones,rigs.xrl0403.scale,controls)
  const a = 2*Math.PI*t, c = Math.cos(a)
  const sway = diagonal ? -extension(a) : -Math.asin(.9*c)/Math.asin(.9)
  const rise = -Math.cos(2*a)
  const yaw = diagonal ? -.029*sway : .029*c
  j.offset(0,[yaw,-.19-1.53*rise,-1.18*sway],
    [.163*sway,-.224+.119*rise,-.056-.057*rise])
  for (const [foot,phase,x,z,travel,low,high] of watches) {
    const u = 2*Math.PI*(t+phase)
    const front = z > 0
    const arc = Math.max(0,Math.sin(u))**2
    const lift = front ? arc : 1-(1-arc)**5.5
    const y = low+(high-low)*lift
    const advance = diagonal || front ? extension(u) : Math.sin(u-2.61)
    const inward = diagonal ? 2*advance*advance-1 : advance
    const side = front ? -.208*Math.sign(x)*inward : .01*Math.sin(u)
    hinge(j,foot,[x+side,y,z+travel*advance],controls?.has(foot-2))
  }
  for (const slot of [25,26,33,34,35,36,37,38,39,40,41]) j.offset(slot,[0,0,0])
  for (const [i,[x,yaw,pitch,roll]] of flares.entries())
    j.offset(27+i,[yaw,pitch,roll],[x,0,0])
  return j.keys
}

export function footfallWalk(design,frames,duration,edition,path) {
  if (frames !== 351 || duration !== Math.fround(35/3)) throw Error('Invalid XRL0403 walk')
  const bones = controlPoints(design)
  const diagonal = hasDiagonalSupport(edition)
  const retained = { id:'xrl0403', path:design.path, bones, edition }
  const controls = walkControls(retained,path,frames,duration,rigs.xrl0403.scale)
  return sampleJoints(bones,(t,keys) => tread(bones,t,diagonal,keys),true,controls)
}
