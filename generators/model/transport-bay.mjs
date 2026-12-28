import heavy from '../../spec/inventory/uea0104-transport.json' with { type:'json' }
import bays from '../../spec/inventory/transport-bays.json' with { type:'json' }
import weapons from '../../spec/v2/actions/uea0104.json' with { type:'json' }
import { hasExtendedWalk, hasTransportHooks, hasAirTransports } from '../../spec/inventory/edition.mjs'

const models = new Map()

function register(id,controls,parents) {
  for (const [slot,parent] of controls.frames) parents[slot] = parent
  const configure = set => {
    for (const [slot,parent,name,point,rotation] of controls.frames)
      set(slot,parent,name,point.map(x => x/controls.scale),rotation)
  }
  models.set(id,{ controls,layout:[configure,parents] })
}

register('uea0104',heavy,[-1,...Array(30).fill(0),5,0,0,0,0,10,0,0,27,0,0,30,
  ...Array(23).fill(0),31,31,8,9,36,39,39,28,29,42])
register('uaa0107',bays.uaa0107,[-1,...Array(10).fill(0)])
register('xsa0107',bays.xsa0107,[-1,...Array(15).fill(0)])
register('xsa0104',bays.xsa0104,[-1,0,0,0,0,2,3,...Array(30).fill(0),5,5,6,6,6])

function armedTransport() {
  const [cargo,prior] = models.get('uea0104').layout
  if (weapons.controls.length !== 28) throw Error('Incomplete weapon layout')
  const parents = prior.slice()
  const shared = new Set(heavy.frames.map(([slot]) => slot))
  for (const {slot,parent,rest} of weapons.controls) {
    if (!Number.isInteger(slot) || shared.has(slot) || slot >= parents.length || parent >= slot ||
        !shared.has(parent) || rest.length !== 7 || !rest.every(Number.isFinite) ||
        Math.abs(Math.hypot(...rest.slice(3))-1) > .00001)
      throw Error('Unexpected carrier weapon slot '+slot)
    parents[slot] = parent
    shared.add(slot)
  }
  return [set => {
    cargo(set)
    for (const {slot,parent,name,rest} of weapons.controls)
      set(slot,parent,name,rest.slice(0,3),rest.slice(3))
  },parents]
}
const armed = armedTransport()

export function bayLayout(id,edition) {
  if (id === 'uea0104' && hasExtendedWalk(edition)) return armed
  const active = id === 'uea0104' ? hasTransportHooks(edition) : hasAirTransports(edition)
  return active && models.get(id)?.layout
}

export function prepareBay(bones) {
  const controls = models.get(bones[0].name.toLowerCase())?.controls
  if (!controls) return false
  if (bones.length !== controls.slots) throw Error('Unexpected carrier size')
  for (const [slot,,name] of controls.frames) {
    const b = bones[slot]
    if (b.name !== name && (b.name !== 'Lug'+slot || b.role || b.external))
      throw Error('Occupied carrier control '+slot)
    b.name = name
  }
  return true
}

function corrected(rest,delta) {
  return rest.map((x,i) => delta?.[i] ? Math.fround(x+delta[i]) : x)
}

export function takeoff({ id,bones,edition },frames,duration) {
  const timing = heavy.takeoff
  if (id !== 'uea0104' || frames !== timing.frames || duration !== timing.duration)
    throw Error('Invalid carrier takeoff')
  const cargo = heavy.frames.map(([slot,parent,name]) => {
    const b = bones[slot]
    if (b.name !== name || b.parent !== parent) throw Error('Invalid takeoff binding '+slot)
    const pose = [...corrected(b.local,timing.corrections[slot]),...b.rotation]
    return { name,sample:() => pose }
  })
  if (!hasExtendedWalk(edition)) return cargo
  if (weapons.unit !== id || weapons.frames !== frames || weapons.duration !== duration ||
      weapons.clip !== '/units/uea0104/uea0104_atakeoff01.sca' || weapons.scale !== Math.fround(heavy.scale))
    throw Error('Invalid carrier weapon timing')
  for (const {slot,parent,name,channels} of weapons.controls) {
    if (bones[slot].name !== name || bones[slot].parent !== parent)
      throw Error('Invalid weapon binding '+slot)
    if ([10,30,36,42,70,75].includes(slot)) {
      if (channels !== null) throw Error('Unexpected lower gun motion')
      continue
    }
    if (!Array.isArray(channels) || channels.length !== 7 || !channels.every(Number.isFinite) ||
        Math.abs(Math.hypot(...channels.slice(3))-1) > .00001) throw Error('Invalid held pose')
    cargo.push({name,sample:() => channels.slice()})
  }
  return cargo
}

export function lightBay(action,frames,duration) {
  const expected = { aland:146, atakeoff:141 }[action]
  if (frames !== expected || Math.fround((frames-1)/30) !== duration)
    throw Error('Invalid light carrier action')
  const { scale,frames:controls,corrections } = bays.ura0107
  return controls.map(([slot,,name,point,rotation]) => {
    const rest = [...point.map(x => x/scale),...rotation].map(Math.fround)
    const pose = corrected(rest,corrections[slot])
    return { name,sample:() => pose }
  })
}
