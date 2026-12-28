import passengers from '../../spec/inventory/passengers.json' with { type: 'json' }
import { checkFrames, pitch, product } from './frames.mjs'
import { turn } from './joints.mjs'
import { walkRig } from './mounts.mjs'
import { hasBoundedLift, hasPairedWalk } from '../../spec/inventory/edition.mjs'
import { foldedLegs } from './light-walk.mjs'
import { passengerControls } from './passenger-controls.mjs'

const smooth = t => t*t*(3-2*t)
const fixed = (v,d) => d ? Math.fround(v+d) : v

function heldControl(bone,settings,edition) {
  const { i,name,local,rotation } = bone
  const adjustment = settings.adjust?.[i]
  const rest = [...local,...rotation].map((v,k) => fixed(v,adjustment?.[k]))
  const { lift,lean,scale } = settings
  if (lift && i === 0) {
    const { mean:[x,y,z],range } = lift
    const q = rest.slice(3)
    if (hasBoundedLift(edition)) {
      const [low,high] = lift.bounds
      const middle = (low+high)/2
      return { name, sample:t => [x,middle+(2*smooth(Math.min(1,2.5*t))-1)*range,z,...q] }
    }
    return { name, sample:t => [x,y+(2*smooth(t)-1)*range,z,...q] }
  }
  if (!lean?.[i-1]) return { name, sample:() => rest }
  const [shift,rise,angles,spread] = lean[i-1]
  return { name, sample(t) {
    const s = 2*smooth(t)-1
    const xyz = local.map((v,k) => v+(shift[k]+(k === 1 ? s*rise : 0))/scale)
    const offsets = angles.map((v,k) => v+s*spread[k]*(i === 1 && k === 1 ? -1 : 1))
    return [...xyz,...product(rotation,turn(...offsets))]
  } }
}

const chains = new Map([
  ['url0301',[[1,4,14,20],[2,5,15,22]]],
  ['url0303',[[2,7,12,16],[3,8,13,17]]],
  ['xel0305',[[2,5,8,10],[3,6,9,11]]],
  ['xsl0202',[[3,8,10,15],[4,9,11,16]]],
])

function tuck({ id,bones,legs,edition }) {
  if (id === 'url0107' && hasPairedWalk(edition)) return foldedLegs({ id,bones,edition })
  const rig = walkRig(id,edition)
  const links = chains.get(id) ?? rig.supports ?? legs.map(({ hip,knee,shoe }) => [hip,knee,shoe])
  const progress = id === 'uel0106' && hasBoundedLift(edition)
    ? t => smooth((1+7*t)/8)
    : smooth
  return links.flatMap(chain => {
    const direction = bones[chain[1]].rest[2] < bones[chain[0]].rest[2] ? -1 : 1
    const angles = chain.length === 4 ? [-.54,1.19,-.36,-.29] : [-.64,1.28,-.64]
    return chain.map((i,k) => {
      const { name,local,rotation,parent } = bones[i]
      if (k && parent !== chain[k-1]) throw Error('Invalid folding support on ' + id)
      return { name, sample:t => [...local,...product(rotation,pitch(direction*angles[k]*progress(t)))] }
    })
  })
}

function guards({ bones,dims }) {
  return [3,4].map(i => {
    const { name,local:[x,y,z],rotation } = bones[i]
    return { name, sample(t) {
      const s = smooth(t)
      return [x,y+.085*dims[1]*s,z-.046*dims[2]*s,...rotation]
    } }
  })
}

const unresolved = new Map([['xsl0101','torso'],['xsl0202','AttacPoint']])

export function passengerFold(design,path,frames,duration) {
  const { id,bones } = design
  const spec = passengers[id]
  if (!spec || path !== '/units/'+id+'/'+id+'_'+spec.action+'.sca' ||
      spec.frames !== frames || spec.duration !== duration ||
      bones[spec.attachment]?.name !== 'AttachPoint') throw Error('Invalid passenger action on ' + id)
  checkFrames(design,spec.slots)
  const tracks = spec.controls.map(i => heldControl(bones[i],spec,design.edition))
  tracks.push(...(id === 'xsl0104' ? guards(design) : tuck(design)))
  const missing = unresolved.get(id)
  if (missing) {
    if (bones.some(b => b.name === missing)) throw Error('Unexpected fold binding on ' + id)
    tracks.push({ name:missing, sample:() => [0,0,0,1,0,0,0] })
  }
  return passengerControls(design,path,frames,duration,spec,tracks)
}
