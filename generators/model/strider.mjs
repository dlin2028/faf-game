import heavy from '../../spec/inventory/heavy-mounts.json' with { type: 'json' }
import { product, checkFrames, pitch } from './frames.mjs'
import { add, sub, mul, dot, length, unit, inverse, rotate, swing } from './joints.mjs'

const { scale, slots } = heavy.xsl0401
const moving = [1,3,4,9,10,11,12,13,14,15,16,17,18,19,20]
const radians = Math.PI/180
const yaw = a => [Math.cos(a/2),0,Math.sin(a/2),0]
const roll = a => [Math.cos(a/2),0,0,Math.sin(a/2)]

function turn(y,p,r) {
  return product(product(yaw(y*radians),pitch(p*radians)),roll(r*radians))
}

const posture = new Map([
  [11,turn(5.54,-8.36,-1.85)], [12,turn(6.55,-16,-7.55)],
  [15,turn(-.48,-3.65,.1)], [16,turn(-1.41,.6,9.19)],
  [17,turn(-.48,2.98,-.15)], [18,turn(2.07,.87,-17.26)],
])

function bend(start,end,a,b,pole) {
  const ray = sub(end,start)
  const d = length(ray)
  if (!(Math.abs(a-b) < d && d < a+b)) throw Error('Unreachable strider joint')
  const axis = unit(ray)
  const along = (a*a-b*b+d*d)/(2*d)
  const offset = unit(sub(pole,mul(axis,dot(axis,pole))))
  return add(start,add(mul(axis,along),mul(offset,Math.sqrt(Math.max(0,a*a-along*along)))))
}

function step(bones,angle) {
  const world = new Map()
  const keys = new Map()
  const rest = i => mul(bones[i].rest,scale)
  const bind = i => unit(bones[i].restRotation)
  const span = i => length(bones[i].local)*scale

  function place(i,orientation,local=bones[i].local) {
    const bone = bones[i]
    if (keys.has(i)) throw Error('Repeated strider joint')
    const parent = current(bone.parent)
    let rotation = bone.rotation
    if (orientation) {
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

  const shift = Math.sin(angle), rise = Math.cos(2*angle)
  const lean = product(yaw((-.6+4.9*shift)*radians),pitch(.31*rise*radians))
  const facing = product(lean,roll((-2.9+3*Math.cos(angle))*radians))
  const delta = [0,.123+.072*rise,.078+.04*Math.sin(2*angle)]
  place(1,product(bind(1),facing),add(bones[1].local,mul(delta,1/scale)))

  function leg(hip,knee,hinge,ankle,foot,s,x,z,travel,low,high,weight) {
    const start = current(hip).p
    const h = .5+.5*s*Math.cos(angle)
    const y = low+(high-low)*(h+weight*h*(1-h))
    const marker = [x,y,z+s*travel*shift]
    const end = add(marker,sub(rest(ankle),rest(foot)))
    const a = span(knee), b = span(hinge), c = span(ankle)
    const max = (a+b+c)*.995
    const [dx,dy,dz] = sub(end,start)
    const reach = Math.sqrt(Math.max(0,max*max-dx*dx-dy*dy))
    if (Math.abs(dz) > reach) end[2] = start[2]+Math.sign(dz)*reach
    const lower = length(sub(rest(ankle),rest(knee)))
    const stretch = length(sub(end,start))-.945*a
    const target = Math.min(.992*(b+c),Math.max(lower,stretch))
    const forward = bend(start,end,a,target,[0,0,1])
    const back = bend(forward,end,b,c,[0,0,-1])
    aim(hip,knee,start,forward)
    aim(knee,hinge,forward,back)
    aim(hinge,ankle,back,end)
    place(ankle,bind(ankle))
  }

  function guided(i) {
    return product(bones[i].rotation,posture.get(i))
  }

  function pointLink(i,next,from,to) {
    const frame = product(current(bones[i].parent).q,guided(i))
    const direction = rotate(frame,bones[next].local)
    place(i,product(swing(direction,sub(to,from)),frame))
  }

  function arm(shoulder,elbow,sight,tip,s,x,y,z,pole) {
    const start = current(shoulder).p
    const end = [x,y+.249*rise,z+s*.263*shift]
    const joint = bend(start,end,span(elbow),span(tip),pole)
    pointLink(shoulder,elbow,start,joint)
    pointLink(elbow,tip,joint,end)
    const chest = bones[shoulder].parent
    const neutral = product(product(bind(1),turn(-.6,0,-2.9)),bones[chest].rotation)
    const heading = product(product(neutral,guided(shoulder)),guided(sight))
    place(sight,product(yaw(s*3*shift*radians),heading))
  }

  leg(3,9,13,19,27,1,-.707,-.314,2.154,-.0558862,1.16848,-.16)
  leg(4,10,14,20,28,-1,.754,-.145,2.183,-.0146085,1.07441,.1)
  arm(11,15,16,25,1,1.724,4.37,3.233,[.272,-1.023,-.47])
  arm(12,17,18,26,-1,-1.551,4.435,3.566,[-.284,-1.094,-.225])
  return keys
}

export function striderWalk(design,frames,duration) {
  if (design.id !== 'xsl0401' || frames !== 121 || duration !== 4)
    throw Error('Unexpected strider walk')
  checkFrames(design,slots)
  const {bones} = design
  let last, pose
  return moving.map(i => ({
    name:bones[i].name,
    sample(t) {
      if (t !== last) {
        pose = step(bones,t === 1 ? 0 : 2*Math.PI*t)
        last = t
      }
      return pose.get(i).slice()
    },
  }))
}
