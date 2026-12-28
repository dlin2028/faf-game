import { paint, iron, alloy, light, sides } from './forge.mjs'
import { frame } from './frames.mjs'
import guns from '../../spec/inventory/ground-batteries.json' with { type:'json' }

const mix = (a,b,u) => a.map((v,k) => v+u*(b[k]-v))
const offset = ([x,y,z],dx,dy=0,dz=0) => [x+dx,y+dy,z+dz]

function mount(g,at,yaw,pitch) {
  const { block, cylinder, beam, style } = g
  const turret = at(yaw)
  const [,y,z] = at(pitch)
  const facets = [10,12,6,8][style]
  cylinder([0,.004,0],[0,.136,0],.486,iron,0,.93,alloy,facets)
  cylinder([turret[0],.126,turret[2]],turret,.347,paint,0,.57,alloy,facets)
  const center = [0,y,z]
  cylinder(offset(turret,0,-.043),offset(turret,0,.063),.226,iron,yaw,1.04,paint,facets)
  beam(offset(center,-.215),offset(center,.215),.119,.12,iron,pitch,.99,.2,alloy)
  for (const s of sides) {
    block([s*.331,.169,-.049],[.166,.201,.391],paint,0,.69,.28,[0,.036],alloy)
    block([s*.331,.275,-.015],[.049,.015,.161],light)
    const axle = offset(center,s*.179)
    beam(offset(turret,s*.134),axle,.104,.11,paint,yaw,.72)
    cylinder(offset(axle,-.032),offset(axle,.032),.095,alloy,yaw,1,iron,10)
  }
}

function folding(g,at) {
  const { id, beam, block, cylinder } = g
  const compact = id === 'uab2301'
  const [yaw,slide,elbow,pitch] = compact ? [3,3,7,9] : [1,4,5,6]
  const hinge = at(slide)
  const { parent, local:[x,y,z], rotation } = g.bones[slide]
  const travel = compact ? [x,y+.137754,z+1.129778] : [x,y+.2,z+1.5]
  const end = frame(g.bones[parent],travel,rotation).rest.map((v,i) => v/g.dims[i])
  block([0,.012,0],[.954,.022,.963],iron,0,.94,.28)
  cylinder([0,.024,0],[0,.048,0],.311,alloy,compact ? 0 : yaw,.88,paint,12)
  if (compact) {
    cylinder(offset(hinge,0,.01),offset(hinge,0,.057),.183,alloy,slide,.89,paint,12)
    for (const u of [.17,.82]) {
      const [x,y,z] = mix(hinge,end,u)
      block([x,(y+.051)/2,z],[.314,y+.039,.084],iron,0,.86,.14)
    }
  }
  for (const s of sides) {
    block([s*.367,.098,0],[.219,.161,.784],paint,0,.62,.28,[0,-.044],alloy)
    block([s*.367,.18,-.059],[.067,.023,.249],light)
    const start = offset(hinge,s*.134,.043)
    const pin = offset(at(elbow),s*.134)
    const bearing = offset(at(pitch),s*.134)
    beam(start,offset(end,s*.134,.043),.066,.054,iron,parent,1,.17,alloy)
    beam(start,pin,.069,.047,alloy,slide,.72,.24)
    beam(pin,bearing,.074,.048,paint,elbow,.87,.21,alloy)
    cylinder(offset(pin,-.04),offset(pin,.04),.042,iron,elbow,1,light,10)
    if (!compact) {
      const joint = g.bones[pitch]
      const raised = offset(joint.local,0,-.013397,-.223205)
      const stop = frame(g.bones[elbow],raised,joint.rotation).rest.map((v,i) => v/g.dims[i])
      beam(bearing,offset(stop,s*.134),.081,.07,iron,elbow,1,.16,alloy)
    }
  }
  const aim = at(pitch)
  beam(offset(aim,-.176),offset(aim,.176),.056,.054,alloy,pitch,1,.21,iron)
  if (compact) {
    beam(aim,at(10),.128,.067,paint,pitch)
    cylinder(at(10),offset(at(12),0,0,.06),.082,alloy,10,.85,iron,8)
    cylinder(mix(at(12),at(14),-.54),at(14),.049,paint,12,.81,light,10)
  } else {
    beam(aim,mix(aim,at(7),.93),.093,.073,iron,pitch,.86,.21,alloy)
    beam(mix(aim,at(7),-.62),at(7),.108,.084,alloy,7,1,.23,light)
    cylinder(aim,mix(aim,at(11),.48),.065,paint,pitch,.31,light,10)
  }
}

function telescope(g,at) {
  const { id, beam, cylinder, block } = g
  const long = id === 'ueb2401'
  const [start,outer,inner,end] = long ? [2,4,5,10] : [2,3,4,5]
  const a = at(start), b = at(outer), c = at(inner), d = at(end)
  if (long) {
    const gear = at(3)
    cylinder(offset(gear,-.147),offset(gear,.147),.127,alloy,3,.96,iron,12)
    for (const s of sides)
      beam(offset(gear,s*.1),offset(a,s*.1),.082,.082,iron,1)
  }
  const first = offset(b,0,0,long ? -.9 : -.29)
  const second = offset(c,0,0,long ? -.73 : -.28)
  beam(a,b,.149,.15,paint,start,1,.28,alloy)
  cylinder(first,offset(c,0,0,.043),.068,alloy,outer,.89,iron,12)
  cylinder(second,d,.046,iron,inner,.86,light,12)
  block(b,[.192,.142,.12],paint,outer,.75,.22,[0,.017],alloy)
  cylinder(mix(c,d,.7),mix(c,d,.96),.06,paint,inner,1.1,alloy,12)
}

function naval(g,at) {
  const { beam, cylinder } = g
  for (const index of [2,3,4]) {
    const p = at(index)
    beam(at(1),p,.103,.108,iron,index,.73)
    cylinder(offset(p,0,-.142),offset(p,0,.052),.086,alloy,index,.66,light,8)
  }
  cylinder(at(5),offset(at(5),0,.195),.179,paint,5,.82,alloy,8)
  for (const i of guns.xrb2308.weapon.racks[0][1]) {
    const p = at(i)
    cylinder(offset(p,0,-.189),p,.044,iron,5,.86,light,10)
  }
}

export function gunHull(g) {
  const { id, dims, bones, beam, cylinder } = g
  const at = i => bones[i].rest.map((v,k) => v/dims[k])
  const { aim:[yaw,pitch,muzzle] } = guns[id].weapon
  if (id === 'uab2301' || id === 'uab2303') {
    folding(g,at)
    return g.finish()
  }
  mount(g,at,yaw,pitch)
  if (id === 'xrb2308') naval(g,at)
  else if (id === 'ueb2302' || id === 'ueb2401') telescope(g,at)
  else if (id === 'urb2301') {
    for (const exit of guns[id].weapon.racks[0][1]) {
      const pivot = bones[exit].parent
      beam(at(pitch),at(pivot),.099,.104,alloy,pitch,1.12,.17,iron)
      cylinder(at(pivot),at(exit),.059,iron,pivot,.76,light,8)
    }
  } else {
    const socket = at(3)
    const end = at(muzzle)
    beam(at(pitch),socket,.179,.138,paint,pitch,.77)
    cylinder(mix(socket,end,-.14),mix(socket,end,.58),.102,alloy,3,.66,iron,10)
    cylinder(mix(socket,end,.27),end,.06,iron,bones[muzzle].parent,.89,light,8)
    if (id === 'urb2302')
      for (const i of [5,6]) cylinder(socket,at(i),.048,paint,pitch,.69,alloy,8)
  }
  return g.finish()
}
