import constraints from '../../spec/inventory/active-mounts.json' with { type: 'json' }
import walking from '../../spec/inventory/walking-weapons.json' with { type: 'json' }

export const walkingRigs = {
  uel0106: {
    legs:[[3,8,12],[2,7,11]], arms:[[10,18,6],[9,17,5]],
    vacant:[5,6], previous:{5:1,6:1}, other:{11:'Leg_Right_B03',12:'Leg_Left_B03'},
  },
  ual0106: { vacant:[], joints:{4:1,5:3,7:4,9:5} },
  url0106: { vacant:[], joints:{7:2,8:1}, other:{7:'Leg_Right_B02',8:'Leg_Left_B02'} },
  url0107: { vacant:[], joints:{3:1,4:2,6:3,7:4}, other:{11:'AttachPoint'} },
  xsl0101: { legs:[[2,3,6],[5,9,10]], vacant:[1], previous:{4:0} },
  xsl0104: { vacant:[1,13], previous:{2:0} },
}

const sources = {
  ueb1301: { vacant:[] },
  uas0302: { vacant:[12,13] },
  xas0306: { vacant:[5,6,7,8], other:{9:'Lug9',10:'Lug10'} },
  xsl0303: {
    vacant:[4,6], previous:{5:0,7:2,13:1,14:3},
    other:{8:'Lug8',9:'Lug9',10:'Exhaust_Center',12:'Lug12'},
  },
  xeb2306: { vacant:[3,4,5], previous:{6:2} },
  urb2104: { vacant:[4,6], previous:{5:3}, other:{2:'Floatation'} },
  xel0306: { vacant:[4], previous:{11:0,12:0,13:0} },
}

function layout(id) {
  const { frames, slots, scale } = constraints[id] ?? walking[id]
  const unit = id === 'xsl0303' ? Math.fround(scale) : scale
  const parents = Array(slots).fill(0)
  const rig = walkingRigs[id]
  if (rig?.joints) Object.assign(parents,rig.joints)
  for (const [hip,knee,foot] of rig?.legs ?? []) {
    parents[knee] = hip
    parents[foot] = knee
  }
  for (const [i,parent] of frames) parents[i] = parent
  function configure(set) {
    for (const [i,parent,name,point,orientation] of frames)
      set(i,parent,name,point.map(x => x/unit),orientation)
  }
  return [configure,parents]
}

export const mounts = new Map([...Object.keys(sources),...Object.keys(walkingRigs)].map(id => [id,layout(id)]))

export function checkMounts({ id,bones },points,linked = false) {
  const { vacant,previous,other } = sources[id] ?? walkingRigs[id]
  const parents = mounts.get(id)[1]
  if (bones.length !== parents.length) throw Error('Wrong mount count on ' + id)
  for (const [i,bone] of bones.entries()) {
    const empty = !linked && vacant.includes(i)
    const parent = linked ? parents[i] : previous?.[i] ?? (empty ? 0 : parents[i])
    const name = empty ? 'Lug'+i : points.get(i)?.name ?? other?.[i] ?? 'Lug'+i
    if (bone.i !== i || bone.parent !== parent || bone.name !== name)
      throw Error('Invalid mount on ' + id + ' at ' + i)
  }
}
