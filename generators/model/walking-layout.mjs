import passengers from '../../spec/inventory/transport-motion.json' with { type: 'json' }
import movement from '../../spec/inventory/commander-movement.json' with { type: 'json' }
import experimental from '../../spec/inventory/experimental-frames.json' with { type: 'json' }
import light from '../../spec/inventory/light-walkers.json' with { type: 'json' }
import { hasCommanderMovement, hasExperimentalWalkers, hasLightWalkers, hasMovingPassengers } from '../../spec/inventory/edition.mjs'

const transport = new Map(Object.entries(movement).map(([id,rig]) => {
  const { slots,scale,point } = passengers[id]
  if (slots !== rig.slots || scale !== rig.scale || rig.frames.some(([i]) => i === point[0]))
    throw Error('Conflicting commander attachment on '+id)
  return [id,{ ...rig,frames:[...rig.frames,point].sort(([a],[b]) => a-b) }]
}))

export function walkingControls(id,edition) {
  if (transport.has(id) && hasMovingPassengers(edition)) return transport.get(id)
  if (light[id] && hasLightWalkers(edition)) return light[id]
  if (experimental[id] && hasExperimentalWalkers(edition)) return experimental[id]
  if (movement[id] && hasCommanderMovement(edition)) return movement[id]
}

export function walkingLayout(id,existing,{ scale,slots,frames,legs,arms = [],torso,clamps }) {
  const [configure,base] = existing ?? []
  const parents = base?.slice() ?? Array(slots)
  const controls = new Map()
  if (configure) configure((i, parent, name, p, q) => controls.set(i, [i,parent,name,p,q]))
  let last = -1
  for (const [i,parent,name,xyz,q] of frames) {
    if (!Number.isInteger(i) || !Number.isInteger(parent) || i <= last || i >= slots ||
        (i === 0 ? existing || parent !== -1 : parent < 0 || parent >= i) ||
        controls.has(i) && controls.get(i)[2] !== name)
      throw Error('Invalid walker control at '+id+' '+i)
    last = i
    parents[i] = parent
    controls.set(i,[i,parent,name,xyz.map(v => v/scale),q])
  }
  const rows = Array.from(controls.values()).sort(([a],[b]) => a-b)
  if (slots !== parents.length || (!existing && rows.length !== slots) ||
      new Set(rows.map(r => r[2])).size !== rows.length)
    throw Error('Invalid walker layout on '+id)
  for (const path of [...arms,...legs]) {
    if (path.some((i,k) => !controls.has(i) || k && parents[i] !== path[k-1]))
      throw Error('Incomplete walker limb on '+id)
  }
  if (arms.some(([i]) => parents[i] !== torso))
    throw Error('Detached walker arm on '+id)
  if (clamps && (clamps.length !== arms.length ||
      clamps.some((slot,i) => !controls.has(slot) || parents[slot] !== arms[i][1] || arms[i].includes(slot))))
    throw Error('Detached clamp on '+id)
  return [set => rows.forEach(row => set(...row)), parents]
}
