import { alloy, iron, light, paint, sides } from './forge.mjs'

const shift = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
const mix = (start,end,t) => start.map((x,i) => x+(end[i]-x)*t)

function crawler({ block, beam, cylinder },at) {
  const seat = at(2)
  block([0,.348,0],[.665,.282,.677],iron,1,1.06,.23,[0,-.056],alloy)
  block([0,.457,-.046],[.792,.166,.792],paint,1,.78,.24,[0,.041],alloy)
  for (const side of sides) {
    block([side*.273,.464,-.205],[.091,.061,.364],iron,1,.75,.16)
    for (let i=0;i<4;++i) block([side*.273,.497,-.325+.074*i],[.068,.014,.031],light,1)
  }
  cylinder([0,.528,0],seat,.324,iron,1,.86,alloy,16)
  cylinder(seat,[0,.654,0],.345,alloy,2,.893,paint,12)
  block([0,.731,-.039],[.597,.214,.518],paint,2,.78,.226,[0,-.074],alloy)
  for (let hip=3;hip<=6;++hip) {
    const joint = hip+4, pad = hip+8
    const a = at(hip), b = at(joint), c = at(pad)
    const side = Math.sign(a[0])
    cylinder(shift(a,-side*.086,0,0),a,.068,iron,1,1.08,alloy)
    beam(a,b,.192,.115,alloy,hip,.784,.2,iron)
    beam(shift(a,0,.052,0),shift(b,0,.046,0),.23,.083,paint,hip,.647)
    beam(b,c,.127,.128,iron,joint,1.2)
    block(b,[.166,.117,.18],paint,joint,.788,.18,[0,0],light)
    block(shift(c,0,-.044,0),[.164,.112,.217],iron,pad,1.18,.254,[0,0],alloy)
    block(shift(c,0,-.062,0),[.2,.021,.221],paint,pad,.976,.23)
  }
  const gun = at(18), port = at(17)
  const breech = shift(gun,0,0,-.472)
  block(shift(breech,0,0,-.005),[.24,.137,.438],iron,2,.864,.177,[0,0],alloy)
  beam(breech,shift(gun,0,0,-.02),.177,.118,alloy,2,.68,.195,iron)
  cylinder(shift(gun,0,0,-.061),gun,.044,light,18,.612,light,10)
  for (const side of sides) {
    beam(shift(breech,side*.087,0,.165),shift(gun,side*.052,0,-.057),.054,.042,paint,2,.625)
  }
  const cradle = shift(port,-.153,-.056,0)
  beam([0,.781,-.147],cradle,.145,.111,iron,2,.851)
  cylinder(cradle,port,.079,alloy,2,.694,light,10)
  cylinder(mix(cradle,port,.4),mix(cradle,port,.8),.083,paint,2,.875,iron,10)
}

function legs({ block, beam, cylinder },at,hip,knee,hinge,ankle,foot) {
  const a = at(hip), b = at(knee), c = at(hinge), d = at(ankle), e = at(foot)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.16,0,0),a,.039,alloy,1,.96,iron)
  beam(a,b,.259,.158,iron,hip,.759,.21)
  beam(shift(a,0,-.012,.07),shift(b,0,.023,.079),.25,.137,paint,hip,.794,.24,alloy)
  cylinder(shift(b,-.121,0,0),shift(b,.121,0,0),.041,alloy,knee,1,light,10)
  beam(b,c,.197,.075,iron,knee,.87,.192)
  block(c,[.215,.086,.236],alloy,hinge,.81,.19,[0,0],paint)
  beam(c,d,.195,.156,iron,hinge,.689,.17)
  beam(shift(c,0,0,.066),shift(mix(c,d,.79),0,0,.072),.278,.163,paint,hinge,.671,.226,alloy)
  for (const side of sides) {
    cylinder(shift(c,side*.08,0,-.054),shift(d,side*.047,0,-.047),.019,alloy,hinge,.769)
  }
  const base = shift(e,0,.01,0)
  beam(d,shift(base,0,.031,0),.107,.032,iron,ankle,.934)
  block(shift(base,0,.015,.072),[.339,.03,.57],iron,foot,.84,.17,[0,-.028],alloy)
  block(shift(base,0,.039,.034),[.307,.024,.418],paint,foot,.74,.21,[0,-.025],alloy)
  for (const side of sides)
    block(shift(base,side*.087,.032,.264),[.096,.01,.089],light,foot,.763,.23)
}

function battery({ block, beam, cylinder },at,shoulder,elbow,outlet,turn,barrel,muzzle) {
  const a = at(shoulder), b = at(elbow), end = at(outlet)
  const base = at(turn), tip = at(muzzle)
  const s = Math.sign(a[0])
  const chest = s > 0 ? 5 : 6
  beam(at(chest),a,.243,.153,iron,chest,.78)
  beam(shift(a,-s*.33,.008,-.041),a,.368,.101,paint,chest,.842,.23,alloy)
  block(a,[.384,.101,.37],paint,shoulder,.842,.22,[0,0],alloy)
  beam(a,b,.244,.13,alloy,shoulder,.848,.196)
  cylinder(shift(b,-.111,0,0),shift(b,.111,0,0),.047,iron,elbow,.986,alloy,12)
  beam(b,mix(b,end,.67),.29,.12,paint,elbow,.676,.221,alloy)
  beam(mix(b,end,.38),mix(b,end,.98),.17,.069,iron,elbow,.707,.139,light)
  for (const side of sides) {
    const from = shift(mix(b,end,.291),side*.134,0,0)
    beam(from,shift(mix(b,end,.923),side*.087,0,0),.056,.03,alloy,elbow,.737,.19,light)
    for (const t of [.16,.26,.36])
      block(shift(mix(b,end,t),side*.099,.049,0),[.031,.013,.069],light,elbow)
  }
  cylinder(mix(b,end,.952),end,.027,light,elbow,.938)
  if (elbow === 17) {
    for (const claw of [22,23]) {
      const sign = claw === 22 ? 1 : -1
      beam(at(claw),shift(end,0,.051*sign,-.093),.087,.032,alloy,claw,.64,.24,light)
    }
  }
  beam(a,base,.227,.114,alloy,shoulder,.548,.181)
  block(base,[.14,.053,.178],iron,turn,.837,.194,[0,0],alloy)
  cylinder(at(barrel),tip,.021,alloy,barrel,.794,light,8)
}

function strider(g,at) {
  const { block, beam, cylinder } = g
  legs(g,at,3,9,13,19,27)
  legs(g,at,4,10,14,20,28)
  const hub = at(1), eye = at(8)
  cylinder(shift(hub,0,-.039,0),shift(hub,0,.043,0),.372,iron,1,1.19,alloy,12)
  block(shift(hub,0,.094,.074),[.654,.172,.683],paint,1,1.2,.246,[0,.107],iron)
  block([0,.798,.235],[.79,.155,.776],paint,2,.724,.195,[0,.069],alloy)
  for (const side of sides) {
    beam([side*.206,.635,.339],[side*.268,.803,.547],.151,.118,alloy,2,.844)
    block([side*.228,.815,.56],[.076,.051,.067],light,2,.768)
    for (let i=0;i<5;++i)
      block([side*.172,.71+.022*i,-.137+.011*i],[.214,.012,.087],iron,2)
  }
  const back = shift(eye,0,0,-.291)
  beam(back,shift(eye,0,0,-.02),.236,.119,iron,8,.742,.146,alloy)
  cylinder(shift(eye,0,0,-.044),eye,.039,light,8,.743,light,12)
  battery(g,at,11,15,25,16,21,29)
  battery(g,at,12,17,26,18,24,30)
}

export function heavySurface(g) {
  const at = slot => g.bones[slot].rest.map((x,i) => x/g.dims[i])
  if (g.id === 'xrl0305') crawler(g,at)
  else if (g.id === 'xsl0401') strider(g,at)
  else throw Error('Unknown heavy model')
  return g.finish()
}
