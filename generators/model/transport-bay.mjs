import heavy from '../../spec/inventory/uea0104-transport.json' with { type:'json' }
import bays from '../../spec/inventory/transport-bays.json' with { type:'json' }
import { hasTransportHooks, hasAirTransports } from '../../spec/inventory/edition.mjs'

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

export function bayLayout(id,edition) {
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

export function takeoff({ id,bones },frames,duration) {
  const timing = heavy.takeoff
  if (id !== 'uea0104' || frames !== timing.frames || duration !== timing.duration)
    throw Error('Invalid carrier takeoff')
  return heavy.frames.map(([slot,parent,name]) => {
    const b = bones[slot]
    if (b.name !== name || b.parent !== parent) throw Error('Invalid takeoff binding '+slot)
    const pose = [...corrected(b.local,timing.corrections[slot]),...b.rotation]
    return { name,sample:() => pose }
  })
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
