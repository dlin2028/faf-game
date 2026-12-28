import { walkingControls, walkingLayout } from './walking-layout.mjs'
import { hasSupportTransfer, hasPairedWalk, hasActiveMounts, hasWalkingWeapons, hasSupportArms, hasHeavyMounts, hasLineMounts, hasCybranLegs, hasPassengerFolds, hasMovingPassengers } from '../../spec/inventory/edition.mjs'
import moving from '../../spec/inventory/transport-motion.json' with { type: 'json' }
import passengers from '../../spec/inventory/passengers.json' with { type: 'json' }
import cybran from '../../spec/inventory/cybran-legs.json' with { type: 'json' }
import line from '../../spec/inventory/line-mounts.json' with { type: 'json' }
import heavy from '../../spec/inventory/heavy-mounts.json' with { type: 'json' }
import supports from '../../spec/inventory/support-arms.json' with { type: 'json' }
import constraints from '../../spec/inventory/active-mounts.json' with { type: 'json' }
import walking from '../../spec/inventory/walking-weapons.json' with { type: 'json' }

const rocketRig = {
  legs:[[2,6,10],[3,8,11],[4,12,14],[5,9,15]],
  vacant:[1,16,17,18,19],
  previous:{2:0,3:0,4:0,5:0,7:0},
}

function rocketFrames() {
  const points = [
    [16,1,'Lug16',[-.173,.012,.026]],
    [17,1,'Lug17',[.173,.012,.026]],
    [18,7,'Lug18',[0,.096,.136]],
  ]
  for (const [i,[hip,knee,toe]] of rocketRig.legs.entries()) {
    const s = i%2 ? 1 : -1
    const row = i<2 ? 1 : -1
    points.push(
      [hip,1,'Lug'+hip,[s*.13,-.026,row*.132]],
      [knee,hip,'Lug'+knee,[s*.178,.03,row*.117]],
      [toe,knee,'Lug'+toe,[s*.019,-.242,row*.098]],
    )
  }
  return points
}

const lineRigs = {
  ual0303: {
    vacant:[15], previous:{4:2,5:3,7:4,8:5},
    supports:[[2,4,7],[3,5,8]], deck:0, width:.234, drop:.798,
  },
  uel0303: {
    vacant:[1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17],
    previous:{4:1,5:2,11:5,12:4,18:3,19:3,21:3,26:19},
  },
  url0303: {
    vacant:[2,3,4,5,7,8,9,10,11,12,13,16,17],
    previous:{4:2,5:3,7:4,8:5,14:1,15:1,19:6},
  },
  xal0305: {
    vacant:[1], previous:{2:0,3:0,4:1,5:3,6:0,8:4,9:5},
    supports:[[3,4,8],[5,6,9]], deck:1, width:.293, drop:1.001,
  },
  xel0305: {
    vacant:[2,3,5,6,8,9,10,11], previous:{5:2,6:3,8:5,9:6}, other:{12:'AttachPoint'},
  },
  xsl0202: {
    vacant:[1,8,9], previous:{2:0,3:0,4:0,10:3,11:4},
  },
  xsl0304: {
    vacant:[1,2,3,5,6,7,8,10,11], previous:{3:1,4:0,5:2,6:3,7:5},
  },
}

const tandem = {
  ...lineRigs.ual0303,
  supports:[[2,7,11],[3,8,12],[4,9,13],[5,10,14]],
}

function outriggers({ supports, deck, width, drop }) {
  if (!supports) return []
  return supports.flatMap(([hip,knee,sole],index) => {
    const s = index < supports.length/2 ? 1 : -1
    const z = supports.length === 4 ? index % 2 ? -1 : 1 : 0
    const make = (i,parent,...point) => [i,parent,'Lug'+i,point]
    return [
      make(hip,deck,s*width,-.052,z*.53),
      make(knee,hip,s*.088,-.47*(drop-.052),z ? -.26*z : -.207),
      make(sole,knee,0,-.53*(drop-.052),z ? .275*z : .222),
    ]
  })
}

const heavyRigs = {
  xrl0305: {
    vacant:[1,3,4,5,6,7,8,9,10,11,12,13,14,17],
    previous:{2:0,4:1,5:3,8:4,9:5},
  },
  xsl0401: {
    vacant:[5,6,13,14,19,20,21,22,23,24],
    previous:{2:0,3:0,4:0,8:2,11:2,12:2,16:2,18:2,27:9,28:10,29:16,30:18},
    joints:{22:17,23:17},
  },
}

const supportRigs = {
  ual0301: {
    support:supports.ual0301,
    vacant:[6,7,11,12,15], previous:{13:3,14:3},
    legs:[[1,4,9],[2,5,10]], other:{8:'Turbine',9:'Leg_Left_B03',10:'Leg_Right_B03'},
  },
  uel0301: {
    support:supports.uel0301,
    vacant:[6,7,13,14,17,18], previous:{9:0,15:3,16:3,19:0,24:15},
    legs:[[1,4,11],[2,5,12]], joints:{10:3}, other:{8:'SAM',10:'Jetpack',11:'Leg_Left_B03',12:'Leg_Right_B03'},
  },
  url0301: {
    support:supports.url0301,
    vacant:[11,12,16,17,18,24,25,26,27,38,40], previous:{10:0,13:0,23:3,28:3,29:3,39:23},
    legs:[[1,4,20,14],[2,5,22,15]], joints:{9:3},
    other:{6:'Torpedo',7:'Turbine',8:'Rez_Protocol',9:'Power_Pack',20:'Right_Foot02',22:'Left_Foot02'},
  },
  xsl0301: {
    support:supports.xsl0301,
    vacant:[1,15], previous:{2:0,3:0,4:0}, legs:[[3,8,10],[4,9,11]], joints:{3:1,4:1},
    other:{3:'Left_Leg_B01',4:'Right_Leg_B01',8:'Left_Leg_B02',9:'Right_Leg_B02',10:'Left_Foot',11:'Right_Foot'},
  },
}

export function walkRig(id,edition) {
  if (id === 'ual0303' && hasSupportTransfer(edition)) return tandem
  if (id === 'drl0204') return hasCybranLegs(edition) ? rocketRig : undefined
  if (lineRigs[id]) return hasLineMounts(edition) ? lineRigs[id] : undefined
  if (heavyRigs[id]) return hasHeavyMounts(edition) ? heavyRigs[id] : undefined
  if (supportRigs[id]) return hasSupportArms(edition) ? supportRigs[id] : undefined
  if (hasWalkingWeapons(edition)) return walkingRigs[id]
}

export function mounted(id,edition) {
  return sources[id] ? hasActiveMounts(edition) : !!walkRig(id,edition)
}

const walkingRigs = {
  drl0204:rocketRig,
  ...lineRigs,
  ...heavyRigs,
  ...supportRigs,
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

function layout(id,point,platform = lineRigs[id]) {
  const { frames:rest, slots, scale } = constraints[id] ?? walking[id] ?? supports[id] ?? heavy[id] ?? line[id] ?? cybran[id]
  const existing = id === 'drl0204' ? rest.concat(rocketFrames()) :
    platform ? rest.concat(outriggers(platform)) : rest
  const frames = point ? [...existing,point] : existing
  const unit = id === 'xsl0303' ? Math.fround(scale) : scale
  const parents = Array(slots).fill(0)
  const rig = walkingRigs[id]
  if (rig?.joints) Object.assign(parents,rig.joints)
  for (const [hip,knee,foot,shoe = foot] of rig?.legs ?? []) {
    parents[knee] = hip
    parents[shoe] = knee
    if (foot !== shoe) parents[foot] = shoe
  }
  for (const [i,parent] of frames) parents[i] = parent
  function configure(set) {
    for (const [i,parent,name,point,orientation] of frames)
      set(i,parent,name,point.map(x => x/unit),orientation)
    if (id === 'xsl0401') {
      const [x,y,z] = frames.find(([i]) => i === 26)[3].map(v => v*.78)
      set(22,17,'Top_Claw',[x,y+.17,z].map(v => v/unit))
      set(23,17,'Bottom_Claw',[x,y-.17,z].map(v => v/unit))
    }
  }
  return [configure,parents]
}

export const mounts = new Map([...Object.keys(sources),...Object.keys(walkingRigs)].map(id => [id,layout(id)]))

const occupied = new Map(Object.entries({ ...passengers,...moving })
  .filter(([id,r]) => r.point && mounts.has(id))
  .map(([id,{ point, slots, scale }]) => {
    const source = walking[id] ?? supports[id] ?? line[id]
    if (source.slots !== slots || source.scale !== scale ||
        source.frames.some(([i]) => i === point[0])) throw Error('Conflicting passenger point on ' + id)
    return [id,layout(id,point)]
  }))

function passenger(id,edition) {
  if (hasMovingPassengers(edition) && moving[id]) return moving[id]
  if (hasPassengerFolds(edition)) return passengers[id]
}

export function mountLayout(id,edition) {
  if (id === 'ual0303' && hasSupportTransfer(edition))
    return layout(id,passenger(id,edition).point,tandem)
  if (id === 'url0107' && hasPairedWalk(edition))
    return walkingLayout(id,undefined,walkingControls(id,edition))
  return passenger(id,edition)?.point ? occupied.get(id) : mounts.get(id)
}

export function checkMounts({ id,bones },points,linked = false,edition) {
  const { vacant,previous,other } = sources[id] ?? walkingRigs[id]
  const parents = linked ? mountLayout(id,edition)[1] : mounts.get(id)[1]
  const socket = passenger(id,edition)?.point?.[0] ?? -1
  if (bones.length !== parents.length) throw Error('Wrong mount count on ' + id)
  for (const [i,bone] of bones.entries()) {
    const empty = !linked && (vacant.includes(i) || (i === socket && !other?.[i]))
    const parent = linked ? parents[i] : previous?.[i] ?? (empty ? 0 : parents[i])
    const name = empty ? 'Lug'+i : points.get(i)?.name ?? other?.[i] ?? 'Lug'+i
    if (bone.i !== i || bone.parent !== parent || bone.name !== name)
      throw Error('Invalid mount on ' + id + ' at ' + i)
  }
}
