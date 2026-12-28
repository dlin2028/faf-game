import { paint, iron, alloy, light, sides } from './forge.mjs'
import { frame } from './frames.mjs'
import { cradleTravel } from './defense.mjs'
import batteries from '../../spec/inventory/air-defense.json' with { type: 'json' }

function base(g,pivot,yaw) {
  const { cylinder, block, style } = g
  const [x,y,z] = pivot
  const facets = [12, 8, 6, 10][style]
  cylinder([0,.002,0],[0,.125,0],.49,iron,0,.88,alloy,facets)
  cylinder([0,.12,0],[x,y,z],.374,paint,0,.52,iron,facets)
  cylinder([x,y-.046,z],[x,y+.035,z],.232,iron,yaw,.94,paint,facets)
  for (const side of sides) {
    block([side*.31,.134,0],[.187,.186,.48],paint,0,.62,.2,[0,-.04],alloy)
    block([side*.312,.23,-.04],[.067,.012,.178],light)
  }
}

function cradle(g,at) {
  const { beam, block, cylinder } = g
  function guide(index,side) {
    const { parent, local:[x,y,z], rotation } = g.bones[index]
    const { rise, travel } = cradleTravel.get(index)
    const end = frame(g.bones[parent],[x,y+rise,z+travel],rotation).rest
    const start = [side*.138,...at(index).slice(1)]
    const stop = [start[0],end[1]/g.dims[1],end[2]/g.dims[2]]
    beam(start,stop,.046,.026,iron,parent,1,.18,alloy)
    cylinder([start[0]-.035,...start.slice(1)],[start[0]+.035,...start.slice(1)],.017,alloy,index,1,light,8)
    return start
  }
  block([0,.007,0],[.92,.012,.94],iron,0,.96,.19)
  cylinder([0,.014,0],[0,.02,0],.318,alloy,1,1,paint,12)
  for (const side of sides) {
    const rim = side*.401
    block([rim,.119,0],[.145,.222,.836],paint,0,.88,.24,[0,.029],alloy)
    block([rim,.234,.109],[.058,.015,.348],light)
    const foot = [side*.138,.032,0]
    const pin = guide(8,side)
    const pivot = guide(9,side)
    beam(foot,pin,.063,.043,alloy,1,.85)
    beam(pin,pivot,.058,.055,paint,8,.73,.23,iron)
  }
  const [,y,z] = at(8)
  beam([-.2,y,z],[.2,y,z],.068,.072,iron,1)
  const b = at(9)
  beam([-.29,b[1],b[2]],[.29,b[1],b[2]],.038,.052,alloy,9)
}

export function batteryHull(g) {
  const { id, dims, bones, block, beam, cylinder } = g
  const { aim:[yaw,pitch], racks } = batteries[id].weapon
  const at = i => bones[i].rest.map((v,k) => v/dims[k])
  const mobile = id === 'url0205'
  const folding = id === 'uab2304'
  const pivot = at(yaw)
  const [,y,z] = at(pitch)
  if (folding) cradle(g,at)
  else {
    if (!mobile) base(g,pivot,yaw)
    const height = mobile ? .18 : .14
    block(pivot,[.44,height,.29],paint,yaw,.74,.18,[0,-.02],iron)
    block([0,(y+pivot[1])/2,z],[.244,Math.abs(y-pivot[1])+.088,.178],alloy,yaw,.84,.21)
  }
  const tubes = racks.flatMap(([,exits]) => exits)
  const ends = tubes.map(at)
  const xs = ends.map(p => p[0])
  if (!folding) {
    const breadth = Math.max(...xs)-Math.min(...xs)+.11
    block([0,y,z],[breadth,.126,.172],paint,pitch,.84,.18,[0,-.009],alloy)
    block([0,y+.069,z],[.147,.024,.096],light,pitch,.79)
  }
  const fixed = id === 'urb2304'
  for (const [index,tip] of ends.entries()) {
    const origin = [tip[0],folding ? y : y+.24*(tip[1]-y),z]
    const radius = fixed || folding ? .021 : .037
    const ring = tip.map((v,k) => .77*v+.23*origin[k])
    const support = bones[tubes[index]].parent
    if (fixed || folding) beam(origin,ring,.102,radius*1.85,paint,support,.84,.2,alloy)
    else cylinder(origin,ring,radius*1.5,alloy,support,.8,paint,8)
    cylinder(ring,tip,radius,iron,support,.89,light,8)
  }
  return g.finish()
}
