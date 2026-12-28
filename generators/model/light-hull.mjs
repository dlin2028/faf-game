import { walkingControls } from './walking-layout.mjs'
import { alloy, iron, light, paint, sides } from './forge.mjs'

const offset = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
const along = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t)

function leg({ at, beam, cylinder },torso,[hip,knee],foot,r) {
  const a = at(hip), b = at(knee)
  if (a[0] > 0)
    cylinder([-a[0]-.004,a[1],a[2]],offset(a,.004,0,0),r,iron,torso,1,alloy,6)
  beam(a,b,1.1*r,1.05*r,paint,hip,1.37,0,alloy)
  cylinder(offset(b,0,0,-r),offset(b,0,0,r),r,alloy,knee,1,paint,6)
  cylinder(b,foot,.67*r,iron,knee,.004/(.67*r),iron,6)
  beam(along(b,foot,.045),along(b,foot,.58),1.91*r,1.74*r,alloy,knee,.59,0,paint)
  cylinder(offset(foot,0,-.0035,0),offset(foot,0,.0035,0),.0083,iron,knee,.83,alloy,8)
}

function scout({ at, block, cylinder, beam, plate }) {
  const deck = at(0), eye = at(14), mast = at(7), hub = at(15)
  block(deck,[.118,.048,.494],iron,0,.92,.27,[0,.005],alloy)
  block(offset(deck,0,.023,.028),[.105,.034,.316],paint,0,.72,.32,[0,-.037])
  for (const s of sides)
    beam(offset(deck,s*.046,.013,-.117),offset(deck,s*.037,.025,-.249),
      .024,.023,alloy,0,.46,0,light)
  beam(offset(eye,0,.008,-.077),offset(eye,0,0,.063),.094,.052,alloy,14,.79,.3,iron)
  beam(offset(eye,0,0,.056),offset(eye,0,-.001,.082),.068,.024,iron,14,.8,.24,light)

  const pivot = y => offset(hub,0,y,0)
  beam(mast,pivot(-.021),.03,.026,iron,7,.69,0)
  cylinder(pivot(-.028),pivot(-.005),.016,alloy,7,.72,iron,8)
  cylinder(pivot(-.008),pivot(.018),.013,iron,15,.78,light,8)
  const vane = [[-.006,-.012],[.051,-.004],[.057,.022],[.007,.012]]
  plate(vane.map(([x,z]) => [hub[0]+x,hub[2]+z]),hub[1]+.006,.016,alloy,15,.84,paint)
  beam(pivot(.005),offset(hub,-.041,.005,-.005),.019,.014,paint,15,.62,0,light)
}

function charge({ at, block, cylinder, beam }) {
  const center = at(1)
  const p = (y,z=0) => offset(center,0,y,z)
  block(p(-.033),[.08,.056,.379],iron,1,1.06,.34,[0,0],alloy)
  cylinder(p(-.083),p(-.022),.062,alloy,1,1.67,iron,8)
  cylinder(p(-.026),p(.052),.082,light,1,.87,light,8)
  cylinder(p(.028),p(.061),.097,paint,1,.74,iron,8)
  cylinder(p(.059),p(.083),.052,alloy,1,.61,light,8)
  for (const s of sides) {
    const rail = (x,y,z) => offset(center,s*x,y,z)
    const joint = rail(.065,.049,.061)
    beam(rail(.017,-.019,.161),joint,.034,.055,paint,1,1.44,.26,alloy)
    beam(joint,rail(.019,.037,.235),.041,.04,alloy,1,.35,.25,light)
    beam(rail(.016,-.012,-.168),rail(.072,.053,-.052),.038,.055,paint,1,1.18,.21,alloy)
    beam(rail(.098,-.042,0),rail(.083,.055,0),.032,.029,iron,1,.63,0,alloy)
  }
}

function pairedGun({ at, block, cylinder, beam }) {
  const waist = at(5)
  const breech = at(10)
  for (const s of sides) {
    const rail = (y,z) => [.098*s,y,z]
    beam(rail(.218,-.193),rail(.218,.193),.067,.064,iron,0,.78,.2,alloy)
    beam(rail(.228,-.168),rail(.257,.154),.052,.033,paint,0,.96,0,alloy)
    beam(rail(.201,-.108),offset(waist,.037*s,-.042,0),.047,.051,alloy,0,.89,.1,iron)
  }
  cylinder(offset(waist,0,-.105,0),offset(waist,0,-.029,0),.095,iron,0,.83,alloy,10)
  cylinder(offset(waist,0,-.032,0),offset(waist,0,.012,0),.104,paint,5,1,alloy,10)
  block(offset(waist,0,.048,-.049),[.185,.109,.173],paint,5,.76,.24,[0,.029],alloy)
  block(offset(waist,0,.093,-.024),[.085,.024,.094],iron,5,.77,.18,[0,-.011])
  block(offset(waist,0,.093,.019),[.054,.012,.012],light,5)
  block(offset(breech,0,.015,.056),[.215,.087,.104],alloy,10,.83,.21,[0,.012],iron)
  for (const i of [12,13]) {
    const tip = at(i)
    const point = z => offset(tip,0,0,z)
    cylinder(point(-.34),point(-.032),.024,iron,10,.83,alloy,8)
    beam(point(-.343),point(-.129),.071,.072,paint,10,.74,.2,alloy)
    cylinder(point(-.065),point(-.004),.033,alloy,10,.74,iron,8)
    cylinder(point(-.011),tip,.014,light,10,.92,light,8)
  }
}

export function lightHull(g) {
  const { torso, legs, feet } = walkingControls(g.id,g.edition)
  if (g.id === 'url0107') {
    pairedGun(g)
    legs.forEach((pair,i) => leg(g,0,pair,feet[i],.024))
    return
  }
  const tracker = g.id === 'url0101'
  if (tracker) scout(g)
  else charge(g)
  legs.forEach((pair,i) => leg(g,torso,pair,feet[i],tracker ? .018 : .027))
}
