import heavy from '../../spec/inventory/heavy-mounts.json' with { type: 'json' }
import { hasArmBalance } from '../../spec/inventory/edition.mjs'
import { product, checkFrames } from './frames.mjs'
import { add, sub, mul, length, rotate, swing, turn, bend, skeleton, sampleJoints } from './joints.mjs'
import { walkControls } from './walk-controls.mjs'

const { scale, slots } = heavy.xsl0401
const moving = [1,3,4,9,10,11,12,13,14,15,16,17,18,19,20]
const radians = Math.PI/180
const yaw = a => [Math.cos(a/2),0,Math.sin(a/2),0]

const posture = new Map([
  [11,turn(5.54,-8.36,-1.85)], [12,turn(6.55,-16,-7.55)],
  [15,turn(-.48,-3.65,.1)], [16,turn(-1.41,.6,9.19)],
  [17,turn(-.48,2.98,-.15)], [18,turn(2.07,.87,-17.26)],
])

function guidedBend(start,end,upper,lower,pole,left) {
  const x = left ? 1.4573+.75*(start[0]-1.1849) : -1.4732+.625*(start[0]+1.1895)
  const radius = (span,point) => Math.sqrt(span**2-(x-point[0])**2)
  return bend([x,start[1],start[2]],[x,end[1],end[2]],
    radius(upper,start),radius(lower,end),[0,pole[1],pole[2]])
}

function step(bones,angle,balanced,controls) {
  const { keys, rest, bind, span, place, current, aim } = skeleton(bones,scale,controls)
  const shift = Math.sin(angle), rise = (balanced ? -1 : 1)*Math.cos(2*angle)
  const facing = turn(-.6+4.9*shift,.31*rise,-2.9+3*Math.cos(angle))
  const delta = [0,.123+.072*rise,.078+.04*Math.sin(2*angle)]
  place(1,product(bind(1),facing),add(bones[1].local,mul(delta,1/scale)))

  function leg(hip,knee,hinge,ankle,foot,s,x,z,travel,low,high,weight) {
    const start = current(hip).p
    const h = .5+.5*s*Math.cos(angle)
    const y = low+(high-low)*(h+weight*h*(1-h))
    const marker = [x,y,z+s*travel*shift]
    const end = add(marker,sub(rest(ankle),rest(foot)))
    const a = span(knee), b = span(hinge), c = span(ankle)
    if (controls?.has(hip)) {
      const forward = current(knee).p
      const [dx,dy,dz] = sub(end,forward)
      const reach = Math.sqrt((.995*(b+c))**2-dx*dx-dy*dy)
      if (!Number.isFinite(reach)) throw Error('Unreachable strider support')
      if (Math.abs(dz) > reach) end[2] = forward[2]+Math.sign(dz)*reach
      const back = bend(forward,end,b,c,[0,0,-1])
      aim(knee,hinge,forward,back)
      aim(hinge,ankle,back,end)
      place(ankle,bind(ankle))
      return
    }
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
    if (!controls) {
      const start = current(shoulder).p
      const end = [x,y+.249*rise,z+s*.263*shift]
      const joint = balanced
        ? guidedBend(start,end,span(elbow),span(tip),pole,s > 0)
        : bend(start,end,span(elbow),span(tip),pole)
      pointLink(shoulder,elbow,start,joint)
      pointLink(elbow,tip,joint,end)
    }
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

export function striderWalk(design,frames,duration,path) {
  if (design.id !== 'xsl0401' || frames !== 121 || duration !== 4)
    throw Error('Unexpected strider walk')
  checkFrames(design,slots)
  const {bones} = design
  const balanced = hasArmBalance(design.edition)
  const controls = walkControls(design,path,frames,duration,scale)
  if (controls)
    return sampleJoints(bones,(t,keys) => step(bones,2*Math.PI*t,balanced,keys),true,controls)
  let last, pose
  return moving.map(i => ({
    name:bones[i].name,
    sample(t) {
      if (t !== last) {
        pose = step(bones,t === 1 ? 0 : 2*Math.PI*t,balanced)
        last = t
      }
      return pose.get(i).slice()
    },
  }))
}
