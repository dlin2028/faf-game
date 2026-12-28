import controls from '../../spec/inventory/transport-motion.json' with { type:'json' }
import { hasCarrierLift } from '../../spec/inventory/edition.mjs'
import { checkFrames, product } from './frames.mjs'
import { length, mul, sub, swing, turn, skeleton, sampleJoints } from './joints.mjs'
import { walkRig } from './mounts.mjs'
import { walkingControls } from './walking-layout.mjs'
import { stabilizers } from './line-walk.mjs'
import { passengerControls } from './passenger-controls.mjs'

const cylinders = [[1,4,10,14,5,15],[2,6,11,16,7,17]]
const down = [0,-1,0]
const ordered = ([mean,span],s,rise) => mean.map((v,i) => {
  if (rise && i === 1 && v > 0) return v+Math.min(v,span[i])*s
  return v+(v < 0 ? -1 : 1)*span[i]*s
})

function stowedHeight({ fold,release,scale },i) {
  const a = fold.controls[i]?.translation
  const b = release?.controls[i]?.translation
  if (!a || !b || Math.min(a[1][1],b[1][1])*scale < .001) return
  return Math.min(a[0][1]+a[1][1],b[0][1]+b[1][1])
}

function liftRoot({ height,lower,depth,returnDepth },release,t) {
  const u = release ? 1-t : Math.min(1,5*t)
  const s = u*u*(3-2*u)
  const low = release ? lower : height[0]
  const y = low+(height[1]-low)*s
  const travel = release && returnDepth ? returnDepth : depth
  const z = travel && (travel[0]+(travel[1]-travel[0])*s)
  return [y,z]
}

function passengerPose({ local,rotation },{ correction,translation,angles },s,stowed) {
  const shift = translation && ordered(translation,s,true)
  if (stowed !== undefined) {
    const low = Math.max(0,translation[0][1]-translation[1][1])
    shift[1] = low+(stowed-low)*(.5+.5*s)
  }
  const p = shift ? local.map((v,i) => v+shift[i]) : local
  const q = angles ? product(rotation,turn(...ordered(angles,s,false))) : rotation
  if (!correction) return [...p,...q]
  const rest = [...local,...rotation]
  return [...p,...q].map((v,i) => {
    const offset = correction[i]
    return offset === null ? v : offset === 0 ? rest[i] : Math.fround(rest[i]+offset)
  })
}

function lift([x,,z],amount) {
  const travel = Math.sin(amount)
  return swing(down,[x*travel,-Math.cos(amount),z*travel])
}

function clearingBend(upper,lower,axis,drop) {
  if (drop <= 0) return 0
  const height = -upper[1]-lower[1]
  const reach = (upper[0]-lower[0])*axis[0]+(upper[2]-lower[2])*axis[2]
  const span = Math.hypot(height,reach)
  return Math.acos(Math.max(-1,(height-drop)/span))-Math.atan2(reach,height)
}

function foldLeg(j,links,fraction) {
  const [hip,knee] = links
  const upper = sub(j.rest(knee),j.rest(hip))
  const lower = links.length > 2 && sub(j.rest(links[2]),j.rest(knee))
  const drop = j.rest(hip)[1]-j.current(hip).p[1]
  const flat = [upper[0],0,upper[2]]
  const size = length(flat)
  const axis = size > 1e-7 ? mul(flat,1/size) : [0,0,1]
  const clearance = lower ? clearingBend(upper,lower,axis,drop) : 0
  const bend = lift(axis,Math.max(clearance,.54*fraction))
  j.place(hip,product(bend,j.bind(hip)))
  if (lower) {
    j.place(knee,product(lift(axis,-Math.max(clearance,.52*fraction)),j.bind(knee)))
    for (const joint of links.slice(2)) j.place(joint,j.bind(joint))
  } else j.place(knee,j.bind(knee))
}

function alignPiston(j,upper,lower) {
  const from = sub(j.rest(lower),j.rest(upper))
  const to = sub(j.current(lower).p,j.current(upper).p)
  const delta = swing(from,to)
  j.place(upper,product(delta,j.bind(upper)))
  j.place(lower,product(delta,j.bind(lower)))
}

function supports(id,edition) {
  if (id === 'uel0303') return cylinders.map(row => row.slice(0,4))
  if (id === 'xsl0304') return stabilizers.map(row => row.slice(0,2))
  return walkingControls(id,edition)?.legs ?? walkRig(id,edition).legs
}

export function transportMotion(design,path,frames,duration) {
  const { id,bones,edition } = design
  const setting = controls[id]
  const release = path.endsWith('_aunfold.sca')
  const action = release ? setting?.release : setting?.fold
  const required = '/units/'+id+'/'+id+(release ? '_aunfold.sca' : '_afold.sca')
  if (!action || path !== required || action.frames !== frames || action.duration !== duration ||
      bones[setting.attachment]?.name !== 'AttachPoint') throw Error('Invalid transport action on '+id)
  checkFrames(design,setting.slots)
  const legs = supports(id,edition)
  const channels = Object.entries(action.controls).map(([key,values]) => [+key,values,stowedHeight(setting,key)])
  const tracks = sampleJoints(bones,t => {
    const u = t*t*(3-2*t)
    const fraction = release ? 1-u : u
    const moved = bones.slice()
    const pose = new Map()
    for (const [index,values,stowed] of channels) {
      const key = passengerPose(bones[index],values,2*fraction-1,stowed)
      if (index === 0 && setting.lift && hasCarrierLift(edition)) {
        const [y,z] = liftRoot(setting.lift,release,t)
        key[1] = y
        if (z !== undefined) key[2] = z
      }
      moved[index] = { ...bones[index],local:key.slice(0,3),rotation:key.slice(3) }
      pose.set(index,key)
    }
    const j = skeleton(moved,setting.scale)
    for (const chain of legs) foldLeg(j,chain,fraction)
    if (id === 'uel0303') for (const [,,,,a,b] of cylinders) alignPiston(j,a,b)
    for (const [index,key] of j.keys) {
      if (pose.has(index)) throw Error('Conflicting passenger control on '+id)
      pose.set(index,key)
    }
    return pose
  },false)
  for (const name of action.misses ?? []) {
    if (bones.some(b => b.name === name)) throw Error('Unexpected passenger binding on '+id)
    tracks.push({ name,sample:() => [0,0,0,1,0,0,0] })
  }
  return passengerControls(design,path,frames,duration,setting,tracks)
}
