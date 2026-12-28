import { alloy, iron, light, paint, sides } from './forge.mjs'
import { walkRig } from './mounts.mjs'

const shift = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
const mix = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t)

function outrigger({ at, block, beam, cylinder },deck,hip,knee,sole) {
  const a = at(hip), b = at(knee), c = at(sole)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.136,0,0),shift(a,s*.071,0,0),.093,iron,deck,.8,alloy,12)
  beam(a,b,.147,.121,alloy,hip,.71,.26)
  beam(shift(a,s*.019,.03,.019),shift(b,s*.023,.038,.044),.212,.151,paint,hip,.49,.28,alloy)
  cylinder(shift(b,-s*.08,0,0),shift(b,s*.103,0,0),.084,iron,knee,.91,alloy,12)
  cylinder(shift(b,s*.094,0,0),shift(b,s*.116,0,0),.048,alloy,knee,.66,light,12)
  beam(b,c,.116,.112,iron,knee,.69,.23)
  beam(shift(b,0,-.033,.035),shift(mix(b,c,.85),0,0,.037),.185,.129,paint,knee,.52,.27,alloy)
  cylinder(shift(b,0,-.026,-.056),shift(c,0,.034,-.044),.031,alloy,knee,.64)
  block(shift(c,0,-.053,.045),[.234,.048,.443],iron,sole,.93,.32,[0,-.009],alloy)
  block(shift(c,0,.011,.043),[.214,.103,.399],paint,sole,.48,.31,[0,-.05],alloy)
  cylinder(shift(c,-.077,0,0),shift(c,.077,0,0),.056,alloy,sole,.97,iron)
}

function lance(g) {
  const { at, block, beam, cylinder } = g
  const { supports } = walkRig(g.id,g.edition)
  for (const chain of supports) outrigger(g,0,...chain)
  if (supports.length === 4) {
    for (const s of sides) {
      const end = z => shift(at(0),s*.158,-.052,z)
      beam(end(-.595),end(.595),.112,.134,iron,0,.81,.21,alloy)
      beam(end(-.53),end(.53),.139,.151,paint,0,.72,.36,alloy)
    }
  }
  const base = at(0), ring = at(1), pivot = at(6), tip = at(17)
  block(shift(base,0,-.027,0),[.421,.156,.347],paint,0,1.19,.34,[0,.021],alloy)
  cylinder(shift(ring,0,-.045,0),shift(ring,0,.021,0),.216,iron,0,.96,alloy,16)
  cylinder(shift(ring,0,.009,0),shift(ring,0,.121,0),.227,paint,1,.71,alloy,16)
  beam(shift(ring,0,.059,.037),shift(ring,0,.228,.191),.244,.163,alloy,1,.57,.31,light)
  cylinder(shift(pivot,-.226,0,0),shift(pivot,.226,0,0),.114,iron,1,1,alloy,16)
  for (const s of sides) {
    const cheek = shift(pivot,s*.166,0,0)
    beam(shift(ring,s*.117,.056,-.007),cheek,.149,.234,paint,1,.78,.29,alloy)
    beam(shift(ring,s*.153,.107,-.057),shift(cheek,s*.072,.121,-.18),.098,.139,alloy,1,.28,.27,paint)
    cylinder(shift(cheek,s*.049,0,0),shift(cheek,s*.084,0,0),.092,paint,1,.72,light,12)
    beam(shift(mix(pivot,tip,.17),s*.104,0,0),shift(mix(pivot,tip,.93),s*.071,.022,0),.078,.136,paint,6,.39,.27,alloy)
  }
  cylinder(mix(pivot,tip,-.189),mix(pivot,tip,.345),.106,alloy,6,1.14,iron,12)
  cylinder(mix(pivot,tip,.29),mix(pivot,tip,.91),.091,iron,6,.61,alloy,12)
  for (const t of [.41,.52,.63])
    cylinder(mix(pivot,tip,t),mix(pivot,tip,t+.037),.098,light,6,.91,light,12)
  cylinder(mix(pivot,tip,.837),mix(pivot,tip,.98),.071,alloy,6,1.13,iron,12)
  cylinder(mix(pivot,tip,.962),tip,.046,light,6,.88,light,12)
}

function howitzer(g) {
  const { at, block, beam, cylinder } = g
  outrigger(g,1,3,4,8)
  outrigger(g,1,5,6,9)
  const base = at(1), ring = at(2), pivot = at(7), tip = at(17)
  block(base,[.523,.218,.51],iron,1,1.12,.31,[0,-.029],alloy)
  block(shift(base,0,.091,-.016),[.646,.113,.631],paint,1,.81,.33,[0,.014],alloy)
  cylinder(shift(ring,0,-.088,0),shift(ring,0,-.039,0),.254,alloy,1,.83,iron,16)
  cylinder(shift(ring,0,-.062,0),shift(ring,0,.032,0),.225,iron,2,1.12,paint,16)
  block(shift(ring,0,.057,-.092),[.547,.219,.618],paint,2,.68,.31,[0,-.08],alloy)
  beam(shift(ring,0,.133,-.292),shift(ring,0,.219,-.035),.224,.091,iron,2,.64,.22,light)
  cylinder(shift(pivot,-.282,0,0),shift(pivot,.282,0,0),.099,iron,2,1,alloy,12)
  for (const s of sides) {
    const hub = shift(pivot,s*.222,0,0)
    const fin = shift(ring,s*.341,.167,-.373)
    beam(shift(ring,s*.178,0,-.127),hub,.218,.243,alloy,2,.77,.3,iron)
    beam(shift(hub,s*.038,.01,-.019),fin,.186,.271,paint,2,.57,.32,alloy)
    beam(shift(hub,s*.09,.052,-.117),shift(fin,s*.004,.071,.027),.074,.09,alloy,2,.52,.3,light)
    cylinder(shift(hub,s*.065,0,0),shift(hub,s*.139,0,0),.118,iron,2,.67,light,12)
    beam(shift(mix(pivot,tip,.26),s*.101,0,0),shift(mix(pivot,tip,.96),s*.123,.01,0),.117,.171,paint,7,.54,.29,alloy)
  }
  cylinder(mix(pivot,tip,-.094),mix(pivot,tip,.424),.123,iron,7,1.08,alloy,12)
  cylinder(mix(pivot,tip,.377),mix(pivot,tip,.779),.11,light,7,.89,light,12)
  cylinder(mix(pivot,tip,.707),mix(pivot,tip,.968),.127,alloy,7,1.11,iron,12)
  cylinder(mix(pivot,tip,.936),tip,.087,iron,7,.87,light,12)
}

function leg({ at, block, beam, cylinder },hip,knee,ankle,foot) {
  const a = at(hip), b = at(knee), c = at(ankle), d = at(foot)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.131,0,0),shift(a,s*.094,0,0),.095,iron,1,.87,alloy)
  beam(a,b,.175,.163,iron,hip,.89)
  block(shift(a,s*.014,-.082,.042),[.235,.201,.21],paint,hip,.94,.14,[0,.034],alloy)
  cylinder(shift(b,-s*.097,0,0),shift(b,s*.123,0,0),.078,alloy,knee,.96,iron)
  beam(b,c,.19,.123,iron,knee,.83)
  beam(shift(b,s*.07,.013,.019),shift(c,s*.056,.024,-.037),.11,.142,paint,knee,.91,.17,alloy)
  cylinder(shift(c,-s*.09,0,0),shift(c,s*.115,0,0),.079,alloy,ankle,1,iron)
  beam(c,d,.164,.133,iron,ankle,.77)
  cylinder(shift(c,s*.068,0,-.029),shift(d,s*.065,0,-.033),.031,alloy,ankle,.77)
  block(shift(d,0,-.149,.058),[.29,.062,.466],iron,foot,.97,.11,[0,0],alloy)
  block(shift(d,0,-.087,.038),[.267,.103,.404],paint,foot,.79,.16,[0,-.05],iron)
  block(shift(d,0,-.019,0),[.219,.133,.193],alloy,foot,.78,.15,[0,-.034],paint)
  for (const side of sides)
    block(shift(d,side*.071,-.096,.222),[.102,.069,.117],alloy,foot,.86,.13,[0,-.028])
}

function plasma(g) {
  const { at, block, beam, cylinder } = g
  leg(g,2,5,8,10)
  leg(g,3,6,9,11)
  const base = at(1), ring = at(4), pivot = at(7), tip = at(13)
  block(shift(base,0,.044,0),[.442,.217,.39],iron,1,1.18,.13,[0,.025],alloy)
  cylinder(shift(ring,0,-.061,0),shift(ring,0,.034,0),.242,alloy,1,.91,iron,12)
  block(shift(ring,0,.039,0),[.49,.129,.442],iron,4,1.14,.17,[0,-.033],paint)
  block(shift(ring,0,.181,0),[.463,.224,.517],paint,4,.89,.125,[0,-.057],alloy)
  block(shift(ring,.037,.294,-.057),[.311,.142,.362],alloy,4,.79,.17,[0,.063],paint)
  block(shift(ring,0,.207,.224),[.301,.101,.109],iron,4,.97)
  block(shift(ring,0,.213,.278),[.207,.042,.036],light,4,.92)
  const pack = shift(ring,.295,.218,-.049)
  block(pack,[.231,.302,.417],paint,4,1.07,.14,[0,-.029],iron)
  for (let i=0;i<4;++i)
    block(shift(pack,0,.158,-.155+i*.079),[.18,.037,.047],alloy,4,.83)
  beam(shift(ring,-.162,.089,-.072),shift(pivot,.059,0,0),.248,.182,alloy,4,.93)
  cylinder(shift(pivot,.223,0,0),shift(pivot,-.155,0,0),.143,iron,4,1,alloy,12)
  cylinder(shift(pivot,-.143,0,0),shift(pivot,-.183,0,0),.102,paint,4,.79,iron,10)
  beam(shift(pivot,0,0,-.189),mix(pivot,tip,.446),.251,.237,paint,7,.89,.14,iron)
  beam(mix(pivot,tip,.417),mix(pivot,tip,.89),.185,.17,iron,7,.8,.19,alloy)
  for (const t of [.51,.59,.67,.75])
    beam(mix(pivot,tip,t),mix(pivot,tip,t+.031),.194,.191,alloy,7,.99,.2)
  for (const s of sides)
    beam(shift(mix(pivot,tip,.318),s*.081,.043,0),shift(mix(pivot,tip,.846),s*.074,.041,0),.048,.043,light,7,.92)
  beam(mix(pivot,tip,.821),mix(pivot,tip,.982),.221,.209,paint,7,.93,.16,iron)
  cylinder(mix(pivot,tip,.962),tip,.074,alloy,7,.87,light,12)
}

export function siege(g) {
  if (g.id === 'ual0303') lance(g)
  else if (g.id === 'xal0305') howitzer(g)
  else if (g.id === 'xel0305') plasma(g)
  else throw Error('Unknown siege model')
}
