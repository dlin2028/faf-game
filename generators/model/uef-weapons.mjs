import { armor } from './mobile.mjs'
import { alloy, iron, light, paint, sides } from './forge.mjs'

export function emplacement(g) {
  const twin = g.id === 'ueb2104'
  const barrel = twin ? 3 : 2
  const at = slot => g.bones[slot].rest.map((v,i) => v/g.dims[i])
  const [x,y,z] = at(1)
  const [px,py,pz] = at(barrel)
  const base = h => [x,h,z]
  g.block([x,.022,z],[.85,.049,.87],iron,0,.91,.23)
  g.cylinder(base(.035),base(y-.022),.376,alloy,0,.72,iron,8)
  g.cylinder(base(y-.034),base(y+.037),.281,iron,1,.94,paint,12)
  g.cylinder(base(y+.017),base(y+.121),.253,paint,1,.77,alloy,8)
  for (const side of sides) {
    const a = x+side*.159
    g.beam([a,y+.092,z],[a,py+.016,pz],.131,.203,paint,1,.76,.21,alloy)
    g.beam([a,y+.078,z-.157],[a,py-.015,pz-.062],.089,.084,iron,1,.77,.12,light)
    g.block([a,y+.126,z+.104],[.071,.056,.103],light,1,.81,.2)
  }
  g.cylinder([px-.173,py,pz],[px+.173,py,pz],.086,iron,barrel,1,alloy,12)
  for (const i of twin ? [4,5] : [3]) {
    const tip = at(i)
    const end = t => [tip[0],tip[1],pz+(tip[2]-pz)*t]
    const width = twin ? .083 : .171
    g.beam(end(-.177),end(.418),width,.119,paint,barrel,.87,.17,alloy)
    if (!twin) g.block([px,py+.038,pz+.017],[.158,.112,.167],alloy,barrel,.87,.28)
    g.cylinder(end(.38),tip,width*.344,iron,barrel,.97,light,10)
    g.cylinder(end(.76),end(.935),width*.451,alloy,barrel,.84,iron,10)
  }
  return g.finish()
}

export function interceptor(g) {
  const at = slot => g.bones[slot].rest.map((v,i) => v/g.dims[i])
  const exit = at(5)
  const back = z => [exit[0],exit[1],exit[2]-z]
  g.beam([0,.087,-.36],[0,.063,.337],.226,.387,paint,0,.58,.29,alloy)
  g.beam([0,.264,-.106],[0,.255,.186],.149,.217,iron,0,.56,.2,light)
  g.beam([0,.322,-.079],[0,.319,.144],.113,.148,alloy,0,.47,.32)
  for (const side of sides) {
    const p = at(side < 0 ? 1 : 2), tip = at(side < 0 ? 4 : 3)
    const aft = [p[0],p[1],p[2]+.062]
    const intake = [p[0]*.92,.105,.113]
    g.plate([[side*.061,.209],[side*.451,-.245],[tip[0],tip[2]],[side*.083,-.265]],.112,.114,paint,0,.91,alloy)
    g.beam([side*.166,.168,.024],[tip[0]*.974,.173,-.32],.04,.078,iron,0,.64,.23,light)
    g.beam([tip[0]*.933,.161,-.25],tip,.041,.097,paint,0,.6,.22,light)
    g.beam(aft,intake,.12,.238,iron,0,.87,.2,light)
    g.beam(aft,[p[0]+side*.046,.496,-.356],.049,.072,paint,0,.72,.16,alloy)
    g.cylinder(aft,p,.05,alloy,0,.84,light,10)
  }
  g.block(back(.084),[.099,.252,.078],iron,0,.75,.23)
  g.beam(back(.091),back(.013),.069,.155,alloy,5,.74,.2)
  g.cylinder(back(.022),exit,.023,iron,5,.85,light,10)
  return g.finish()
}

export function fieldGun(g) {
  const low = g.id === 'uel0202'
  const short = g.id === 'uel0203'
  const twin = g.id === 'uel0104' || low || short
  armor(g)
  const at = slot => g.bones[slot].rest.map((v,i) => v/g.dims[i])
  const [x,y,z] = at(1), pivot = at(2)
  const base = h => [x,h,z]
  if (low) {
    g.block([x,.675,z],[.298,.224,.227],iron,0,.89,.16)
    g.cylinder(base(.706),base(y),.145,alloy,1,.93,paint,12)
    g.block([x,y-.061,z+.043],[.326,.203,.264],paint,1,.77,.19)
  } else g.cylinder(base(.48),base(y),.181,iron,0,.88,alloy,12)
  g.cylinder(base(y-.016),base(y+.068),.187,paint,1,.92,alloy,12)
  g.block([x,y+.075,z-.058],[.244,.119,.159],iron,1,.79,.17,[0,-.022],paint)
  for (const side of sides) {
    const a = x+side*(low ? .164 : .111)
    g.beam([a,y+.03,z-.004],[a,pivot[1]+.02,pivot[2]],.078,.099,paint,1,.8,.18,alloy)
    g.block([a,y+.118,z-.082],[.054,.068,.085],alloy,1,.67,.22,[0,0],light)
  }
  const [cx,cy,cz] = pivot
  const axle = low ? .18 : .121
  g.cylinder([cx-axle,cy,cz],[cx+axle,cy,cz],.062,iron,2,1,alloy,10)
  if (twin) {
    for (const i of short ? [8,9] : [6,7]) {
      const tip = at(i)
      const along = t => [tip[0],tip[1],cz+t*(tip[2]-cz)]
      g.beam(along(-.166),along(.38),short ? .038 : low ? .095 : .066,.117,paint,2,.82,.15,alloy)
      g.cylinder(along(.3),tip,short ? .014 : low ? .032 : .022,iron,2,.9,light,8)
      g.cylinder(along(.69),along(.846),short ? .018 : low ? .043 : .031,alloy,2,.95,iron,8)
    }
  } else {
    const carriage = at(3), tip = at(7)
    const along = t => [cx,cy,cz+t*(carriage[2]-cz)]
    g.beam(along(-.353),along(.72),.151,.166,paint,2,.81,.16,alloy)
    g.cylinder(along(.58),carriage,.052,iron,3,1,alloy,12)
    g.cylinder(carriage,tip,.046,alloy,3,.83,iron,12,'start')
    g.cylinder([tip[0],tip[1],tip[2]-.064],tip,.056,paint,3,1,light,12)
  }
  return g.finish()
}
