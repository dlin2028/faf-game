import { hasStrategicLaunches } from '../../spec/inventory/edition.mjs'
import { sampleControls } from './walk-controls.mjs'
import { siloCovers } from './silo-hull.mjs'
import charge from '../../spec/v2/actions/uab2305-aopen.json' with { type:'json' }
import launch from '../../spec/v2/actions/uab2305-alaunchsequence.json' with { type:'json' }
import vault from '../../spec/v2/actions/ueb2305-aopen.json' with { type:'json' }
import claws from '../../spec/v2/actions/urb2305-aactivate.json' with { type:'json' }
import spires from '../../spec/v2/actions/xsb2305-aopen.json' with { type:'json' }
import head from '../../spec/v2/actions/ual0401-aactivate.json' with { type:'json' }
import spider from '../../spec/v2/actions/url0402-aactivate.json' with { type:'json' }
import wake from '../../spec/v2/actions/xrl0403-awake.json' with { type:'json' }

const actions = new Map([
  [charge.clip, {action:charge, target:[12], scale:.9}],
  [launch.clip, {action:launch, target:[12], scale:.9}],
  [vault.clip, {action:vault, target:[5], scale:.04}],
  [claws.clip, {action:claws, target:[7], scale:.19}],
  [spires.clip, {action:spires, target:[10], scale:.04}],
  [head.clip, {action:head, target:[5,24,19,18], scale:.1}],
  [spider.clip, {action:spider, target:[35,36,37,5,8], scale:.0725}],
  [wake.clip, {action:wake, target:[1,4,7,10,13,42,22,23,18,19], scale:.057,
    inherited:[13,42,20,21,22,23,16,17,18,19]}],
])

const silos = new Map([launch,vault,claws,spires].map(a => {
  const parents = [-1,...Array(a.slot).fill(0)]
  if (a.unit === 'uab2305') parents[12] = 4
  const configure = set => {
    for (const {slot,parent,name,rest} of a.controls)
      set(slot,parent,name,rest.slice(0,3),rest.slice(3))
  }
  return [a.unit,[configure,parents]]
}))

export function siloLayout(id,edition) {
  if (hasStrategicLaunches(edition)) return silos.get(id)
}

export function activates(path,edition) {
  return hasStrategicLaunches(edition) && actions.has(path)
}

export function activationMotion(design,path,frames,duration) {
  const {id,bones,edition} = design
  const branch = actions.get(path)
  if (!branch || !hasStrategicLaunches(edition)) throw Error('Unknown activation '+path)
  const {action,scale,target} = branch
  if (action.model !== design.path || action.slot !== target[0] ||
      action.selector !== bones[action.slot]?.name || action.mode !== 'relative' ||
      action.order.join() !== 'X,Y,Z,QW,QX,QY,QZ')
    throw Error('Invalid activation controls on '+id)
  const sample = sampleControls(design,path,frames,duration,scale,[branch])
  const motion = [...sample(0).keys()].map(slot => ({
    name:bones[slot].name, sample:t => sample(t).get(slot).slice(),
  }))
  if (silos.has(id)) motion.push(...siloCovers(id,path,bones))
  return motion
}
