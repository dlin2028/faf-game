import { hasStrategicLaunches, hasStructureUpgrades, hasFiringPaths, hasBeamOrigins, hasSorties, hasFixedFire } from '../../spec/inventory/edition.mjs'
import { sampleControls } from './walk-controls.mjs'
import { siloCovers } from './silo-hull.mjs'
import { tacticalCovers } from './tactical-hull.mjs'
import serpentine from '../../spec/v2/actions/uab2108-aopen.json' with { type:'json' }
import cruise from '../../spec/v2/actions/ueb2108-aopen.json' with { type:'json' }
import split from '../../spec/v2/actions/xsb2108-aopen.json' with { type:'json' }
import charge from '../../spec/v2/actions/uab2305-aopen.json' with { type:'json' }
import launch from '../../spec/v2/actions/uab2305-alaunchsequence.json' with { type:'json' }
import vault from '../../spec/v2/actions/ueb2305-aopen.json' with { type:'json' }
import claws from '../../spec/v2/actions/urb2305-aactivate.json' with { type:'json' }
import spires from '../../spec/v2/actions/xsb2305-aopen.json' with { type:'json' }
import head from '../../spec/v2/actions/ual0401-aactivate.json' with { type:'json' }
import spider from '../../spec/v2/actions/url0402-aactivate.json' with { type:'json' }
import wake from '../../spec/v2/actions/xrl0403-awake.json' with { type:'json' }
import pod from '../../spec/v2/actions/xeb0104-aupgrade.json' with { type:'json' }
import low from '../../spec/v2/actions/urb4202-aopen.json' with { type:'json' }
import middle from '../../spec/v2/actions/urb4204-aopen.json' with { type:'json' }
import high from '../../spec/v2/actions/urb4205-aopen.json' with { type:'json' }
import top from '../../spec/v2/actions/urb4206-aopen.json' with { type:'json' }

import focus from '../../spec/v2/actions/uab2204-aactivate.json' with { type:'json' }
import iris from '../../spec/v2/actions/uab4302-aopen.json' with { type:'json' }
import guard from '../../spec/v2/actions/ueb4302-aopen.json' with { type:'json' }
import needle from '../../spec/v2/actions/urb4302-aopen.json' with { type:'json' }
import bow from '../../spec/v2/actions/xsb4302-aopen.json' with { type:'json' }
import battery from '../../spec/v2/actions/url0401-aopen.json' with { type:'json' }
import truck from '../../spec/v2/actions/uel0111-aopen01.json' with { type:'json' }
import reload from '../../spec/v2/actions/xsl0111-areload.json' with { type:'json' }
import gun from '../../spec/v2/actions/uel0304-aactivate.json' with { type:'json' }
import landing from '../../spec/v2/actions/ura0401-aland.json' with { type:'json' }
import dome from '../../spec/v2/actions/uab4201-aopen.json' with { type:'json' }

const fixed = new Map([
  [focus.clip, {action:focus, target:[17], scale:.14}],
  [iris.clip, {action:iris, target:[1], scale:.1}],
  [guard.clip, {action:guard, target:[4], scale:1.4}],
  [needle.clip, {action:needle, target:[5], scale:.1}],
  [bow.clip, {action:bow, target:[8], scale:.05}],
  [battery.clip, {action:battery, target:[28], anchors:[8], scale:.1}],
])

export function keepsPanel(path) {
  return fixed.has(path) && path!==battery.clip
}

const mobile = new Map([
  [truck.clip, {action:truck, target:[7], scale:.1}],
  [reload.clip, {action:reload, target:[2], scale:.057}],
  [gun.clip, {action:gun, target:[10], scale:.035}],
])

const defense = new Map([
  [landing.clip, {action:landing, target:[33,34,35,36,37,38,39,40], scale:.2}],
  [dome.clip, {action:dome, target:[4], scale:.05}],
])

const tactical = new Map([
  [serpentine.clip, {action:serpentine, target:[6], scale:.04}],
  [cruise.clip, {action:cruise, target:[3], scale:.04}],
  [split.clip, {action:split, target:[8], scale:.05}],
])

const shields = [low,middle,high,top]
const upgrades = new Map([
  [pod.clip, {action:pod, target:[5], inherited:[5], scale:.05}],
  ...shields.map(action => [action.clip, {action, target:[2], scale:.2}]),
])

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

export function shieldLayout(id,edition) {
  if (!hasStructureUpgrades(edition)) return
  const source = id === 'urb4207' ? top : shields.find(action => action.unit === id)
  if (!source) return
  const configure = set => {
    for (const {slot,parent,name,rest} of source.controls)
      set(slot,parent,slot === 0 ? id.toUpperCase() : name,rest.slice(0,3),rest.slice(3))
  }
  return [configure,[-1,...Array(11).fill(0)]]
}

export function siloLayout(id,edition) {
  if (hasStrategicLaunches(edition)) return silos.get(id)
}

export function activates(path,edition) {
  return (hasStrategicLaunches(edition) && actions.has(path)) ||
    (hasStructureUpgrades(edition) && upgrades.has(path)) ||
    (hasFiringPaths(edition) && tactical.has(path)) ||
    (hasBeamOrigins(edition) && defense.has(path)) ||
    (hasSorties(edition) && mobile.has(path)) ||
    (hasFixedFire(edition) && fixed.has(path))
}

export function activationMotion(design,path,frames,duration) {
  const {id,bones,edition} = design
  if (!activates(path,edition)) throw Error('Unknown activation '+path)
  const branch = actions.get(path) ?? upgrades.get(path) ?? tactical.get(path) ??
    defense.get(path) ?? mobile.get(path) ?? fixed.get(path)
  const {action,scale,target} = branch
  if (action.model !== design.path || action.slot !== (action === landing ? 38 : target[0]) ||
      action.selector !== bones[action.slot]?.name || action.mode !== 'relative' ||
      action.order.join() !== 'X,Y,Z,QW,QX,QY,QZ')
    throw Error('Invalid activation controls on '+id)
  const sample = sampleControls(design,path,frames,duration,scale,[branch])
  const motion = [...sample(0).keys()].map(slot => ({
    name:bones[slot].name, sample:t => sample(t).get(slot).slice(),
  }))
  if (tactical.has(path)) motion.push(...tacticalCovers(id,path,bones))
  if (silos.has(id)) motion.push(...siloCovers(id,path,bones))
  return motion
}
