import { hasCybranLegs, hasLineMounts, hasWaterline } from '../../spec/inventory/edition.mjs'
import { controlFrames, product } from './frames.mjs'

const cycle = 2 * Math.PI
const ease = t => t*t*(3-2*t)

function track(bone, action) {
  const {name,gaitLocal:local = bone.local} = bone
  return {
    name,
    sample(t) {
      const [x,y,z,angle=0,axis=0] = action(t)
      const rotation = [Math.cos(angle/2),0,0,0]
      rotation[axis+1] = Math.sin(angle/2)
      return [local[0]+x,local[1]+y,local[2]+z,...rotation]
    }
  }
}

const falls = new Map([
  ['/units/uel0106/uel0106_adeath01.sca',[9,.8]],
  ['/units/uel0106/uel0106_adeath02.sca',[9,.8]],
  ['/units/url0106/url0106_adeath01.sca',[15,14/30]],
  ['/units/url0106/url0106_adeath02.sca',[15,14/30]],
])

const cybranFalls = new Map([
  ['/units/drl0204/drl0204_adeath.sca',[51,5/3]],
  ['/units/drl0204/drl0204_adeath01.sca',[51,5/3]],
  ['/units/drl0204/drl0204_adeath02.sca',[51,5/3]],
  ['/units/xrl0403/xrl0403_adeath.sca',[76,2.5]],
])

const platformFalls = new Map()
for (const [id,variants] of [
  ['ual0303', [['01',34,1.1],['02',34,1.1]]],
  ['uel0303', [['01',35,3.4],['02',20,1.9]]],
  ['url0303', [['01',31,1],['02',31,1]]],
  ['xal0305', [['01',91,3],['02',91,3],['03',121,4]]],
  ['xel0305', [['',61,2],['02',71,70/30],['03',61,2]]],
  ['xsl0202', [['',61,2],['02',61,2],['03',49,1.6]]],
  ['xsl0304', [['01',61,2],['02',61,2],['03',81,80/30]]],
]) {
  for (const [suffix,count,seconds] of variants)
    platformFalls.set('/units/'+id+'/'+id+'_adeath'+suffix+'.sca',[count,seconds])
}

export function alignFall(path,frames,duration,motion,edition,retainedRoot) {
  const cybran = hasCybranLegs(edition) && cybranFalls.has(path)
  const platform = hasLineMounts(edition) && platformFalls.has(path)
  const timing = cybran ? cybranFalls.get(path) : platform ? platformFalls.get(path) : falls.get(path)
  if (!timing) return motion
  const id = path.split('/')[2]
  const root = id === 'xrl0403' ? retainedRoot : controlFrames(id,edition).get(0)
  if (!root || (id === 'xrl0403' && (root.name !== 'XRL0403' || root.parent !== -1)))
    throw Error('Missing fall root on '+id)
  const [fall] = motion
  const start = fall?.sample(0)
  if (frames !== timing[0] || duration !== Math.fround(timing[1]) ||
      motion.length !== 1 || fall?.name !== root.name ||
      ![0,0,0,1,0,0,0].every((v,i) => start[i] === v))
    throw Error('Unexpected fall on '+path)
  return [{
    name:fall.name,
    sample(t) {
      const pose = fall.sample(t)
      const q = pose.slice(3)
      const turn = platform || cybran ? product(q,root.rotation) : product(root.rotation,q)
      return [...root.local.map((v,i) => v+pose[i]),...turn]
    },
  }]
}

function step(upper, lower, height, length, phase) {
  const a = Math.hypot(upper[1],upper[2]), b = Math.hypot(lower[1],lower[2])
  const drop = -upper[1]-lower[1]
  const travel = Math.min(.124*length, .72*Math.sqrt((a+b)**2-drop**2))
  const startA = Math.atan2(upper[2],-upper[1]), startB = Math.atan2(lower[2],-lower[1])
  const acos = x => Math.acos(Math.min(1,Math.max(-1,x)))
  return t => {
    const angle = t*cycle + phase*Math.PI
    const z = travel*Math.sin(angle)
    const y = drop + height*(.0033-.072*Math.max(0,Math.cos(angle))**2)
    const d = Math.hypot(y,z)
    const thigh = Math.atan2(z,y)+acos((d*d+a*a-b*b)/(2*d*a))
    const shin = thigh-acos((d*d-a*a-b*b)/(2*a*b))
    const hipRotation = startA-thigh
    const lowerRotation = startB-shin
    return [hipRotation, lowerRotation-hipRotation, -lowerRotation]
  }
}

function gait(r, torsoFrame) {
  const {bones,dims:[,height,length]} = r
  const tracks = []
  for (const {hip,knee,shoe,lower,phase} of r.legs) {
    const ankle = shoe ? bones[shoe].local : lower.map((v,k)=>v*r.dims[k]-bones[knee].rest[k])
    const solve = step(bones[knee].local,ankle,height,length,phase)
    for (const [i,slot] of [hip,knee,shoe].entries()) {
      if (slot) tracks.push(track(bones[slot],t=>[0,0,0,solve(t)[i]]))
    }
  }
  if (r.torso) {
    const shift = t => [0,height*.009*(1-Math.cos(2*cycle*t)),0,.036*Math.sin(t*cycle),1]
    const torso = track(torsoFrame ?? bones[r.torso], shift)
    if (torsoFrame) {
      const sample = torso.sample
      torso.sample = t => {
        const pose = sample(t)
        return [...pose.slice(0,3), ...product(torsoFrame.rotation, pose.slice(3))]
      }
    }
    tracks.push(torso)
  }
  return tracks
}

function shoreGear({bones,struts,dims}) {
  const lift = .32*dims[1]
  const tracks = [track(bones[0],t => [0,lift*ease(t),0])]
  function hinge(slot,angle) {
    const {name,local,rotation,parent} = bones[slot]
    const q = bones[parent].restRotation
    const [w,x,y,z] = q.map(v => v/Math.hypot(...q))
    const axis = product(product([w,-x,-y,-z],[0,0,0,1]),[w,x,y,z]).slice(1)
    tracks.push({
      name,
      sample(t) {
        const a = angle*ease(t)/2
        const delta = [Math.cos(a),...axis.map(v => v*Math.sin(a))]
        return [...local,...product(delta,rotation)]
      },
    })
  }
  for (const {hip,knee,foot} of struts) {
    const [x,y] = bones[hip].rest
    const [kx,ky] = bones[knee].rest
    const [fx,fy] = bones[foot].rest
    const side = Math.sign(x)
    const upper = -side*.39
    const level = lift+y+(kx-x)*Math.sin(upper)+(ky-y)*Math.cos(upper)
    const reach = Math.hypot(fx-kx,fy-ky)
    if (!side || !(level>0 && level<reach)) throw RangeError('Invalid amphibious support')
    const angle = Math.atan2(side*(fx-kx),ky-fy)
    const lower = side*(Math.acos(level/reach)-angle)
    hinge(hip,upper)
    hinge(knee,lower-upper)
    hinge(foot,-lower)
  }
  return tracks
}

function landingGear(r) {
  if (r.linked && hasWaterline(r.edition)) return shoreGear(r)
  const height = r.dims[1]
  const tracks = [track(r.bones[0], t=>[0,.32*height*ease(t),0])]
  for (const {hip,knee,foot,side} of r.struts) {
    const a = side*.47, b = -side*.07
    const [dx,dy] = r.bones[knee].local
    const [ex,ey] = r.bones[foot].local
    const drop = .076*height
    const deployed = r.bones[hip].rest[1]+.32*height+dx*Math.sin(a)+(dy-drop)*Math.cos(a)
    const extension = -ey-(deployed+ex*Math.sin(b))/Math.cos(b)
    tracks.push(track(r.bones[hip], t=>[0,0,0,a*ease(t),2]))
    tracks.push(track(r.bones[knee], t=>[0,-drop*ease(t),0,(b-a)*ease(t),2]))
    tracks.push(track(r.bones[foot], t=>[0,extension*ease(t),0,-b*ease(t),2]))
  }
  return tracks
}

export function animate(r, path, generated, torsoFrame, fallRoot) {
  const { bones, dims:[width,height,length], kind, id } = r
  const eligible = generated ? bones : bones.filter(b => b.external)
  const root = eligible[0]
  const focus = !generated && root.i === 0 ? root :
    eligible.find(b => b.role === 'rotor') ?? eligible.find(b => b.role === 'panel') ?? root
  const clip = path.split('_').at(-1).slice(0,-4)
  if ((/walk/.test(clip) || /a00[15]/.test(clip)) && r.legs.length) return gait(r, torsoFrame)
  if (clip==='atransform02' && r.struts.length) return landingGear(r)
  if (/^afold(01)?$/.test(clip) && r.legs.length) {
    return r.legs.flatMap(({hip,knee,shoe}) => [hip,knee,shoe].filter(Boolean).map(slot =>
      track(bones[slot],t=>[0,0,0,(slot===knee ? 1.28 : -.64)*ease(t)])))
  }
  if (id==='xss0203' && clip==='aopen') {
    const mount = bones.find(b=>b.name==='AntiTorpedo')
    return [track(mount,t=>[0,-height*.058*(1-ease(t)),0])]
  }
  if (/death|sink/.test(clip)) {
    const side = /2$/.test(clip) ? -1 : 1
    const submerge = kind === 'ship' || clip.includes('sink')
    const depth = submerge ? 1.25 : .435
    const origin = fallRoot ? { name:fallRoot.name, local:[0,0,0] } : root
    return [track(origin,t=>[side*width*.117*ease(t),-height*depth*t*t,-length*.052*t,
      side*ease(t)*(submerge ? .596 : .95), /3$/.test(clip) ? 0 : 2])]
  }
  if (/pump|loop/.test(clip)) {
    return [track(focus,t=>[0,-.074*height*(1-Math.cos(t*cycle)),0,.086*Math.sin(t*cycle),1])]
  }
  if (/takeoff|land/.test(clip)) {
    const engines = bones.filter(b => b.role === 'engine')
    return (engines.length ? engines : [focus]).map(b => track(b,t => {
      const v = ease(clip==='aland' ? 1-t : t)
      return [0,height*.026*v,0,-v*(engines.length ? .419 : .061)]
    }))
  }
  if (clip === 'a001')
    return [track(root,t=>[0,.025*height*Math.sin(cycle*t),0,.024*Math.sin(t*cycle),2])]
  if (generated && (kind==='air' || kind==='builder')) {
    const panels = eligible.filter(b=>b.role==='panel').slice(0,2)
    if (panels.length) return panels.map(b=>track(b,t=>{
      const side = Math.sign(b.p[0])
      const f = 1-ease(t)
      if (kind==='air') return [0,0,0,side*.713*f,2]
      return [-side*width*.048*f,-height*.071*f,0,.42*f]
    }))
  }
  return [track(focus,t=> {
    const f = 1-ease(t)
    return [0,-height*(focus === root ? .033 : .14)*f,0,-f*(focus === root ? .046 : .356),1]
  })]
}
