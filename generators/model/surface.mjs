import { emplacement, interceptor, fieldGun } from './uef-weapons.mjs'
import { siloLayout } from './activation.mjs'
import { tacticalLauncher } from './fire-paths.mjs'
import { tacticalHull } from './tactical-hull.mjs'
import { siloHull } from './silo-hull.mjs'
import { hasTargetMotion } from '../../spec/inventory/edition.mjs'
import { forge, sides, turn, paint, alloy, light, iron, mast, finial } from './forge.mjs'
import cybran from '../../spec/inventory/cybran-legs.json' with { type: 'json' }
import { commanders } from './commanders.mjs'
import { walkingControls } from './walking-layout.mjs'
import { assaultHull } from './assault-hull.mjs'
import { lightHull } from './light-hull.mjs'
import { commandHull } from './command-hull.mjs'
import { rocket } from './rocket.mjs'
import platforms from '../../spec/inventory/line-mounts.json' with { type: 'json' }
import { paired } from './paired.mjs'
import { siege } from './siege.mjs'
import { twin, mortar } from './brace.mjs'
import { heavySurface } from './heavy.mjs'
import { mech, armor } from './mobile.mjs'
import { aircraft, ship, turrets } from './fleet.mjs'
import { works } from './works.mjs'
import batteries from '../../spec/inventory/air-defense.json' with { type:'json' }
import { batteryHull } from './battery-hull.mjs'
import ground from '../../spec/inventory/ground-batteries.json' with { type:'json' }
import { gunHull } from './gun-hull.mjs'

function armedVehicle(g) {
  const tank = g.id === 'uel0201'
  armor(g)
  const at = slot => g.bones[slot].rest.map((v,i) => v/g.dims[i])
  const pivot = at(1), [x,y,z] = at(2), tip = at(tank ? 6 : 5)
  const [cx,cy,cz] = pivot
  const offset = d => [cx,cy+d,cz]
  g.cylinder(offset(tank ? -.284 : -.171),offset(-.044),.126,iron,0,.93,alloy,12)
  g.cylinder(offset(-.057),offset(.053),.141,paint,1,.92,alloy,12)
  if (tank) {
    g.block([cx,cy+.017,cz+.035],[.309,.178,.192],paint,1,.83,.2)
    g.block([cx,cy+.123,cz+.021],[.153,.058,.111],alloy,1,.71,.18)
  } else g.block([cx,cy+.063,cz-.043],[.232,.139,.104],paint,1,.76,.22)
  for (const side of sides) {
    const a = x+side*.087
    if (tank) {
      g.beam([a,cy+.046,cz],[a,y,z+.018],.071,.111,alloy,1,.88,.18)
      g.block([a,y+.061,z-.014],[.036,.016,.043],light,1,.92,.1)
      continue
    }
    g.block([a,cy+.083,z-.021],[.064,.153,.126],alloy,1,.79,.16)
    g.block([a,cy+.161,z-.029],[.035,.018,.048],light,1,.87,.12)
  }
  g.cylinder([x-.071,y,z],[x+.071,y,z],.041,iron,2,1,alloy,10)
  const bore = t => [x+t*(tip[0]-x),y+t*(tip[1]-y),z+t*(tip[2]-z)]
  g.beam(bore(-.12),bore(.43),.098,.103,paint,2,.76,.19,alloy)
  g.cylinder(bore(.34),bore(1),.029,iron,2,.93,alloy,10)
  g.cylinder(bore(.79),bore(.97),.038,alloy,2,.89,iron,10)
  g.cylinder(bore(.98),tip,.016,light,2,1,light,8)
  return g.finish()
}

function effect(g) {
  const { id, cylinder, detail } = g
  if (/adjacency|buildeffect|window/.test(id)) {
    const r = id.includes('window') ? .16 : .047
    cylinder([0,-r,0],[0,0,0],r*.501,iron,0,1.95,light,6)
    cylinder([0,0,0],[0,r,0],r,light,0,.244,alloy,6)
  } else if (/shockwave/.test(id)) {
    cylinder([0,-.015,0],[0,.015,0],.5,light,0,.99,light,32)
  } else {
    const dome = /dome/.test(id)
    const n = detail ? 12 : 7
    for (let j=dome ? 0 : -n; j<n; ++j) {
      const a = j*Math.PI/(2*n+.2), b = (j+1)*Math.PI/(2*n+.2)
      cylinder([0,.5*Math.sin(a),0],[0,.5*Math.sin(b),0],.5*Math.cos(a),light,0,
        Math.cos(b)/Math.cos(a),light,24,j===-n ? 'start' : j===n-1 ? 'end' : 'none')
    }
  }
}

function missile({ block, beam, cylinder, seed, id }) {
  if (/debris/.test(id)) {
    block([0,0,0],[.236,.077,.151],iron,0,.546,.22,[.048,0],alloy)
    return
  }
  const width = /missile|torpedo|nuke/.test(id) ? .071 : .085
  const size = /gauss|grenade|shell|mortar/.test(id) ? .19 : .386
  if (id==='caamissilenanite01') {
    for (const z of [.09,.16]) {
      cylinder([0,0,z-.012],[0,0,z+.012],.082,light,0,.94,paint,8)
    }
  }
  if (id==='cifcorsairmissile01') {
    for (const s of sides) {
      beam([.049*s,0,.095],[.228*s,0,-.168],.039,.028,paint,0,.58)
      cylinder([.228*s,0,-.185],[.228*s,0,-.151],.012,light,0,1,light,8)
    }
  }
  if (id==='caananodartunpacked01' || id==='cdfrocketmesonunpacked01') {
    for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const tip = [.23*x,.23*y,.13]
      beam([.073*x,.073*y,-.12],tip,.036,.023,paint,0,.54)
      cylinder([tip[0],tip[1],.118],tip,.014,light,0,1,light,8)
    }
  }
  cylinder([0,0,-size],[0,0,size*.664],width,alloy,0,.972,paint,8)
  cylinder([0,0,size*.643],[0,0,size],width,paint,0,.217,light,8)
  cylinder([0,0,-size*.82],[0,0,-size*1.044],width*.866,iron,0,.86,light,8)
  for (const s of sides) {
    beam([0,0,-size*.31],[s*width*2.124,0,-size],.021,.057,iron,0,.79)
    if (seed%3!==0) beam([0,0,-size*.31],[0,s*width*1.84,-size],.023,.039,paint,0,.69)
  }
}

function plant(g, index) {
  const bone = g.rootPlants ? 0 : index
  const { beam, cylinder, id, bones, seed, detail } = g
  const [x,,z] = bones[index].p
  const h = (/big/.test(id) ? 2 : /fern|bush/.test(id) ? .48 : 1.1) * (1 + ((seed+index*11)%18)*.017)
  const canopy = /oak|manzanita|brch|ficus|dc01|redtree|carotenoid/.test(id)
  const single = detail && bones.length<=1
  const n = single ? 4 : 2
  const phi = ((seed+index*37)%89)/89*turn
  const cos = Math.cos(phi), sin = Math.sin(phi)
  if (/cactus/.test(id)) {
    cylinder([x,0,z],[x,h*.937,z],h*.091,paint,bone,.80,alloy,7)
    for(const s of sides) {
      const dx=s*h*.176*cos, dz=s*h*.176*sin
      const y=h*(.426+.096*s)
      cylinder([x,y,z],[x+dx,y+h*.087,z+dz],h*.077,paint,bone,.744,paint,5)
      cylinder([x+dx,y+h*.052,z+dz],[x+dx,y+h*.281,z+dz],h*.059,paint,bone,.752,alloy,6)
    }
    return
  }
  const shrub = /bush|fern|kelp/.test(id)
  cylinder([x,0,z],[x,h*.79,z],h*.049,iron,bone,.63,iron,5)
  if (/palm/.test(id) || shrub) {
    const leaves = single ? 8 : 5
    for(let j=0;j<leaves;j++) {
      const t=phi+j*turn/leaves
      const dx=Math.cos(t)*h*.311, dz=Math.sin(t)*h*.311
      const y=shrub ? .195 : .741
      const tip=[x+dx,h*(y+.148),z+dz]
      beam([x,h*y,z],tip,.123*h,.043*h,j%2,bone,.69,0)
      if (single) beam(tip,[x+1.57*dx,h*(y-.038),z+1.57*dz],.108*h,.032*h,paint,bone,.136,0)
    }
    return
  }
  if (canopy || /dead/.test(id)) {
    const spread = single ? 6 : 3
    for(let j=0;j<spread;j++) {
      const t=phi+j*turn/spread
      const dx=Math.cos(t)*h*.173, dz=Math.sin(t)*h*.173
      const y=h*(.531+.119*(j%3))
      const tip=[x+dx,y,z+dz]
      if (single || !canopy) cylinder([x,y-h*.291,z],tip,h*.029,iron,bone,.473,iron,4)
      if (canopy) cylinder(tip,[x+dx*.935,y+h*.305,z+dz*.9],h*.209,paint,bone,.481,alloy,6)
    }
    return
  }
  for (let j=0;j<n;++j) {
    const y = h*(.21+.41*j/n)
    const radius = h*(.242-.116*j/n)
    cylinder([x,y,z],[x,y+h*(.42+.218/n),z],radius,paint,bone,.061,alloy,6)
  }
}

function deposit({ id, block, cylinder, detail }) {
  const mass = id.includes('mass')
  cylinder([0,.001,0],[0,.041,0],.631,iron,0,.916,paint,12)
  const n = mass ? 4 : 6
  for (let i=0;i<n;++i) {
    const x = Math.sin(i*turn/n)*.351, z = Math.cos(i*turn/n)*.351
    if (mass) {
      const top = .206+i%2*.188
      cylinder([x,.036,z],[x*1.17,top,z*1.17],.137,light,0,.467,alloy,5)
    } else {
      cylinder([x,.037,z],[x,.156,z],.107,iron,0,.796,alloy,7)
      cylinder([x,.153,z],[x,.212,z],.097,paint,0,.912,light,7)
    }
    if (detail) block([x*1.49,.048,z*1.49],[.09,.039,.09],alloy,0,.841,.175)
  }
  if (mass) {
    cylinder([0,.037,0],[0,.317,0],.142,alloy,0,1.284,paint,6)
    cylinder([0,.314,0],[0,.563,0],.182,paint,0,.074,light,6)
  } else {
    cylinder([0,.03,0],[0,.147,0],.247,iron,0,.917,alloy,12)
    cylinder([0,.14,0],[0,.205,0],.213,alloy,0,.872,light,12)
  }
}

function prop(g) {
  const { id, bones, path, seed, block, beam, cylinder, plate, panel } = g
  if (path === '/meshes/game/crosshair02d_lod0.scm') return panel([0,.03,0],1,[0,0,-1])
  if (path === '/meshes/game/move_lod0.scm') return panel([0,.042,0],.9,[0,0,-.9])
  if (path === '/meshes/game/rally_lod0.scm') return panel([0,.57,0],1,[0,1,0])
  if (path === '/meshes/game/ferry_lod0.scm') {
    for (const side of sides) {
      const x = side * .375
      block([x,.055,0],[.23,.11,.39],iron)
      block([x,.435,0],[.12,.69,.16],paint)
      block([x,.91,0],[.135,.1,.17],light)
    }
    return block([0,.8,0],[.98,.12,.19],alloy)
  }
  if (path === '/meshes/game/flag02d_lod0.scm') {
    cylinder([0,0,0],[0,1.025,0],.026,mast,0,1,mast,10,'start')
    cylinder([0,1.025,0],[0,1.09,0],.045,finial,0,.63)
    return panel([.45,.7,0],.86,[0,.57,0])
  }
  if (id.includes('sphere')) return effect(g)
  if (path.includes('/trees/') || path.includes('/bush/') || id.includes('kelp')) {
    for (const b of bones) plant(g,b.i)
  } else if (/deposit|marker|^m_|geyser|thermal|mudpot/.test(id)) {
    deposit(g)
  } else if (/cube|border/.test(id)) {
    block([0,id==='cube01' ? 0 : .5,0],[1,1,1],alloy,0,1,0)
  } else if (/building|condo|warehouse|lab01|power01|bay01/.test(id)) {
    works(g)
  } else if (/bus|_car/.test(id)) {
    const length = id.includes('bus') ? .956 : .743
    block([0,.113,0],[.389,.166,length],paint)
    block([0,.24,-.047],[.372,.142,length*.749],iron,0,.83,.136,[0,-.041],alloy)
    for(const x of sides) for(const z of sides)
      cylinder([x*.121,.071,z*length*.312],[x*.209,.071,z*length*.312],.071,iron,0,.903,alloy,8)
  } else if (/wreckage/.test(id)) {
    block([0,.082,0],[.74,.158,.716],iron,0,.721,.205)
    for(let i=0;i<5;i++) {
      const x=.236*Math.cos(i*2.4),z=.286*Math.sin(i*2.4)
      beam([x,.035,z],[x*1.173,.147+.058*((i+seed)%4),z*.418],.105,.169,i%3,0,.577)
    }
  } else if (/bridge|fence|wall/.test(id)) {
    block([0,.127,0],[1,.231,.12],alloy)
    for (const s of sides) block([s*.434,.168,0],[.084,.355,.163],iron)
  } else if (/street_?light/.test(id)) {
    cylinder([0,0,0],[0,.901,0],.029,iron,0,.812,alloy,7)
    for (const s of sides) beam([0,.903,0],[s*.254,.992,0],.086,.103,alloy,0,.776,.18,light)
  } else if (/arrow/.test(id)) {
    block([0,0,-.112],[.212,.102,.769],paint)
    plate([[-.343,.113],[0,.5],[.343,.113]],0,.118,light)
  } else {
    const n = /rock|berg|boulder|crystal/.test(id) ? 4 : 2
    for (let i=0;i<n;++i) {
      const h = .19 + ((seed + i*23)%37)*.013
      const x = .174*Math.cos(i*2.2), z = .174*Math.sin(i*2.2)
      cylinder([x,.003,z],[x*.935,h,z*.78],.211+.053*i,i%3,0,.246+.041*i,alloy,5+i)
    }
  }
}

function fittings(g) {
  const { block, cylinder, bones, kind, skinSlots, detail, rotators, sliders } = g
  if (!detail) return
  for (const b of bones.slice(1)) {
    const {i,role,p:[x,y,z]} = b
    if (skinSlots.has(i)) continue
    if (role==='silo') {
      cylinder([0,.51,0],[0,.961,0],.102,alloy,i,.914,paint,8)
      cylinder([0,.936,0],[0,1.026,0],.103,paint,i,.212,light,8)
    } else if (role==='upgrade' && sliders.has(i)) {
      block([0,.864,-.318],[.206,.123,.166],alloy,i,.874,.15,[0,0],paint)
    } else if (role==='torso') {
      block([0,.642,.233],[.201,.117,.111],alloy,i,.864,.117,[0,0],light)
    } else if (rotators.has(i)) {
      if (kind==='factory') {
        cylinder([0,.19,.04],[0,.222,.04],.216,alloy,i,.937,paint,12)
        block([0,.224,.097],[.177,.021,.029],light,i,.852,.17)
      } else if (kind==='air' || kind==='ship') {
        block([x,y,z],[.236,.083,.069],iron,i,.89,.193,[0,0],paint)
        cylinder([x,y-.076,z],[x,y+.075,z],.049,alloy,i,.648,light,7)
      } else {
        cylinder([x,y-.039,z],[x,y+.038,z],.251,iron,i,.972,alloy,9)
        for (const s of sides) {
          block([x+s*.276,y,z],[.176,.112,.113],paint,i,.791,.181,[0,0],alloy)
          block([x+s*.306,y+.059,z],[.063,.046,.063],light,i,.871,.17)
        }
      }
    }
  }
}

export function surface(rig, lod, count, record) {
  const g = forge(rig.artwork ?? rig,lod,count,record)
  if (rig.movementBase && rig.id==='ueb1104' && lod===0) g.detachable = true
  if (g.linked && tacticalLauncher(g.id,g.edition)) return tacticalHull(g)
  if (g.linked && siloLayout(g.id,g.edition)) return siloHull(g)
  if (g.linked && (g.id === 'ueb2101' || g.id === 'ueb2104')) return emplacement(g)
  if (g.linked && g.id === 'uea0102') return interceptor(g)
  if (g.linked && (g.id === 'uel0103' || g.id === 'uel0104' || g.id === 'uel0203' ||
      (g.id === 'uel0202' && hasTargetMotion(g.edition)))) return fieldGun(g)
  if (g.linked && (g.id === 'uel0101' || g.id === 'uel0201')) return armedVehicle(g)
  if (g.linked && Object.hasOwn(ground,g.id)) return gunHull(g)
  if (g.linked && Object.hasOwn(batteries,g.id)) {
    if (g.id === 'url0205') armor(g)
    return batteryHull(g)
  }
  const walker = walkingControls(g.id,g.edition)
  const platform = platforms[g.id] ?? cybran[g.id] ?? walker
  if (g.linked && platform) {
    const { scale } = platform
    g.at = slot => g.bones[slot].rest.map(x => x*scale)
    if (walker && commanders.has(g.id)) commandHull(g)
    else if (walker?.feet) lightHull(g)
    else if (walker) assaultHull(g)
    else if (g.id === 'drl0204') rocket(g)
    else if (g.id === 'xsl0202') twin(g)
    else if (g.id === 'xsl0304') mortar(g)
    else if (g.id === 'uel0303' || g.id === 'url0303') paired(g)
    else siege(g)
    return g.finish()
  }
  if (g.linked && (g.id === 'xrl0305' || g.id === 'xsl0401')) return heavySurface(g)
  switch (g.kind) {
    case 'effect': effect(g); break
    case 'projectile': missile(g); break
    case 'prop': prop(g); break
    case 'air': aircraft(g); break
    case 'ship': ship(g); break
    case 'mech': mech(g); break
    case 'walker':
    case 'armor':
    case 'builder': armor(g); break
    default: works(g)
  }
  if (!g.support) turrets(g)
  fittings(g)
  return g.finish()
}
