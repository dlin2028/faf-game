import { paint, alloy, iron, light, sides } from './forge.mjs'
import { add, sub, mul } from './joints.mjs'
import { pad, stabilizers } from './line-walk.mjs'

const shift = (p,...v) => add(p,v)
const along = (p,q,t) => add(p,mul(sub(q,p),t))

function forkedLeg({ at, beam, cylinder, block },hip,thigh,hock,heel) {
  const a = at(hip), b = at(thigh), c = at(hock), foot = at(heel)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.103,0,0),shift(a,s*.059,0,0),.086,alloy,1,.77,iron,12)
  beam(a,b,.119,.127,paint,hip,.72,.27,iron)
  cylinder(shift(b,-s*.066,0,0),shift(b,s*.082,0,0),.056,iron,thigh,.83,alloy,12)
  beam(b,c,.091,.075,alloy,thigh,.9)
  cylinder(shift(c,-s*.067,0,0),shift(c,s*.067,0,0),.064,paint,hock,.89,alloy,12)
  const shaft = along(c,foot,.82)
  beam(c,foot,.096,.102,iron,hock,.54)
  beam(along(c,foot,.09),shaft,.135,.145,paint,hock,.6,.27,alloy)
  block(shift(foot,0,.015,.016),[.129,.068,.156],iron,heel,.85,.27)
  for (const k of sides) {
    const point = shift(foot,k*.042,0,.13)
    beam(foot,point,.066,.036,alloy,heel,.35,.19)
  }
  cylinder(shift(foot,0,.027,.002),shift(foot,0,.035,-.096),.036,paint,heel,.79,light,8)
}

function launcher({ at, cylinder, beam },shoulder,exit) {
  const a = at(shoulder), end = at(exit)
  const s = Math.sign(a[0])
  const rear = shift(a,0,0,-.181)
  cylinder(shift(a,-s*.159,0,0),a,.093,iron,2,.94,alloy,12)
  cylinder(rear,along(a,end,.59),.137,paint,shoulder,.72,iron,12)
  cylinder(a,end,.052,alloy,shoulder,.67,light,12)
  const lip = shift(end,0,0,-.038)
  cylinder(lip,shift(end,0,0,-.009),.046,iron,shoulder,1.08,alloy,12)
  for (const k of sides) {
    const root = shift(a,s*.064,k*.062,-.123)
    beam(root,shift(lip,s*.028,k*.065,0),.063,.051,alloy,shoulder,.73,.29,paint)
    beam(shift(root,s*.016,0,-.022),shift(rear,s*.113,k*.109,-.147),.082,.053,paint,shoulder,.27,.24,light)
  }
}

export function twin(g) {
  const { at, block, cylinder, beam } = g
  const core = at(1), shoulder = at(2)
  cylinder(shift(core,0,-.095,0),shift(core,0,.098,0),.196,iron,1,1.08,alloy,12)
  cylinder(shift(shoulder,0,-.09,0),shift(shoulder,0,.129,0),.246,paint,2,.87,alloy,12)
  block(shift(shoulder,0,.065,-.046),[.382,.213,.444],alloy,2,.79,.31,[0,-.035],iron)
  block(shift(shoulder,0,.173,-.078),[.231,.106,.301],paint,2,.48,.17,[0,-.059])
  cylinder(shift(shoulder,0,.073,.143),shift(shoulder,0,.073,.243),.093,iron,2,.61,light,8)
  for (const s of sides) {
    const base = shift(shoulder,s*.099,.054,-.129)
    const tip = shift(shoulder,s*.176,.22,-.354)
    beam(base,tip,.136,.142,paint,2,.39,.21,alloy)
    beam(shift(base,s*.05,.05,0),shift(tip,s*.01,.01,.015),.045,.033,light,2,.73)
  }
  forkedLeg(g,3,8,10,15)
  forkedLeg(g,4,9,11,16)
  launcher(g,5,13)
  launcher(g,6,14)
}

function brace({ at, block, beam, cylinder },hip,knee,side,dir) {
  const joint = at(hip), ankle = at(knee), foot = pad(ankle,side,dir)
  const inner = shift(joint,-side*.159,.018,-dir*.065)
  cylinder(inner,joint,.072,alloy,hip,1.17,iron)
  beam(joint,ankle,.107,.086,iron,hip,.67,.18)
  beam(along(joint,ankle,.07),along(joint,ankle,.85),.133,.125,paint,hip,.8,.23,alloy)
  cylinder(shift(ankle,-side*.068,0,0),shift(ankle,side*.064,0,0),.067,iron,knee,.94,light,10)
  beam(ankle,foot,.103,.098,alloy,knee,.49,.21,iron)
  const spur = along(ankle,foot,.62)
  beam(along(ankle,spur,.04),spur,.135,.137,paint,knee,.74,.2,iron)
  block(foot,[.074,.053,.066],iron,knee,.8,.22)
}

export function mortar(g) {
  const { at, block, cylinder, beam } = g
  const center = at(1), bearing = at(4), trunnion = at(9), end = at(13)
  block(shift(center,0,-.064,.118),[.579,.178,.694],iron,1,1.06,.27,[0,-.026],alloy)
  block(shift(center,0,-.111,.329),[.421,.135,.347],paint,1,.8,.21,[0,.107],alloy)
  cylinder(shift(bearing,0,-.073,0),bearing,.256,alloy,1,.9,iron,14)
  for (const args of stabilizers) brace(g,...args)
  cylinder(shift(bearing,0,-.08,0),shift(bearing,0,.074,0),.206,paint,4,.81,iron,14)
  for (const s of sides) {
    const root = shift(bearing,.134*s,.056,-.023)
    const tip = shift(root,.069*s,.053,-.223)
    beam(root,tip,.121,.131,paint,4,.77,.22,alloy)
    cylinder(shift(tip,0,0,.048),shift(tip,0,0,-.014),.032,iron,4,.9,light,8)
  }
  const tail = along(trunnion,end,-.31)
  cylinder(tail,along(trunnion,end,.43),.118,iron,9,.88,alloy,12)
  cylinder(trunnion,along(trunnion,end,.88),.08,paint,9,.74,alloy,12)
  cylinder(along(trunnion,end,.78),end,.054,iron,9,.83,light,12)
  for (let k=0;k<3;++k) {
    const f = .49+k*.129
    cylinder(along(trunnion,end,f),along(trunnion,end,f+.061),.081-k*.004,alloy,9,.93,paint,12)
  }
}
