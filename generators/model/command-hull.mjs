import rigs from '../../spec/inventory/commander-movement.json' with { type: 'json' }
import { hasTargetMotion } from '../../spec/inventory/edition.mjs'
import { paint, alloy, iron, light, sides } from './forge.mjs'
import { add, sub, mul } from './joints.mjs'

const shift = ([a,b,c],x,y,z) => [a+x,b+y,c+z]
const along = (a,b,t) => add(a,mul(sub(b,a),t))

function bearing({cylinder},p,slot,r) {
  const outer = Math.sign(p[0])*r
  const at = t => shift(p,t*outer,0,0)
  cylinder(at(-.94),at(1),r,iron,slot,1,alloy,12)
  cylinder(at(.98),at(1.16),.67*r,paint,slot,.84,iron,12)
}

function boot({id,edition,detail,at,block,beam,cylinder},ankle,contact,w) {
  const a = at(ankle)
  const floor = at(contact)[1]+(id === 'url0001' ? .028 : .012)
  const p = [a[0],floor,a[2]]
  const atHeight = (h,z) => shift(p,0,h,z)
  const depth = a[1]-floor
  if (id === 'ual0001') {
    cylinder(atHeight(.006,.035),atHeight(.075,.029),w*.62,alloy,ankle,.84,paint,14)
    cylinder(atHeight(.06,.018),atHeight(.14,-.006),w*.49,paint,ankle,.53,iron,14)
    beam(atHeight(.052,.046),atHeight(.036,.241),w*.71,.063,paint,ankle,.2,.29,light)
    return
  }
  const heavy = id === 'uel0001'
  const targeted = detail && hasTargetMotion(edition)
  const trim = targeted && heavy ? (ankle === 13 ? .017 : .01) : 0
  block(atHeight(.036+trim/2,.035),[w,.072-trim,heavy ? .43 : .29],iron,ankle,.9,.21)
  block(atHeight(depth*.54+.025,.012),[w*.93,depth,.262],paint,ankle,.56,.28,[0,-.043],alloy)
  if (heavy) {
    block(atHeight(.089,.143),[w*.91,.079,.203],alloy,ankle,.91,.12,[0,-.051],paint)
    for (const z of [.066,.122,.178])
      block(atHeight(.13,z),[w*.63,.016,.026],iron,ankle,.92,.16)
  } else {
    const tip = targeted && id === 'url0001' && ankle === 16 ? .053 : .03
    for (const s of sides)
      beam(shift(p,s*w*.21,.085,.039),shift(p,s*w*.38,tip,.316),
        w*.48,.095,alloy,ankle,.39,.29,iron)
  }
}

function strut({id,at,beam,cylinder},start,end,w) {
  const a = at(start), b = at(end), s = Math.sign(a[0])
  const p = along(a,b,.09), q = along(a,b,.81)
  beam(a,b,w*.76,w*.84,iron,start,.82,.24,alloy)
  if (id === 'ual0001') {
    cylinder(p,q,w*.59,paint,start,.63,alloy,12)
    cylinder(along(p,q,.68),along(p,q,.77),w*.45,alloy,start,.96,light,12)
  } else {
    beam(shift(p,0,0,.041),shift(q,0,0,.058),w,w*.83,paint,start,.72,.27,alloy)
    cylinder(shift(p,s*w*.39,0,-.045),shift(b,s*w*.24,0,-.04),w*.12,alloy,start,.78,iron,8)
  }
}

function chassis(g,{torso,legs},w) {
  const {id,at,beam,cylinder,block} = g
  const body = g.bones[torso].parent
  const a = at(body), b = at(torso)
  cylinder(shift(a,0,-.08,0),shift(b,0,.14,0),w*.89,iron,body,.81,alloy,14)
  cylinder(shift(b,0,.017,0),shift(b,0,.089,0),w*.95,alloy,torso,.97,paint,14)
  for (const chain of legs) {
    const [hip,knee] = chain
    const ankle = chain.at(-2)
    const h = at(hip), k = at(knee)
    beam(a,h,w,w*.78,paint,body,.84,.23,alloy)
    bearing(g,h,hip,w*.43)
    for (let i=0;i<chain.length-2;i++) {
      const start = chain[i], end = chain[i+1]
      strut(g,start,end,w)
      bearing(g,at(end),end,w*(end === ankle ? .34 : .48))
    }
    if (id === 'xsl0001') {
      const heel = at(chain[2])
      beam(heel,shift(heel,Math.sign(h[0])*.069,.299,-.204),.137,.122,paint,chain[2],.1,.29,light)
    } else if (id === 'url0001') {
      beam(k,shift(k,Math.sign(h[0])*.072,.204,.178),.116,.136,alloy,knee,.14,.21,iron)
    } else if (id === 'uel0001') {
      block(shift(k,0,-.051,.11),[.223,.237,.108],alloy,knee,1.14,.22,[0,.034],paint)
    }
    boot(g,ankle,chain.at(-1),w*1.26)
  }
}

function barrel(g,chain,builder,w) {
  const {at,id,beam,cylinder,block} = g
  const outlet = chain.at(-1)
  const end = at(outlet)
  const slot = chain.at(-2)
  const collar = id === 'url0001' || id === 'uel0001' ? outlet : slot
  const base = at(slot)
  const z = dz => shift(end,0,0,dz)
  const r = w*(builder ? .358 : .424)
  const length = end[2]-base[2]
  const breech = z(-length)
  const travel = id === 'url0001' ? .21 : 0
  cylinder(shift(breech,0,0,-.09),z(-.103-travel),r,iron,slot,.74,alloy,12)
  if (travel) cylinder(z(-.19-travel),z(-.122),r*.7,alloy,collar,.87,iron,12)
  if (id === 'uel0001') {
    block(shift(breech,0,0,.203),[.237,.242,.617],paint,slot,.91,.15,[0,-.029],alloy)
    for (const dz of [.11,.206,.302])
      block(shift(breech,0,.112,dz),[.161,.048,.045],iron,slot,.81,.15)
  } else if (id === 'ual0001') {
    cylinder(z(-length*.95),z(-.118),r*1.25,paint,slot,.61,alloy,16)
  } else {
    for (const s of sides)
      beam(shift(breech,s*.061,0,-.056),shift(end,s*.093,0,-.167-travel),
        .109,.177,paint,slot,.47,.28,alloy)
    cylinder(z(-length*.56),z(-length*.51),r*1.34,alloy,slot,.88,iron,12)
  }
  if (builder) {
    cylinder(z(-.174),z(-.062),r,alloy,collar,1.18,iron,12)
    cylinder(z(-.067),end,r*.73,iron,collar,.66,light,12)
    for (const s of sides)
      beam(shift(end,s*r*.83,0,-.141),shift(end,s*r*1.13,0,-.013),
        r*.5,r*.65,paint,collar,.59,.25,light)
  } else {
    cylinder(z(-.174),z(-.035),r*1.04,alloy,collar,.92,iron,12)
    cylinder(z(-.047),z(-.004),r*.79,iron,collar,.95,iron,12)
    cylinder(z(-.01),end,r*.5,light,collar,1,light,12)
  }
}

function arms(g,{arms,torso},w) {
  const {at,id,beam,cylinder,block} = g
  for (const [i,chain] of arms.entries()) {
    const [shoulder] = chain
    const joint = Math.min(2,chain.length-2)
    const rack = chain[joint]
    const a = at(shoulder), b = at(rack)
    const s = Math.sign(a[0])
    beam([0,a[1],a[2]],a,w*.87,w*.84,iron,torso,.91,.22,alloy)
    for (let j=0;j<joint;j++) {
      const slot = chain[j], end = chain[j+1]
      beam(at(slot),at(end),w*.86,w*.96,alloy,slot,.85,.26,iron)
      if (end !== rack) bearing(g,at(end),end,w*.39)
    }
    bearing(g,b,rack,w*.52)
    if (id === 'uel0001') {
      const socket = at(20+i)
      block(shift(a,.039*s,-.062,0),[.307,.209,.357],paint,shoulder,.82,.11,[.012*s,0],iron)
      cylinder(shift(socket,0,-.05,0),socket,.093,alloy,shoulder,.91,iron,12)
    } else if (id === 'ual0001') {
      cylinder(shift(a,0,-.065,0),shift(a,0,.082,0),.116,paint,shoulder,1.14,alloy,14)
      cylinder(shift(a,0,.076,0),shift(a,0,.145,0),.114,alloy,shoulder,.53,light,14)
    } else {
      const rise = id === 'xsl0001' ? .263 : .102
      beam(shift(a,.031*s,-.046,.085),shift(a,.122*s,rise,-.217),.264,.247,paint,shoulder,.38,.25,alloy)
    }
    if (rack !== chain.at(-2)) {
      const slide = at(chain.at(-2))
      cylinder(shift(b,0,0,-.073),shift(slide,0,0,.021),.101,paint,rack,.81,alloy,14)
      cylinder(shift(slide,0,0,-.112),slide,.094,alloy,rack,.93,iron,14)
    }
    barrel(g,chain,i===0,w)
  }
}

function forgeCab({at,block,beam,cylinder}) {
  const body = at(1), head = at(4), launcher = at(22)
  block(shift(body,0,.283,0),[.42,.527,.413],paint,1,1.35,.17,[0,.032],alloy)
  block(shift(body,0,.396,.225),[.397,.189,.102],iron,1,1.14,.12,[0,-.013],alloy)
  for (const s of sides) {
    beam(shift(body,.085*s,.108,.14),shift(body,.235*s,.474,.16),.094,.155,alloy,1,1.25,.2,paint)
    for (let i=0;i<3;i++)
      block(shift(body,s*(.06+i*.042),.398,.276),[.021,.097,.02],alloy,1,.88,.12)
  }
  block(head,[.256,.161,.243],iron,4,.91,.17,[0,.026])
  block(shift(head,0,.019,.123),[.205,.044,.054],light,4,.91,.2)
  block(shift(head,0,.09,0),[.306,.073,.32],alloy,4,.76,.15,[0,-.021],paint)
  block(shift(launcher,0,-.135,0),[.303,.253,.311],iron,7,1,.12)
  cylinder(shift(launcher,0,-.06,0),launcher,.124,alloy,7,.96,iron,16)
  block(shift(launcher,0,.022,0),[.266,.048,.252],paint,12,.86,.12,[0,.009],alloy)
  for (const s of sides) {
    const port = shift(launcher,.178*s,0,0)
    block(shift(port,0,-.089,0),[.107,.415,.246],paint,7,.87,.21,[0,-.027],alloy)
    cylinder(shift(port,0,.074,-.027),shift(port,0,.135,-.027),.046,iron,7,.78,light,8)
  }
}

function mantle({at,beam,cylinder}) {
  const body = at(1), head = at(4), reactor = at(7)
  const ring = (y,z) => shift(body,0,y,z)
  cylinder(ring(.016,0),ring(.329,0),.14,paint,1,1.64,alloy,16)
  cylinder(ring(.31,0),ring(.453,-.014),.248,alloy,1,.94,iron,16)
  cylinder(ring(.427,-.014),ring(.548,-.008),.238,paint,1,.58,alloy,16)
  cylinder(shift(head,0,-.049,0),shift(head,0,.017,.008),.132,iron,4,.87,light,16)
  cylinder(shift(head,0,.012,.008),shift(head,0,.047,.008),.117,light,4,.93,alloy,16)
  cylinder(shift(head,0,.046,.008),shift(head,0,.123,-.04),.115,paint,4,.31,alloy,16)
  for (const s of sides) {
    beam(ring(.139,.077),shift(body,.214*s,.474,.119),.079,.109,alloy,1,.78,.27,light)
    beam(shift(body,.145*s,.37,-.082),shift(body,.259*s,.647,-.369),
      .151,.177,paint,1,.19,.3,alloy)
  }
  beam(ring(.297,-.109),reactor,.212,.215,iron,1,.78,.26)
  cylinder(shift(reactor,0,-.138,0),shift(reactor,0,.324,0),.122,paint,7,.67,alloy,14)
  cylinder(shift(reactor,0,.31,0),shift(reactor,0,.363,0),.079,alloy,7,.62,light,14)
}

function carapace({at,block,beam,cylinder}) {
  const body = at(2), head = at(5), eye = at(7), pack = at(9)
  const port = z => shift(eye,0,0,z)
  block(shift(body,0,.272,-.147),[.386,.568,.318],iron,2,1.16,.29,[0,-.036],alloy)
  beam(shift(body,0,.067,-.044),shift(head,0,-.06,-.076),.287,.177,paint,2,.87,.24)
  cylinder(port(-.2),port(-.036),.116,alloy,7,.89,iron,12)
  cylinder(port(-.044),port(-.013),.091,iron,7,.83,alloy,12)
  cylinder(port(-.021),eye,.057,light,7,.82,light,12)
  for (const s of sides) {
    const high = shift(eye,s*.203,.212,-.079)
    beam(shift(eye,s*.162,-.239,-.117),high,.192,.223,paint,2,.86,.23,alloy)
    beam(high,shift(eye,s*.133,-.197,.134),.105,.137,alloy,2,.32,.2,iron)
    beam(shift(head,s*.067,-.086,0),shift(head,s*.163,.069,-.241),.121,.103,paint,5,.37,.29,alloy)
    beam(shift(pack,s*.085,-.17,0),shift(pack,s*.164,.263,-.194),.143,.174,iron,9,.56,.15,light)
  }
  block(shift(head,0,-.03,0),[.287,.146,.306],alloy,5,.57,.27,[0,-.105],paint)
  block(shift(head,0,-.054,.087),[.169,.035,.137],light,5,.75,.19)
  block(shift(pack,0,.016,-.051),[.302,.389,.224],paint,9,.62,.19,[0,-.071],alloy)
}

function crest({at,beam,cylinder}) {
  const body = at(3), launcher = at(19)
  const spine = (y,z) => shift(body,0,y,z)
  beam(spine(.013,0),spine(.518,-.043),.352,.321,iron,3,1.08,.31,alloy)
  beam(spine(.173,.122),spine(.706,-.061),.249,.184,alloy,3,.39,.32,paint)
  beam(spine(.269,.204),spine(.652,.033),.104,.063,light,3,.5,.28)
  for (const s of sides) {
    const wing = (x,y,z) => shift(body,x*s,y,z)
    beam(wing(.064,.089,.034),wing(.373,.426,-.026),.187,.261,paint,3,1.13,.3,alloy)
    beam(wing(.283,.354,-.04),wing(.218,.794,-.258),.204,.177,alloy,3,.21,.26,light)
    beam(wing(.104,.25,.156),wing(.209,.589,.084),.087,.134,paint,3,.26,.27,light)
  }
  cylinder(shift(launcher,0,-.345,0),launcher,.124,alloy,6,.91,iron,12)
  beam(spine(.226,-.09),shift(launcher,0,-.278,0),.222,.21,iron,3,.81,.25)
  for (const s of sides)
    beam(shift(launcher,s*.093,-.29,0),shift(launcher,s*.14,.071,-.039),
      .095,.126,paint,6,.34,.23,alloy)
}

const hulls = {
  ual0001:[mantle,.169],
  uel0001:[forgeCab,.237],
  url0001:[carapace,.204],
  xsl0001:[crest,.208],
}

export function commandHull(g) {
  const rig = rigs[g.id]
  const [shell,width] = hulls[g.id]
  chassis(g,rig,width)
  shell(g)
  arms(g,rig,width)
}
