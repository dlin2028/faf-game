import { isDeepStrictEqual } from 'node:util'
import { productionModel, transferModel, boardingLayout, contactLayout, contactPoints, movementPoints, hasBoardingModel, hasContactModel } from './contact-actions.mjs'
import { impactLayout } from './impact-frames.mjs'
import waterline from '../../spec/inventory/amphibious.json' with { type:'json' }
import vehicles from '../../spec/inventory/vehicle-controls.json' with { type:'json' }
import riotGun from '../../spec/inventory/riotgun.json' with { type:'json' }
import heavyTank from '../../spec/inventory/paired-tank.json' with { type:'json' }
import emplacements from '../../spec/inventory/uef-emplacements.json' with { type:'json' }
import launches from '../../spec/inventory/air-and-artillery.json' with { type:'json' }
import { hasExtendedWalk, hasTargetMotion, hasVehicleMounts, hasWaterline } from '../../spec/inventory/edition.mjs'
import builder from '../../spec/inventory/uel0208-engineer.json' with { type: 'json' }
import { hasNavalTargets, hasActiveMounts, hasEngineerArm } from '../../spec/inventory/edition.mjs'
import weapons from '../../spec/inventory/attachment-constraints.json' with { type: 'json' }
import docking from '../../spec/inventory/docking-constraints.json' with { type: 'json' }
import { firingPath, alignLaunchSlots } from './fire-paths.mjs'
import { firingLayouts } from './firing.mjs'
import { hasStructureUpgrades } from '../../spec/inventory/edition.mjs'
import { siloLayout, shieldLayout } from './activation.mjs'
import { bayLayout } from './transport-bay.mjs'
import { shuttle } from './shuttle.mjs'
import { escorts, submarines, checkSubmarine } from './escorts.mjs'
import { flightWeapons, targetedCarrier } from './flight.mjs'
import { gateLaunch } from './gate.mjs'
import { walkingControls, walkingLayout } from './walking-layout.mjs'
import { commanders } from './commanders.mjs'
import { defenses, sites, prepareDefense, checkDefense, gunLayout } from './defense.mjs'
import cybran from '../../spec/inventory/cybran-legs.json' with { type: 'json' }
import line from '../../spec/inventory/line-mounts.json' with { type: 'json' }
import { mounts, mountLayout, checkMounts, mounted, walkRig } from './mounts.mjs'

const round = Math.fround
const identity = [1,0,0,0]
const origin = [0,0,0]
const epsilon = 2 ** -22
const add = (a,b) => a.map((x,i) => x + b[i])
const up = [docking.down[0], -docking.down[1], 0, 0]

export function product([w,x,y,z], [a,b,c,d]) {
  return [w*a-x*b-y*c-z*d, w*b+x*a+y*d-z*c, w*c+y*a+z*b-x*d, w*d+z*a+x*c-y*b]
}

export function pitch(angle) {
  return [Math.cos(angle/2), Math.sin(angle/2), 0, 0]
}

export function frame(parent, local, rotation) {
  const q = parent?.restRotation ?? identity
  const length = Math.hypot(...q)
  const unit = q.map(x => x / length)
  const [w,x,y,z] = unit
  const offset = product(product(unit, [0,...local]), [w,-x,-y,-z]).slice(1)
  return { rest: add(parent?.rest ?? origin, offset), restRotation: product(q, rotation) }
}

function reparent(bone,parent) {
  const [w,x,y,z] = parent.restRotation
  const length = Math.hypot(w,x,y,z)
  const inverse = [w,-x,-y,-z].map(v => v/length)
  const forward = parent.restRotation.map(v => v/length)
  const offset = bone.rest.map((v,i) => v-parent.rest[i])
  bone.parent = parent.i
  bone.local = product(product(inverse,[0,...offset]),forward).slice(1).map(round)
  bone.rotation = product(inverse,bone.rotation ?? identity).map(round)
}

function destroyer(set) {
  const e = epsilon
  const { hullX, fore, phalanx, aft, ports } = weapons.xes0307
  set(0, -1, 'XES0307', [hullX,0,0], [1-e/4,e/4,0,0])
  set(1, 0, 'Front_Turret02', fore.yaw)
  set(2, 0, 'Front_Turret01', phalanx.yaw)
  set(3, 0, 'Back_Turret', aft.yaw, [6.11217891e-14,1.94707184e-7,-1,3.13916473e-7])
  set(4, 1, 'Front_Turret02_Barrel01', fore.pitch, [1,e,-e+e*e,-e*e+e**3])
  set(5, 2, 'Front_Turret01_Barrel01', phalanx.pitch)
  set(6, 3, 'Back_Turret_Barrel', aft.pitch, [1,e,-2.04402603e-16,-1.97646664e-22])

  const starboard = [.707106709,0,.707106829,0]
  const port = [.707106888,-5.76011665e-8,-.70710665,5.76011665e-8]
  for (const [index, slots] of [[10,8],[9,7]].entries()) {
    const { x,y,z } = ports[index]
    set(slots[0], 0, 'Projectile0'+(index+1), [x[0],y,z], starboard)
    set(slots[1], 0, 'Projectile0'+(4-index), [x[1],y,z], port)
  }

  function pair(start, parent, prefix, { first, separation }, q) {
    set(start, parent, prefix+'01', first, q)
    set(start+1, parent, prefix+'02', add(first.map(round), separation), q)
  }
  pair(14, 4, 'Front_Turret02_Muzzle', fore, [1,-e,e,-e*e])
  set(16, 5, 'Front_Turret01_Muzzle01', phalanx.fire)
  pair(17, 6, 'Back_Turret_Muzzle', aft, [1,0,0,-7.91278985e-23])
}

function headBeam(set) {
  const w = weapons.ual0401
  const chain = [
    [0,-1,'UAL0401',w.lift], [2,0,'Torso',w.torso],
    [5,2,'Head',w.head], [18,5,'Head_Muzzle',w.aim],
  ]
  for (const [i,[slot,parent,name,point]] of chain.entries()) {
    const q = pitch(w.pitchDegrees[i] * Math.PI / 180)
    set(slot, parent, name, point.map(x => x * 10), q.map(x => x * w.norm[i]))
  }
}

function centerBeam(set) {
  const w = weapons.url0402
  const chain = [
    [0,-1,'URL0402',w.lift], [1,0,'Center_Turret_B01',w.support],
    [10,1,'Center_Turret',w.center], [35,10,'Center_Turret_Muzzle',w.fire],
  ]
  for (const [i,[slot,parent,name,point]] of chain.entries()) {
    const axis = w.microradians[i].map(n => n / 1e6)
    const angle = Math.hypot(...axis)
    const q = [Math.cos(angle/2), ...axis.map(x => x / angle * Math.sin(angle/2))]
    set(slot, parent, name, point.map(x => x / round(.0725)), q.map(x => x * (1+w.normCorrection[i])))
  }
}

function satellite(set) {
  const s = docking.satellite
  set(0, -1, 'XEA0002', [s.offset,0,0], [1,s.tilt,0,0])
  set(1, 0, 'Turret_Pivot', s.pivot, s.pivotRotation)
  for (const [index,slot] of [6,3,5,4].entries()) set(slot, 1, 'Shell0'+(index+1))
  set(7, 1, 'Turret_Barrel01', s.base, [1,s.tilt*2,0,0])
  set(11, 7, 'Turret_Barrel02', s.stem)
  set(17, 11, 'Turret_Barrel_Muzzle', s.tip, [1,s.tipTilt,0,0])
}

function platform(set, high, measured = false) {
  const socket = measured ? up.with(2,-0) : up
  const p = docking.platform
  set(0, -1, high ? 'XEB0204' : 'XEB0104', origin, docking.level)
  set(1, 0, 'B01', high ? p.high : p.low, docking.down)
  set(2, 1, 'B04_Tower', p.tower)
  set(3, 1, 'B03_Door')
  set(4, 1, 'B02_Door')
  set(5, 1, 'AttachSpecial01', high ? p.first.with(2,p.upperZ) : p.first, socket)
  set(6, 1, 'AttachSpecial02', p.second, high ? socket : up)
}

function drone(set) {
  const d = docking.drone
  set(0, -1, 'XEA3204', origin, docking.level)
  set(2, 0, 'Arm', d.arm, [d.cos,d.sines[0],0,0])
  set(4, 2, 'Arm_Nozzle', d.nozzle, [d.cos,d.sines[1],0,0])
  set(7, 4, 'Arm_Muzzle', d.muzzle, [1,0,d.tipYaw,0])
}

function engineer(set) {
  const e = epsilon
  set(0, -1, 'UEL0301', [-.269158244,6.01499987,-1.72718787], [1-e/4,-1.68587391e-7,0,0])
  set(3, 0, 'Torso', [7*e/8,.044675868,.0793408081], [1,-e,0,0])
  set(18, 0, 'AttachPoint', [-e/8,4.80732489,-2.2923367], [1,e,0,0])
  set(19, 3, 'AttachSpecial01', [1.83030283,3.57286119,-.230156913], [1,e,0,0])
}

function buildArm(set) {
  for (const [slot,parent,name,point,rotation] of builder.frames)
    set(slot,parent,name,point.map(x => x/builder.scale),rotation)
}

const staticMounts = { ...vehicles, ...launches, ...emplacements, ...heavyTank, ...riotGun }
const hullHeights = { uel0203:4.25, uel0101:4.2, uel0201:5.1, uel0103:4.9, uel0104:5.35, uel0202:4.9 }

function vehicleMount(id) {
  return set => {
    for (const row of staticMounts[id]) set(...row)
  }
}

const layouts = new Map([
  ['uel0203',[vehicleMount('uel0203'),[-1,0,1,0,0,0,0,0,2,2]]],
  ['ueb2101',[vehicleMount('ueb2101'),[-1,0,1,2]]],
  ['ueb2104',[vehicleMount('ueb2104'),[-1,0,0,1,3,3]]],
  ['uea0102',[vehicleMount('uea0102'),[-1,0,0,0,0,0]]],
  ['uel0103',[vehicleMount('uel0103'),[-1,0,1,2,0,0,0,3]]],
  ['uel0104',[vehicleMount('uel0104'),[-1,0,1,0,0,0,2,2]]],
  ['uel0101',[vehicleMount('uel0101'),[-1,0,1,0,0,2]]],
  ['uel0201',[vehicleMount('uel0201'),[-1,0,1,0,0,0,2]]],
  ['uel0208', [buildArm, [-1,0,0,0,2,4,5,0,0,0,0,0,0,6,6]]],
  ...firingLayouts,
  ...escorts,
  ...flightWeapons,
  ...commanders,
  ['urb0304',gateLaunch],
  ...submarines,
  ...defenses,
  ['xes0307', [destroyer, [-1,0,0,0,1,2,3,0,0,0,0,0,0,0,4,4,5,6,6]]],
  ['ual0401', [headBeam, [-1,0,0,0,1,2,2,0,0,2,3,0,6,9,0,0,0,5,5,4,12,0,13,0,10]]],
  ['url0402', [centerBeam, [-1,0,0,0,0,0,0,0,0,0,1,2,3,0,0,0,0,0,0,0,13,14,15,16,17,18,11,11,12,12,0,0,0,0,0,10,11,12,20,21,22,23,24,25]]],
  ['xea0002', [satellite, [-1,0,0,1,1,1,1,1,0,0,0,7,0,0,0,0,0,11]]],
  ['xea3204', [drone, [-1,0,0,0,2,0,0,4]]],
  ['uel0301', [engineer, [-1,0,0,0,1,2,0,0,0,0,3,4,5,0,0,3,3,0,0,3,0,0,0,16,15]]],
  ['xeb0104', [set => platform(set, false), [-1,0,1,1,1,1,1]]],
  ['xeb0204', [set => platform(set, true), [-1,0,1,1,1,1,1]]],
])

const usesCommanderWeapons = edition => edition === 'sim-42' || hasNavalTargets(edition)
const usesFlightWeapons = edition => edition === 'sim-41' || usesCommanderWeapons(edition)
export const usesEscorts = edition => edition === 'sim-40' || usesFlightWeapons(edition)

function definition(id,edition) {
  return boardingLayout(id,edition,contactLayout(id,edition,baseLayout(id,edition)))
}

function baseLayout(id,edition) {
  const path = impactLayout(id,edition) ?? firingPath(id,edition)
  if (path && id === 'xsa0104') {
    const [cargo] = bayLayout(id,edition)
    return [set => {
      path[0](set)
      cargo((slot,...fields) => {
        if (slot !== 0) set(slot,...fields)
      })
    },path[1]]
  }
  if (path) return path
  const silo = siloLayout(id,edition)
  if (silo) return silo
  const shield = shieldLayout(id,edition)
  if (shield) return shield
  if (hasStructureUpgrades(edition) && (id === 'xeb0104' || id === 'xeb0204'))
    return [set => platform(set,id === 'xeb0204',true),layouts.get(id)[1]]
  if (Object.hasOwn(heavyTank,id) && hasTargetMotion(edition))
    return [vehicleMount(id),firingLayouts.get(id)[1]]
  const gun = gunLayout(id,edition)
  if (gun) return gun
  const controls = walkingControls(id,edition)
  if (controls) return walkingLayout(id,layouts.get(id),controls)
  if (mounted(id,edition)) return mountLayout(id,edition)
  const bay = bayLayout(id,edition)
  if (bay) return bay
  if (id === 'uaa0310' && hasNavalTargets(edition)) return targetedCarrier
  return id === 'uea0107' && usesEscorts(edition) ? shuttle : layouts.get(id)
}

export function controlFrames(id,edition) {
  return resolveFrames(id,edition,definition(id,edition))
}

function resolveFrames(id,edition,[configure,parents]) {
  const frames = new Map()
  const set = (slot, parent, name, local = origin, rotation = identity) => {
    if (frames.has(slot) || parents[slot] !== parent || (slot !== 0 && !frames.has(parent)))
      throw Error('Invalid attachment chain on ' + id)
    frames.set(slot, { name, parent, local: local.map(round), rotation: rotation.map(round) })
  }
  configure(set,product)
  alignLaunchSlots(id,edition,frames)
  if (id === 'urs0201' && hasWaterline(edition))
    for (const row of waterline) set(...row)
  return frames
}

const modelPath = id => '/units/' + id + '/' + id + '_lod0.scm'

export function hasCommanderFrames(id,edition) {
  return usesCommanderWeapons(edition) && commanders.has(id)
}

function checkBerths(bones) {
  if (bones[14]?.name !== 'Attachpoint02' || bones[15]?.name !== 'Attachpoint01')
    throw Error('Invalid carrier berths')
}

function splitPine(design) {
  const [root] = design.bones
  if (design.bones.length !== 1 || root.parent !== -1 || root.local.some(x => x !== 0))
    throw Error('Unexpected split tree control')
  const h = round(Math.SQRT1_2)
  return { ...design, bones: [{ ...root, pitch: -Math.PI/2, rotation: [h,-h,0,0] }] }
}

export function attachments(design, edition = 'sim-38') {
  const { id, path } = design
  if (path === '/projectiles/cankriltorpedo01/cankriltorpedo01_lod0.scm') {
    const [root] = design.bones
    if (design.bones.length !== 1 || root.parent !== -1 || root.local.some(n => n !== 0))
      throw Error('Unexpected torpedo control')
    const h = round(Math.SQRT1_2)
    return { ...design, bones:[{ ...root, name:'CANKrilTorpedo01', pitch:-Math.PI/2, rotation:[h,-h,0,0] }] }
  }
  const harbor = edition === 'sim-39' || usesEscorts(edition)
  if (harbor && /^\/env\/tundra\/props\/trees\/tund_pine01_s[123]_lod0\.scm$/.test(path))
    return splitPine(design)
  const gun = gunLayout(id,edition)
  const armed = mounted(id,edition)
  const walking = walkingControls(id,edition)
  const bay = bayLayout(id,edition)
  const silo = siloLayout(id,edition)
  const shield = shieldLayout(id,edition)
  const firing = firingPath(id,edition)
  const impact = impactLayout(id,edition)
  if (path !== modelPath(id) ||
      (!layouts.has(id) && !armed && !walking && !bay && !gun && !silo && !shield && !firing && !impact && !hasContactModel(id,edition) && !hasBoardingModel(id,edition))) return design
  if (Object.hasOwn(riotGun,id) && !hasExtendedWalk(edition)) return design
  if ((Object.hasOwn(launches,id) || Object.hasOwn(emplacements,id)) && !hasTargetMotion(edition)) return design
  if (Object.hasOwn(vehicles,id) && !hasVehicleMounts(edition)) return design
  if (id === 'uel0208' && !hasEngineerArm(edition)) return design
  if (firingLayouts.has(id) && !harbor) return design
  if (escorts.has(id) && !usesEscorts(edition)) return design
  if (flightWeapons.has(id) && !usesFlightWeapons(edition)) return design
  const commander = commanders.has(id)
  if ((id === 'urb0304' || commander) && !usesCommanderWeapons(edition)) return design
  const walker = walkRig(id,edition)
  const defense = defenses.has(id)
  if (defense) {
    if (!hasActiveMounts(edition) && (edition !== 'sim-44' || sites.has(id))) return design
    design = prepareDefense(design)
  }
  const submarine = submarines.has(id)
  if (submarine && !hasNavalTargets(edition)) return design
  const frames = controlFrames(id,edition)
  if (submarine) checkSubmarine(design,frames)
  if (armed) {
    const original = hasBoardingModel(id,edition) ? resolveFrames(id,edition,baseLayout(id,edition)) : frames
    checkMounts(design,original,false,edition)
  }
  if (gun && design.bones.length !== gun[1].length)
    throw Error('Invalid gun mount count on ' + id)
  if (id === 'uaa0310' && hasNavalTargets(edition)) {
    checkBerths(design.bones)
    for (let i=18; i<=23; ++i) {
      const bone = design.bones[i]
      if (bone?.i !== i || bone.parent !== 0 || bone.name !== frames.get(i).name)
        throw Error('Invalid carrier target at ' + i)
    }
  }
  if ((commander || walking) && design.bones.length !== (walking?.slots ?? layouts.get(id)[1].length))
    throw Error('Invalid walker slot count on ' + id)
  const bones = []
  const reserved = id === 'uel0001' ? [22] : id === 'xsl0001' ? [1,19] : []
  for (const index of reserved) {
    const point = design.bones[index]
    if (point.name !== 'Lug'+index || point.parent !== 0 || design.bones.some(b => b.parent === index))
      throw Error('Occupied mount on ' + id + ' at ' + index)
  }
  for (const original of design.bones) {
    const placed = frames.get(original.i)
    const alternateRoot = original.i === 0 && original.name === id.toUpperCase() &&
      ((silo && id === 'xsb2305') || (firing && (id === 'xsb2108' || id === 'xsb4201')))
    if (placed && !alternateRoot && original.name !== placed.name && original.name !== 'Lug' + original.i)
      throw Error('Occupied attachment on ' + id + ' at ' + original.i)
    const bone = { ...original, ...placed }
    if (id === 'ues0302' && [7,9,38,39,40].includes(bone.i))
      reparent(bone,bones[bone.i === 9 || bone.i === 40 ? 2 : 1])
    if (walker?.support && original.role === 'hip') {
      reparent(bone,bones[mounts.get(id)[1][bone.i]])
    } else if ((id === 'urb0304' || submarine || defense || armed || gun || shield || firing) && !placed &&
        (!walker || original.parent === 0)) reparent(bone,bones[0])
    if ((commander || (walker && bone.parent !== 0)) && !placed && frames.has(bone.parent)) {
      bone.rotation = pitch(original.pitch ?? 0)
      reparent(bone,bones[bone.parent])
    }
    if (id === 'uaa0310' && [13,14,15].includes(bone.i)) bone.parent = 0
    if (id === 'urs0201' && bone.i === 28 && !placed) {
      bone.parent = 7
      bone.local = bone.local.map((v,k) => round(v - bones[7].local[k]))
    }
    bone.rotation ??= identity.slice()
    bones.push({ ...bone, ...frame(bones[bone.parent], bone.local, bone.rotation) })
  }
  const platform = line[id] ?? cybran[id] ?? walking
  const height = Object.hasOwn(heavyTank,id) && !hasTargetMotion(edition) ? undefined : hullHeights[id]
  const dims = height ? [design.dims[0],height,design.dims[2]] :
    platform ? Array(3).fill(1/platform.scale) : design.dims
  return { ...design, bones, dims, linked: true, edition }
}

const same = (a,b) => Array.isArray(a) && a.length === b.length && b.every((v,i) => a[i] === v)

// Keep the independent surface and its validation separate from the
// numeric contacts. These corrections also affect otherwise unnamed slots.
export function attachEffects(record,edition) {
  const source = record.design
  if (!source || record.lod!==0) return record
  const points = contactPoints(source.id,edition)
  if (!points) return record
  const bones = placeContacts(source.bones,points)
  return { ...record, design:{ ...source, bones, artwork:source, linked:true, edition } }
}

function placeContacts(original,points) {
  const bones = [], names = new Set()
  let next = 0
  for (const [i,source] of original.entries()) {
    const p = points[next]?.[0]===i ? points[next++] : null
    const [,parent,name,local,rotation] = p ??
      [i,source.parent,source.name,source.local,source.rotation ?? identity.slice()]
    if (source.i!==i || parent>=i || parent < -1 || (parent===-1)!==(i===0) ||
        (name!==source.name && source.name!=='Lug'+i) || names.has(name))
      throw Error('Invalid numeric contact at '+i)
    names.add(name)
    bones.push({ ...source, parent, name, local, rotation, ...frame(bones[parent],local,rotation) })
  }
  if (next!==points.length) throw Error('Numeric contact outside model')
  return bones
}

function bindNames(design,{names,anchors}) {
  const bones = design.bones.slice()
  const assigned = new Set(bones.map(b=>b.name))
  for (const {slot,before,name} of names) {
    if (bones[slot]?.name!==before || assigned.has(name))
      throw Error('Unexpected movement name on '+design.id+' at '+slot)
    assigned.add(name)
    bones[slot] = {...bones[slot],name}
  }
  for (const [i,parent,name,local,rotation] of anchors) {
    if (bones[i]?.name!==name || bones.some(b=>b.parent===i && !anchors.some(a=>a[0]===b.i)))
      throw Error('Unmeasured movement branch on '+design.id+' at '+i)
    bones[i] = {...bones[i],parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  return bones
}

export function attachMovement(record,edition) {
  if (!record.design || record.lod!==0) return record
  const base = record.design
  const plan = movementPoints(base,edition)
  if (!plan) return record
  const bones = bindNames(base,plan)
  return {...record,design:{...base,bones,edition,artwork:base.artwork ?? base,movementBase:base}}
}

export function checkFrames(design,count,output=false) {
  const { id, path, bones, edition, artwork } = design
  if (design.powerBase) {
    const prior=design.powerBase
    const rebuilt=productionModel({design:prior,path,lod:0},edition).design
    if (prior.path!==path || (prior.edition!==undefined && prior.edition!==edition) ||
        count!==bones.length || !rebuilt.powerBase || !isDeepStrictEqual(rebuilt,design))
      throw Error('Invalid production controls on '+id)
    if (prior.linked) checkFrames(prior,count,output)
    return
  }
  if (design.propBasis!==undefined) throw Error('Unexpected wreckage basis on '+id)
  if (design.structureBase) {
    const prior=design.structureBase
    const rebuilt=transferModel({design:prior,path,lod:0},edition).design
    if (prior.path!==path || prior.edition!==undefined && prior.edition!==edition || count!==bones.length ||
        !rebuilt.structureBase || !isDeepStrictEqual(rebuilt,design))
      throw Error('Invalid structure controls on '+id)
    if (prior.linked) checkFrames(prior,count,output)
    return
  }
  if (design.aimBase) {
    const prior=design.aimBase
    const rebuilt=transferModel({design:prior,path,lod:0},edition).design
    if (prior.linked || prior.path!==path || prior.edition!==edition || count!==bones.length ||
        !rebuilt.linked || !isDeepStrictEqual(rebuilt,design))
      throw Error('Invalid weapon controls on '+id)
    return
  }
  if (design.movementBase) {
    const base = design.movementBase, plan = movementPoints(base,edition)
    if (!plan || base.id!==id || base.path!==path || base.bones.length!==count ||
        !same(design.dims,base.dims) || artwork!==(base.artwork ?? base) ||
        !isDeepStrictEqual(bones,bindNames(base,plan)))
      throw Error('Invalid movement controls on '+id)
    return checkFrames(base,count,output)
  }
  const points = contactPoints(id,edition)
  if (!points || (!output && !artwork)) return checkDesign(design,count)
  if (!artwork || artwork.id!==id || artwork.path!==path || artwork.bones.length!==count ||
      artwork.edition!==undefined && artwork.edition!==edition || path!==modelPath(id) ||
      !same(design.dims,artwork.dims) || bones.length!==count)
    throw Error('Unexpected numeric contact layout on '+id)
  if (artwork.linked) checkDesign(artwork,count)
  const expected = placeContacts(artwork.bones,points)
  for (const [i,b] of bones.entries()) {
    const e = expected[i]
    if (b.i!==i || b.name!==e.name || b.parent!==e.parent || b.aft ||
        !same(b.local,e.local) || !same(b.rotation,e.rotation) ||
        !same(b.rest,e.rest) || !same(b.restRotation,e.restRotation))
      throw Error('Incorrect numeric contact on '+id+' at '+i)
  }
}

function checkDesign({ id, path, bones, edition, dims }, count) {
  const parents = definition(id,edition)?.[1]
  if (!parents || path !== modelPath(id) || count !== parents.length || bones.length !== count)
    throw Error('Unapproved attachment layout')
  const controls = walkingControls(id,edition)
  if (controls) {
    if (!same(dims,Array(3).fill(1/controls.scale)))
      throw Error(commanders.has(id) ? 'Invalid commander scale' : 'Invalid walker scale')
    if ((id === 'url0101' && bones.some(b => b.name === 'AttachPoint')) ||
        (id === 'xrl0302' && bones.some(b => b.name === 'Attachpoint')))
      throw Error('Unexpected transport selector')
    if (id === 'ual0401' && (bones.some(b => b.name === 'Right_Arm_Muzzle') ||
        bones[7].name !== 'Lug7' || bones[8].name !== 'Lug8')) throw Error('Unexpected tractor selector')
    if (id === 'url0402' && bones.some(b => b.name === 'Exhaust04')) throw Error('Unexpected exhaust selector')
    if (id === 'xsl0001' && bones.some(b => b.name === 'Head')) throw Error('Unexpected commander head')
  }
  const slots = controlFrames(id,edition)
  if (submarines.has(id)) checkSubmarine({id,bones},slots,true)
  if (defenses.has(id)) checkDefense({id,bones},slots)
  if (mounted(id,edition)) checkMounts({id,bones},slots,true,edition)
  if (id === 'uaa0310') checkBerths(bones)
  for (const [i,b] of bones.entries()) {
    const spec = slots.get(i)
    if (b.i !== i || b.aft || b.parent !== parents[i] ||
        spec && (b.name !== spec.name ||
          !same(b.local, spec.local) || !same(b.rotation, spec.rotation)))
      throw Error('Invalid attachment on ' + id + ' at ' + i)
    const expected = frame(bones[b.parent], b.local, b.rotation)
    if (!same(b.rest, expected.rest) || !same(b.restRotation, expected.restRotation))
      throw Error('Inconsistent bind on ' + id + ' at ' + i)
  }
}
