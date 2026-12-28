import { alloy, iron, light, paint, sides, turn } from './forge.mjs'
import { add, mul, normal, rotate, sub, unit } from './joints.mjs'

const offset = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
const along = (a,b,t) => add(a,mul(sub(b,a),t))

function axle({cylinder},slot,center,axis,r,w) {
  const p = t => add(center,mul(axis,w*t))
  cylinder(p(-1),p(1),r,iron,slot,1,alloy,12)
  for (const s of sides)
    cylinder(p(.97*s),p(1.12*s),r*.73,alloy,slot,.76,paint,12)
}

function pillar(g,hip,knee,ankle,contact) {
  const { at, cylinder, beam, block } = g
  const a = at(hip), b = at(knee), c = at(ankle)
  const axis = [1,0,0]
  axle(g,hip,a,axis,.31,.308)
  axle(g,knee,b,axis,.34,.37)
  axle(g,ankle,c,axis,.22,.31)
  cylinder(a,b,.28,iron,hip,.83,iron,12)
  cylinder(along(a,b,.12),along(a,b,.77),.402,alloy,hip,.79,iron,16)
  cylinder(along(a,b,.28),along(a,b,.55),.394,paint,hip,.89,alloy,16)
  cylinder(b,c,.266,iron,knee,.67,iron,12)
  const ridge = offset(along(b,c,.39),0,0,.08)
  cylinder(offset(b,0,.032,.075),ridge,.33,paint,knee,1.23,alloy,16)
  cylinder(ridge,offset(along(b,c,.88),0,0,.021),.406,alloy,knee,.57,iron,16)
  const prow = offset(ridge,0,0,.379)
  beam(offset(b,0,.229,.298),prow,.429,.192,alloy,knee,.66,.34,paint)
  beam(prow,offset(ridge,0,-.665,.191),.277,.174,paint,knee,.26,.31,light)
  for (const s of sides)
    cylinder(offset(b,s*.225,0,-.084),offset(c,s*.179,0,-.09),.067,alloy,knee,.69,iron,8)

  const floor = offset(at(contact),0,.05,0)
  const p = (h,z) => offset(floor,0,h,z)
  block(p(.075,.083),[.806,.15,1.185],iron,ankle,.95,.34,[0,-.028],alloy)
  block(p(.239,.045),[.793,.283,1.08],alloy,ankle,.68,.36,[0,-.092],paint)
  cylinder(p(.245,-.063),c,.341,paint,ankle,.68,iron,12)
  beam(p(.301,.141),p(.145,.746),.609,.244,paint,ankle,.43,.32,light)
}

function tractor(g,yaw,pitch,muzzle,grip) {
  const { at, cylinder, beam } = g
  const a = at(yaw), b = at(pitch), s = Math.sign(a[0])
  const shoulder = offset(a,-s*.219,.249,-.384)
  const tendon = offset(along(a,b,.64),s*.036,0,-.328)
  cylinder(offset(a,0,-.241,-.105),offset(a,0,.198,-.105),.215,iron,yaw,.92,alloy,16)
  cylinder(offset(a,-s*.17,0,-.112),shoulder,.218,paint,2,1.45,alloy,16)
  cylinder(shoulder,offset(a,-s*.128,.413,-.77),.329,alloy,2,.971,iron,16)
  cylinder(offset(a,-s*.135,.394,-.753),offset(a,-s*.214,.41,-1.177),.317,paint,2,.216,alloy,16)
  cylinder(offset(a,s*.026,.021,-.132),tendon,.217,paint,yaw,.92,iron,14)
  cylinder(offset(a,s*.068,-.124,-.177),along(a,tendon,.626),.243,alloy,yaw,.954,paint,14)
  cylinder(tendon,b,.201,alloy,yaw,.691,iron,14)
  axle(g,pitch,b,[1,0,0],.249,.281)

  const end = at(muzzle)
  const z = d => offset(end,0,0,d)
  cylinder(b,z(-.187),.191,iron,pitch,.66,iron,14)
  cylinder(offset(b,0,-.192,.339),offset(z(-.967),0,-.092,0),.233,alloy,pitch,.799,paint,14)
  cylinder(z(-.824),z(-.492),.207,paint,pitch,.74,alloy,14)
  for (const side of sides)
    beam(offset(b,side*.168,-.148,.413),offset(end,side*.181,-.092,-.571),
      .154,.222,paint,pitch,.348,.34,alloy)
  cylinder(z(-.548),z(-.22),.132,light,pitch,.87,light,14)
  cylinder(z(-.354),z(-.117),.214,alloy,pitch,1.054,iron,16)
  cylinder(z(-.13),z(-.099),.153,iron,pitch,.87,light,16)

  const clamp = (i,r,d) => {
    const angle = (i/6+.25)*turn
    return offset(at(grip),r*Math.cos(angle),r*Math.sin(angle),d)
  }
  for (let i=0;i<6;i++) {
    beam(clamp(i,.225,-.082),clamp(i+1,.225,-.082),.048,.059,light,grip,1,.19)
    if (i%2) continue
    const knuckle = clamp(i,.259,-.015)
    beam(clamp(i,.179,-.193),knuckle,.115,.082,paint,grip,.84,.32,alloy)
    beam(knuckle,clamp(i,.18,.17),.101,.084,light,grip,.32,.26,light)
  }
}

function sentinel(g) {
  const { at, cylinder, beam } = g
  const waist = at(2), eye = at(5)
  const spine = (h,z=0) => offset(waist,0,h,z)
  cylinder(spine(-.705,-.131),spine(-.214,-.051),.412,alloy,0,1.48,iron,16)
  cylinder(spine(-.242,-.064),spine(-.087),.604,paint,0,.82,alloy,16)
  cylinder(spine(-.132),spine(.165),.453,iron,0,.921,alloy,16)
  cylinder(spine(.047),spine(.816,.078),.522,alloy,2,1.32,iron,16)
  cylinder(spine(.746,.106),spine(1.198,.167),.688,paint,2,1.12,alloy,16)
  cylinder(spine(1.183,.136),spine(1.573,-.061),.766,alloy,2,.608,paint,16)
  cylinder(spine(1.462,-.12),offset(eye,0,-.11,-.222),.339,iron,2,.72,alloy,16)
  const keel = spine(1.087,.883)
  beam(spine(.34,.592),keel,.153,.134,iron,2,1.32,.31,alloy)
  beam(keel,spine(1.41,.423),.207,.178,alloy,2,.73,.29,light)
  beam(spine(.718,.771),offset(keel,0,.005,.073),.046,.062,light,2,1.4,.24,light)
  const port = at(17)
  cylinder(offset(port,0,-.415,.254),port,.227,iron,2,.82,alloy,12)
  cylinder(offset(port,0,-.11,0),port,.136,alloy,2,.79,light,12)

  for (const [hip,knee,ankle,contact,yaw,pitch,muzzle,grip,anchor] of [
    [3,10,14,24,9,13,22,23,16], [1,4,11,19,6,12,20,21,15],
  ]) {
    const s = Math.sign(at(hip)[0])
    beam(spine(-.33,-.13),at(hip),.655,.624,paint,0,.81,.34,iron)
    pillar(g,hip,knee,ankle,contact)
    cylinder(spine(1.058,-.065),offset(at(yaw),0,0,-.075),.42,iron,2,.594,alloy,14)
    const crest = at(anchor)
    beam(spine(.37,.57),offset(crest,-s*.25,-.272,.592),.288,.254,paint,2,1.39,.35,alloy)
    beam(offset(crest,-s*.269,-.268,.586),crest,.389,.294,alloy,2,.47,.36,light)
    tractor(g,yaw,pitch,muzzle,grip)
  }
  const z = d => offset(eye,0,0,d)
  cylinder(z(-.672),z(-.386),.181,paint,5,2.055,iron,16)
  cylinder(z(-.391),z(-.117),.39,alloy,5,1.15,paint,20)
  for (const s of sides) {
    const brow = offset(eye,s*.271,.382,-.231)
    beam(offset(eye,s*.409,-.086,-.194),brow,.153,.179,paint,5,.82,.31,alloy)
    beam(brow,offset(eye,0,.527,-.468),.139,.153,alloy,5,.41,.3,light)
  }
  cylinder(z(-.156),z(-.043),.41,paint,5,.83,iron,20)
  cylinder(z(-.064),z(-.018),.272,iron,5,.79,alloy,20)
  cylinder(z(-.036),eye,.185,light,5,.72,light,20)
}

function spar(g,hip,elbow,knee,tip) {
  const { at, beam, cylinder } = g
  const a = at(hip), b = at(elbow), c = at(knee), d = at(tip)
  const axis = normal([0,1,0],sub(b,a))
  const raised = (p,h) => offset(p,0,h,0)
  axle(g,hip,a,axis,.154,.166)
  axle(g,elbow,b,axis,.163,.186)
  axle(g,knee,c,axis,.127,.138)
  beam(a,b,.266,.2,iron,hip,.92,.15)
  beam(raised(along(a,b,.127),.094),raised(b,.1),.332,.171,paint,hip,1.06,.14,alloy)
  beam(raised(along(a,b,.547),.196),raised(along(a,b,1.083),.18),.268,.104,alloy,hip,.61,.11,iron)
  beam(b,c,.207,.238,iron,elbow,.75,.15)
  for (const s of sides)
    cylinder(add(b,mul(axis,.117*s)),add(c,mul(axis,.103*s)),.044,alloy,elbow,.81,iron,8)
  beam(raised(along(b,c,.1),.11),raised(along(b,c,.708),.083),.304,.178,paint,elbow,.62,.14,alloy)
  beam(raised(c,.067),raised(along(b,c,.853),.129),.193,.161,alloy,knee,.87,.12,iron)

  const end = along(c,d,1-.056/(c[1]-d[1]))
  beam(c,end,.19,.225,iron,knee,.292,.19,alloy)
  beam(along(c,d,.096),along(c,d,.684),.235,.287,paint,knee,.475,.16,iron)
  beam(along(c,d,.606),along(c,d,.746),.157,.196,alloy,knee,.818,.11,iron)
}

function bolter(g,yaw,pitch,muzzle) {
  const { at, block, beam, cylinder } = g
  const a = at(yaw), b = at(pitch), tip = at(muzzle)
  const z = d => offset(tip,0,0,d)
  cylinder(offset(a,0,-.129,0),offset(a,0,-.019,0),.139,iron,yaw,.735,alloy,12)
  block(offset(a,0,-.002,0),[.191,.058,.157],paint,yaw,.78,.19,[0,.032],alloy)
  axle(g,pitch,b,[1,0,0],.096,.135)
  beam(offset(b,0,0,-.061),z(-.278),.182,.149,iron,pitch,.724,.12,alloy)
  beam(offset(b,0,.057,-.069),z(-.217),.186,.111,paint,pitch,.747,.12,alloy)
  cylinder(offset(b,0,0,.128),z(-.02),.059,alloy,pitch,.779,iron,10)
  cylinder(z(-.105),z(-.011),.077,iron,pitch,.84,alloy,10)
  cylinder(z(-.016),tip,.041,iron,pitch,.87,light,10)
}

function lance(g) {
  const { at, block, beam, cylinder } = g
  const base = at(1), pivot = at(10), drum = at(19), muzzle = at(35)
  cylinder(offset(base,0,-.18,0),base,.526,iron,0,.914,alloy,12)
  cylinder(offset(base,0,-.063,0),offset(base,0,.084,0),.494,alloy,1,.93,paint,12)
  beam(base,pivot,.578,.512,paint,1,.922,.186,iron)
  axle(g,10,pivot,[1,0,0],.281,.395)
  const z = d => offset(drum,0,0,d)
  const rear = z(-1.721)
  block(offset(rear,0,0,.176),[.76,.495,1.142],iron,10,.923,.14,[0,.042],alloy)
  for (const s of sides) {
    const strut = offset(pivot,s*.307,0,0)
    beam(strut,offset(rear,s*.292,.063,.189),.148,.456,alloy,10,1.048,.22,paint)
    beam(offset(rear,s*.279,.105,-.357),z(-.102),.303,.438,paint,10,.419,.128,iron)
    beam(offset(rear,s*.331,-.082,.3),offset(z(-.35),s*.14,-.159,0),.171,.168,alloy,10,.687,.153,iron)
  }
  cylinder(rear,z(-.026),.3,iron,10,.768,alloy,12)
  cylinder(z(-.423),z(-.117),.318,alloy,10,.943,iron,12)
  cylinder(z(-.152),z(.036),.252,iron,10,.924,paint,12)

  const tip = d => offset(muzzle,0,0,d)
  cylinder(z(-.09),tip(-.045),.147,iron,10,.742,alloy,16)
  cylinder(tip(-.176),tip(-.017),.159,alloy,10,.904,iron,12)
  cylinder(tip(-.03),muzzle,.089,light,10,.799,light,16)
  for (let i=0;i<4;i++) {
    const x = Math.cos(i*turn/4), y = Math.sin(i*turn/4)
    const rail = (d,r) => offset(drum,r*x,r*y,d)
    beam(rail(-.023,.152),rail(.79,.219),.122,.124,paint,19,.79,.157,alloy)
    cylinder(rail(.751,.22),rail(1.952,.149),.058,alloy,19,.807,iron,8)
    beam(rail(1.473,.187),rail(1.991,.152),.102,.112,paint,19,.73,.15,alloy)
  }
  cylinder(z(-.022),z(.137),.224,paint,19,.964,alloy,12)
  cylinder(z(.737),z(.854),.288,iron,19,.965,alloy,12)
  cylinder(z(1.383),z(1.534),.239,iron,19,.955,alloy,12)
  cylinder(z(1.921),z(2.068),.218,paint,19,.76,iron,12)
}

function spider(g) {
  const { at, block, beam, cylinder, bones } = g
  const body = at(0)
  const p = (x,y,z) => offset(body,x,y,z)
  block(p(0,-.691,.18),[1.155,.427,1.891],iron,0,1.286,.224,[0,-.069],alloy)
  block(p(0,-.336,-.024),[1.524,.421,2.474],paint,0,1.074,.255,[0,-.153],iron)
  block(p(0,-.03,-.163),[1.593,.296,2.598],alloy,0,.857,.266,[0,-.083],iron)
  block(p(0,.109,-.236),[1.32,.268,2.344],paint,0,.88,.168,[0,-.064],alloy)
  beam(p(0,-.326,.947),p(0,-.206,1.448),.749,.446,iron,0,.55,.183,alloy)
  beam(p(0,-.069,.73),p(0,-.108,1.427),.712,.311,paint,0,.417,.151,iron)
  beam(p(0,-.163,1.373),p(0,-.155,1.449),.256,.069,iron,0,.822,.134,light)

  for (const [hip,elbow,knee,tip] of [
    [6,15,22,40],[5,14,21,39],[4,13,20,38],[7,16,23,41],[8,17,24,42],[9,18,25,43],
  ]) {
    const seat = at(hip)
    beam(offset(seat,-.245*Math.sign(seat[0]),.266,0),seat,.383,.337,alloy,0,.74,.163,iron)
    spar(g,hip,elbow,knee,tip)
  }

  for (const [yaw,pitch,muzzle] of [[2,11,36],[3,12,37]]) {
    const s = Math.sign(at(yaw)[0])
    const seat = offset(at(yaw),0,-.157,0)
    beam(p(s*.564,-.286,.643),seat,.392,.233,alloy,0,.706,.166,iron)
    beam(p(s*.593,-.143,.599),offset(seat,0,.018,.127),.327,.135,paint,0,.774,.111,alloy)
    bolter(g,yaw,pitch,muzzle)
    beam(p(s*.594,-.112,-1.381),p(s*.681,.523,-.441),.397,.448,iron,0,.797,.158,alloy)
    beam(p(s*.597,.014,-1.31),p(s*.678,.657,-.405),.346,.306,paint,0,.88,.123,alloy)
  }
  for (const slot of [27,26,29,28,31,33]) {
    const end = at(slot), axis = unit(rotate(bones[slot].restRotation,[0,0,1]))
    const outlet = d => add(end,mul(axis,d))
    if (slot === 31) {
      cylinder(outlet(-.783),outlet(-.115),.248,alloy,0,.29,iron,12)
      cylinder(outlet(-.157),outlet(-.027),.086,iron,0,.698,alloy,12)
      cylinder(outlet(-.035),end,.046,iron,0,.89,light,12)
      continue
    }
    const r = slot < 30 ? .092 : .208
    cylinder(outlet(-4.2*r),outlet(-.146*r),r,alloy,0,.94,iron,10)
    cylinder(outlet(-1.357*r),outlet(-.107*r),1.088*r,iron,0,.92,alloy,10)
    cylinder(outlet(-.24*r),end,.673*r,iron,0,.892,light,10)
  }
  beam(p(0,-.234,-1.147),p(0,.941,-1.536),.818,.754,iron,0,.661,.17,alloy)
  for (const s of sides) {
    beam(p(s*.367,.094,-.787),p(s*.286,.905,-1.622),.426,.437,paint,0,.56,.123,alloy)
    for (let i=0;i<3;i++)
      beam(p(s*.302,.36+i*.167,-1.169-i*.118),p(s*.376,.436+i*.166,-1.123-i*.118),
        .234,.128,iron,0,.914,.091,alloy)
  }
  lance(g)
}

export function assaultHull(g) {
  if (g.id === 'ual0401') sentinel(g)
  else spider(g)
}
