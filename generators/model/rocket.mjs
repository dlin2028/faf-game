import { paint, alloy, iron, light } from './forge.mjs'
import { add, sub, mul, normal } from './joints.mjs'

const shift = (p,...d) => add(p,d)

function runner({ at, beam, cylinder, block },{ hip, knee, shoe }) {
  const a = at(hip), b = at(knee), end = at(shoe)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.056,0,0),shift(a,s*.05,0,0),.06,iron,1,.94,alloy)
  beam(a,b,.076,.084,paint,hip,.76,.29,alloy)
  const pin = mul(normal(sub(b,a),sub(end,b)),.041)
  cylinder(sub(b,pin),add(b,pin),.048,alloy,knee,.96,iron)
  beam(b,end,.066,.073,iron,knee,.68,.24)
  beam(shift(b,s*.023,0,0),shift(end,s*.017,.036,0),.052,.051,paint,knee,.66)
  block(shift(end,0,-.012,0),[.09,.046,.144],alloy,shoe,.68,.31)
  block(shift(end,0,.013,0),[.052,.038,.081],iron,shoe,.76,.22)
}

function tube({ at, cylinder },slot) {
  const end = at(slot)
  const along = z => shift(end,0,0,z)
  cylinder(along(-.483),along(-.017),.06,paint,13,.87,iron,12)
  cylinder(along(-.383),along(-.191),.066,alloy,13,.95,iron,12)
  cylinder(along(-.089),along(-.013),.063,iron,13,.91,alloy,12)
  cylinder(along(-.023),end,.044,alloy,13,.94,iron,12)
  cylinder(along(-.49),along(-.466),.045,iron,13,.96,light,12)
}

export function rocket(g) {
  const { at, block, cylinder, beam } = g
  const deck = at(1), cradle = at(7), pivot = at(13)
  block(deck,[.31,.176,.425],paint,1,.82,.31,[0,-.025],alloy)
  block(shift(deck,0,-.072,0),[.215,.089,.353],iron,1,1.17,.26)
  for (const leg of g.legs) runner(g,leg)
  for (const slot of [16,17]) {
    const p = at(slot)
    block(p,[.099,.108,.207],alloy,slot,.71,.24)
    block(shift(p,0,.047,0),[.064,.04,.155],paint,slot,.76,.18)
  }
  cylinder(shift(deck,0,.046,0),shift(deck,0,.145,0),.116,iron,1,.88,alloy,14)
  cylinder(shift(cradle,0,-.069,0),shift(cradle,0,.051,0),.122,alloy,7,1.21,iron,14)
  const sight = at(18)
  beam(cradle,sight,.159,.122,paint,7,.63,.31)
  cylinder(sight,shift(sight,0,0,.075),.034,iron,18,.74,light)
  for (const s of [-1,1]) {
    const fork = shift(pivot,s*.135,0,0)
    beam(shift(cradle,s*.092,0,0),fork,.075,.104,paint,7,.84,.29)
    cylinder(shift(fork,-s*.026,0,0),shift(fork,s*.035,0,0),.066,alloy,7,1,iron)
  }
  cylinder(shift(pivot,-.128,0,0),shift(pivot,.128,0,0),.057,iron,13)
  block(shift(pivot,0,.009,.141),[.258,.214,.088],paint,13,1.17,.24)
  for (const slot of [22,21,20]) tube(g,slot)
}
