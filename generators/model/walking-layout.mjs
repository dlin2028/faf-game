import passengers from '../../spec/inventory/transport-motion.json' with { type: 'json' }
import movement from '../../spec/inventory/commander-movement.json' with { type: 'json' }
import experimental from '../../spec/inventory/experimental-frames.json' with { type: 'json' }
import light from '../../spec/inventory/light-walkers.json' with { type: 'json' }
import weapons from '../../spec/inventory/walking-weapons.json' with { type: 'json' }
import cargo from '../../spec/inventory/passengers.json' with { type: 'json' }
import { hasPairedWalk, hasCommanderMovement, hasExperimentalWalkers, hasLightWalkers, hasMovingPassengers } from '../../spec/inventory/edition.mjs'

const transport = new Map(Object.entries(movement).map(([id,rig]) => {
  const { slots,scale,point } = passengers[id]
  if (slots !== rig.slots || scale !== rig.scale || rig.frames.some(([i]) => i === point[0]))
    throw Error('Conflicting commander attachment on '+id)
  return [id,{ ...rig,frames:[...rig.frames,point].sort(([a],[b]) => a-b) }]
}))

function diagonalRig() {
  const { scale,slots,frames } = weapons.url0107
  const { point } = cargo.url0107
  const controls = [...frames,point]
  const legs = [], feet = []
  for (const i of [1,2,3,4]) {
    const x = i % 2 ? 1 : -1
    const z = i <= 2 ? 1 : -1
    legs.push([i,i+5])
    controls.push([i,0,'Lug'+i,[.115*x,.216,.135*z]])
    controls.push([i+5,i,'Lug'+(i+5),[.209*x,.054,.156*z]])
    feet.push([.35*x,.014,.236*z])
  }
  return {
    scale,slots,frames:controls.sort(([a],[b]) => a-b),
    torso:5,legs,feet,walk:'a001',intervals:20,bindings:[0,5,...legs.flat()],
  }
}

const diagonal = diagonalRig()

export function walkingControls(id,edition) {
  if (id === 'url0107' && hasPairedWalk(edition)) return diagonal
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
