import { alloy, iron, light, paint, sides } from './forge.mjs'

const shift = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t)

function pistonLeg({ at, block, beam, cylinder }, hip,knee,ankle,foot,upper,lower) {
  const a = at(hip), b = at(knee), c = at(ankle), d = at(foot)
  const p = at(upper), q = at(lower), s = Math.sign(a[0])
  cylinder(shift(a,-s*.11,0,0),shift(a,s*.075,0,0),.078,iron,0,.94,alloy)
  beam(a,b,.153,.142,alloy,hip,.79,.22)
  block(shift(b,0,.032,.051),[.176,.153,.117],paint,knee,.8,.16,[0,-.033],alloy)
  cylinder(shift(b,-s*.077,0,0),shift(b,s*.098,0,0),.058,iron,knee,1,alloy)
  beam(b,c,.121,.108,iron,knee,.91,.19)
  beam(a,p,.088,.091,iron,hip)
  beam(c,q,.082,.073,iron,ankle)
  cylinder(p,mix(p,q,.69),.034,alloy,upper,.96,iron)
  cylinder(mix(p,q,.43),mix(p,q,.61),.039,paint,upper)
  cylinder(q,mix(q,p,.71),.021,iron,lower)
  cylinder(shift(c,-s*.077,0,0),shift(c,s*.085,0,0),.064,alloy,ankle,.94,iron)
  beam(c,d,.108,.095,iron,ankle,.57)
  beam(shift(c,0,0,.041),shift(mix(c,d,.81),0,0,.036),.154,.085,paint,ankle,.71,.19,alloy)
  block(shift(d,0,-.013,.009),[.222,.038,.342],iron,foot,1.05,.18,[0,0],alloy)
  block(shift(d,0,.016,.014),[.21,.04,.313],paint,foot,.75,.2,[0,-.047],alloy)
  cylinder(shift(d,-s*.053,.011,0),shift(d,s*.088,.011,0),.034,iron,foot,1,alloy)
}

function cannon({ at, block, beam, cylinder }, shoulder,elbow,wrist,barrel,exit) {
  const a = at(shoulder), b = at(elbow), c = at(wrist), d = at(barrel), muzzle = at(exit)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.213,0,0),shift(a,s*.108,0,0),.104,iron,3,.93,alloy,12)
  block(shift(a,-s*.042,.071,0),[.367,.161,.36],paint,shoulder,.74,.15,[0,-.042],alloy)
  block(shift(a,-s*.058,.15,-.05),[.16,.029,.131],iron,shoulder,.94)
  for (const z of [-.088,-.049,-.01])
    block(shift(a,-s*.058,.164,z),[.141,.017,.021],alloy,shoulder)
  beam(a,b,.158,.141,alloy,shoulder,.87)
  cylinder(shift(b,-s*.074,0,0),shift(b,s*.102,0,0),.082,iron,elbow,1,paint)
  beam(b,c,.141,.151,iron,elbow,.89)
  beam(shift(b,s*.057,0,0),shift(c,s*.065,0,0),.105,.16,alloy,elbow,.68)
  cylinder(shift(c,-s*.07,0,0),shift(c,s*.137,0,0),.086,alloy,wrist,1,iron)
  const rear = shift(d,0,0,-.464)
  beam(rear,shift(d,0,0,-.061),.215,.19,paint,wrist,.81,.2,iron)
  beam(shift(rear,0,.087,.032),shift(d,0,.081,-.127),.13,.056,alloy,wrist,.79,.17,iron)
  beam(shift(rear,s*.099,0,.086),shift(d,s*.091,0,-.156),.045,.074,iron,wrist,.96,.2,light)
  cylinder(shift(d,0,0,-.125),d,.091,alloy,wrist,.86,iron,12)
  cylinder(shift(muzzle,0,0,-.341),shift(muzzle,0,0,-.022),.046,iron,barrel,.91,alloy,12)
  cylinder(shift(muzzle,0,0,-.094),shift(muzzle,0,0,-.028),.057,paint,barrel,1.1,alloy,12)
  cylinder(shift(muzzle,0,0,-.047),muzzle,.032,iron,barrel,.91,light,12)
}

function twinCannons(g) {
  const { block, cylinder, at } = g
  block(at(0),[.356,.138,.307],alloy,0,.82,.19,[0,.067],iron)
  cylinder([0,.717,.062],[0,.846,.062],.158,iron,3,1.17,alloy,12)
  block([0,.946,.029],[.373,.273,.449],paint,3,1.21,.2,[0,.058],alloy)
  block([0,1.098,.091],[.356,.105,.302],alloy,3,.72,.19,[0,-.046],paint)
  block([0,1.022,.286],[.328,.118,.136],iron,3,.87,.14,[0,-.013])
  block([0,1.029,.347],[.218,.043,.036],light,3,.94)
  for (const s of sides) {
    block([s*.116,1.001,-.199],[.146,.316,.154],iron,3,.84,.15,[0,-.056],alloy)
    for (let i=0;i<4;i++)
      block([s*.116,.947+.048*i,-.29-.007*i],[.095,.024,.032],alloy,3,.95,.13,[0,-.009])
  }
  pistonLeg(g,1,4,10,14,5,15)
  pistonLeg(g,2,6,11,16,7,17)
  cannon(g,8,12,18,20,25)
  cannon(g,9,13,19,21,26)
}

function talonLeg({ at, block, beam, cylinder }, hip,knee,ankle,foot) {
  const a = at(hip), b = at(knee), c = at(ankle), d = at(foot)
  const s = Math.sign(a[0])
  cylinder(shift(a,-s*.061,0,0),shift(a,s*.08,0,0),.086,alloy,0,.83,iron)
  beam(a,b,.128,.129,iron,hip,.68,.25)
  beam(shift(a,s*.046,0,0),shift(b,s*.027,0,-.045),.17,.157,paint,hip,.53,.29,alloy)
  cylinder(shift(b,-s*.064,0,0),shift(b,s*.086,0,0),.066,alloy,knee,.79,light,8)
  beam(b,c,.138,.111,iron,knee,.64,.27)
  beam(shift(b,s*.041,.018,0),shift(mix(b,c,.88),s*.036,.034,0),.114,.103,alloy,knee,.48,.24,paint)
  cylinder(shift(c,-s*.046,0,0),shift(c,s*.054,0,0),.04,paint,ankle,.87,iron,8)
  beam(c,d,.081,.067,alloy,ankle,.76,.23)
  block(shift(d,0,-.023,-.044),[.143,.106,.211],iron,foot,.86,.25,[0,.051],alloy)
  for (const toe of sides)
    beam(shift(d,toe*.025,-.009,0),shift(d,toe*.103,-.054,.139),.09,.068,paint,foot,.51,.24,alloy)
}

function redirector({ at, block, beam, cylinder }) {
  const a = at(6), b = at(11), end = at(19)
  beam([.16,1.03,-.011],a,.155,.141,alloy,1,.76,.22)
  cylinder(shift(a,0,-.031,0),shift(a,0,.044,0),.089,iron,6,.78,alloy,12)
  block(shift(a,0,.067,-.034),[.144,.087,.162],paint,6,.67,.24,[0,-.015],alloy)
  beam(shift(b,0,0,-.146),shift(b,0,0,-.047),.081,.064,iron,11,.69,.26)
  cylinder(shift(end,0,0,-.065),end,.029,alloy,19,.8,light,8)
}

function rail({ at, beam, cylinder }) {
  const a = at(15), muzzle = at(23), rear = shift(muzzle,0,0,-1.02)
  beam(a,rear,.18,.152,alloy,15,1.16,.25)
  beam(shift(rear,0,0,-.155),shift(rear,0,0,.354),.249,.219,paint,15,.69,.28,iron)
  cylinder(shift(rear,0,0,-.124),shift(rear,0,0,-.189),.086,alloy,15,.79,iron,8)
  beam(shift(rear,0,.09,.029),shift(rear,0,.078,.438),.126,.087,alloy,15,.41,.24)
  cylinder(shift(rear,0,0,.285),shift(muzzle,0,0,-.021),.054,iron,15,.71,alloy,8)
  cylinder(shift(muzzle,0,0,-.076),muzzle,.031,light,15,.86,light,8)
  for (const s of sides) {
    beam(shift(rear,s*.096,0,.188),shift(muzzle,s*.05,0,-.043),.068,.142,alloy,15,.4,.27,paint)
    beam(shift(rear,s*.109,.056,.212),shift(muzzle,s*.059,.027,-.159),.035,.036,paint,15,.62)
    for (let i=0;i<3;i++) {
      const base = shift(rear,s*.109,.031,.045+.053*i)
      beam(base,shift(base,s*.027,.04,-.012),.032,.038,iron,15,.78,.16,light)
    }
  }
}

function bolter({ at, beam, cylinder }) {
  const a = at(14), muzzle = at(22), rear = shift(muzzle,0,0,-.302)
  beam(a,rear,.134,.132,iron,14,1.28,.28)
  cylinder(shift(rear,0,0,-.098),shift(muzzle,0,0,-.096),.125,alloy,14,.84,iron,8)
  cylinder(shift(rear,0,0,-.083),shift(rear,0,0,-.137),.082,iron,14,.73,paint,8)
  cylinder(shift(rear,0,0,-.013),shift(rear,0,0,.083),.136,paint,14,.94,alloy,8)
  cylinder(shift(muzzle,0,0,-.134),shift(muzzle,0,0,-.019),.071,iron,14,.76,alloy,8)
  cylinder(shift(muzzle,0,0,-.054),muzzle,.043,alloy,14,.87,light,8)
  for (const s of sides)
    beam(shift(rear,s*.107,0,.033),shift(muzzle,s*.083,0,-.039),.063,.111,paint,14,.46,.23,light)
}

function splitArms(g) {
  const { at, block, beam, cylinder } = g
  cylinder([0,.693,.003],[0,.858,.018],.112,iron,0,1.27,alloy,8)
  block([0,.945,.012],[.277,.287,.335],alloy,1,1.39,.29,[0,-.055],iron)
  block([0,1.091,-.036],[.367,.139,.413],paint,1,.61,.29,[0,.063],alloy)
  beam([0,1.039,.03],[0,.943,.292],.2,.174,iron,1,.49,.29,light)
  block([0,.997,-.228],[.125,.234,.082],iron,1,.78,.25,[0,-.031],paint)
  for (const s of sides) {
    beam([s*.024,.946,-.266],[s*.019,1.076,-.298],.025,.026,light,1,.78)
    beam([s*.127,.913,.068],[s*.054,.971,.271],.087,.148,paint,1,.45,.27,alloy)
    beam([s*.116,1.004,-.126],[s*.167,1.218,-.314],.128,.18,iron,1,.36,.23,paint)
    beam([s*.155,1.036,-.125],[s*.183,1.171,-.278],.099,.129,paint,1,.47,.29,light)
  }
  talonLeg(g,2,7,12,16)
  talonLeg(g,3,8,13,17)
  for (const [shoulder,elbow,hand] of [[4,9,14],[5,10,15]]) {
    const a = at(shoulder), b = at(elbow), c = at(hand), s = Math.sign(a[0])
    beam([s*.083,.985,0],a,.167,.153,iron,1,.83,.24)
    beam(a,b,.149,.141,alloy,shoulder,.79,.26)
    beam(shift(a,0,.044,0),shift(b,s*.047,.021,-.047),.218,.159,paint,shoulder,.61,.27,iron)
    cylinder(shift(b,0,0,-.087),shift(b,0,0,.074),.071,iron,elbow,.86,alloy,8)
    beam(b,c,.113,.115,alloy,elbow,.83,.22)
    cylinder(shift(c,-s*.083,0,0),shift(c,s*.098,0,0),.081,iron,hand,.82,paint,8)
  }
  redirector(g)
  rail(g)
  bolter(g)
}

export function paired(g) {
  if (g.id === 'uel0303') twinCannons(g)
  else if (g.id === 'url0303') splitArms(g)
  else throw Error('Unknown paired model')
}
