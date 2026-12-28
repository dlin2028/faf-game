import { hasMeasuredWalk } from '../../spec/inventory/edition.mjs'
import head from '../../spec/v2/actions/ual0401.json' with { type:'json' }
import pod from '../../spec/v2/actions/uel0301.json' with { type:'json' }
import turret from '../../spec/v2/actions/url0001.json' with { type:'json' }
import muzzle from '../../spec/v2/actions/url0402.json' with { type:'json' }

const walks = new Map([
  ['ual0401',{action:head, target:5}],
  ['uel0301',{action:pod, target:19, inherited:[19]}],
  ['url0001',{action:turret, target:7}],
  ['url0402',{action:muzzle, target:35}],
])
const f = Math.fround

export function walkControls({id,bones,edition},path,frames,duration,scale) {
  if (!hasMeasuredWalk(edition) || !walks.has(id)) return
  const {action,target,inherited=[]} = walks.get(id)
  if (action.unit !== id || action.slot !== target || path !== action.clip ||
      frames !== action.frames || duration !== f(action.duration) || f(scale) !== f(action.scale))
    throw Error('Unexpected walk parameters on '+id)
  const active = []
  let prior = -1
  for (const {slot,parent,name,rest,channels} of action.controls) {
    const bone = bones[slot]
    if (!Number.isInteger(slot) || slot <= prior || parent !== prior || bone?.name !== name || bone.parent !== parent ||
        rest.length !== 7 || !rest.every(Number.isFinite) ||
        ![...bone.local,...bone.rotation].every((x,i) => Object.is(f(x),f(rest[i]))))
      throw Error('Invalid walk attachment on '+id+' at '+slot)
    prior = slot
    if (inherited.includes(slot) !== (channels === null)) throw Error('Wrong walk binding on '+id+' at '+slot)
    if (channels === null) continue
    if (!Array.isArray(channels) || channels.length !== 7 || channels.some(c =>
      Array.isArray(c) ? c.length !== frames || !c.every(Number.isFinite) : !Number.isFinite(c)))
      throw Error('Invalid walk sample count on '+id+' at '+slot)
    active.push([slot,channels])
  }
  if (prior !== action.slot) throw Error('Incomplete walk path on '+id)
  const samples = Array.from({length:frames},(_,i) => {
    const pose = new Map()
    for (const [slot,channels] of active) {
      const key = channels.map(c => f(Array.isArray(c) ? c[i] : c))
      if (!key.every(Number.isFinite) || Math.abs(Math.hypot(...key.slice(3))-1) > .00001)
        throw Error('Invalid walk transform on '+id+' at '+slot)
      pose.set(slot,key)
    }
    return pose
  })
  return t => {
    const index = Math.round(t*(frames-1))
    if (!samples[index] || t !== index/(frames-1)) throw Error('Expected an integral writer phase')
    return samples[index]
  }
}
