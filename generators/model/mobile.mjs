import { hasPassengerFolds } from '../../spec/inventory/edition.mjs'
import { alloy, iron, light, paint, sides } from './forge.mjs'

function runningGear(g) {
  const { block, beam, cylinder, detail, legs, bones, style } = g
  const many = legs.length > 2
  const width = many ? .65 : 1
  for (const {hip, knee, shoe, lower, rise = 0} of legs) {
    const h = bones[hip].p, k = bones[knee].p
    const [x,y,z] = lower
    const side = Math.sign(x)
    const height = g.support && g.id === 'uel0301' ? .085 : .075
    const ankle = [x,y+height,z]
    const sole = shoe ?? knee
    beam(h,k,.15*width,.154*width,iron,hip,.77)
    beam([h[0],h[1]-.02,h[2]+.028], k,.176*width,.155*width,style===3 ? alloy : paint,hip,.8,.25)
    beam(k,ankle,.128*width,.14*width,iron,knee,1.22)
    beam([k[0],k[1]-.014,k[2]+.029],[x,.09,z+.029],.192*width,.171*width,
      style === 2 ? alloy : paint,knee,.73,.19)
    cylinder([k[0]-.111*width,k[1],k[2]],[k[0]+.111*width,k[1],k[2]],.066*width,iron,knee,1,alloy,8)
    block([x,.033+rise,z+.035],[.231*width,.062,many ? .184 : .343],iron,sole,.89,.16)
    block([x,.072+rise,z+.057],[.19*width,.071,many ? .149 : .265],paint,sole,.7,.18,[0,-.024],alloy)
    if (!many && style===1)
      cylinder([x,.207,z+.166],[x,.117,z+.103],.086,alloy,knee,.487,paint,10)
    if (!many && style===2)
      for (const claw of sides)
        beam([x+claw*.063,.073,z+.069],[x+claw*.099,.024,z+.261],.078,.061,alloy,sole,.366,.12,iron)
    if (!many && style===3)
      beam([x,.116,z-.061],[x+.14*side,.279,z-.181],.119,.109,paint,knee,.126)
    if (detail) {
      cylinder([h[0]-.1*width,h[1],h[2]],[h[0]+.1*width,h[1],h[2]],.06,iron,hip)
      cylinder([k[0]+side*.103*width,k[1],k[2]],[k[0]+side*.118*width,k[1],k[2]],
        .041*width,alloy,knee,.74,light,8)
      cylinder([k[0]-.041*side,k[1],k[2]-.04],[x-.041*side,.08,z-.071],.017,alloy,knee)
      block([x,.089+rise,z+(many ? .095 : .147)],[.125*width,.014,.023],light,sole,1,0)
    }
  }
}

function cockpit(g, head) {
  const { block, beam, cylinder, torso, style, detail, id } = g
  const spine = id.endsWith('0001') || id.endsWith('0301')
  if (style===1) {
    cylinder([0,.793,.082],[0,.837,.102],.282,alloy,torso,.89,iron,12)
    cylinder([0,.837,.102],[0,.912,.097],.217,iron,head,.76,alloy,12)
    cylinder([0,.911,.097],[0,.944,.092],.18,light,head,.932,paint,12)
    cylinder([0,.944,.092],[0,.993,.084],.172,paint,head,.543,alloy,12)
    for (const s of sides) {
      beam([s*.201,.681,.032],[s*.311,.937,-.292],.112,.201,paint,torso,.53,.26,alloy)
      beam([s*.032,.628,.21],[s*.227,.793,.172],.096,.082,alloy,torso,.741)
    }
    if (spine) cylinder([0,.835,-.238],[0,1.018,-.238],.105,iron,torso,.583,light,10)
    return
  }
  if (style===2) {
    block([0,.831,-.065],[.378,.196,.302],iron,head,.731,.213,[0,-.096],paint)
    for (const s of sides) {
      beam([s*.17,.708,.121],[s*.093,.951,-.191],.099,.179,paint,head,.815,.13,alloy)
      beam([s*.239,.752,-.206],[s*.172,.983,-.357],.144,.116,alloy,torso,.65,.14,iron)
      beam([s*.178,.691,.119],[s*.096,.547,.262],.101,.141,alloy,torso,.267,.151,iron)
      if (detail) cylinder([s*.22,.792,-.269],[s*.135,.924,-.385],.036,iron,torso,.74,light,6)
    }
    if (id!=='url0001') {
      cylinder([0,.85,.029],[0,.849,.247],.126,iron,head,.76,alloy,10)
      cylinder([0,.85,.231],[0,.849,.27],.082,light,head,.73)
    }
    return
  }
  if (style===3) {
    beam([0,.733,.184],[0,.94,.08],.254,.236,alloy,head,.679,.287,iron)
    beam([0,.807,.233],[0,.96,.123],.14,.098,iron,head,.837,.24,alloy)
    beam([0,.823,.272],[0,.959,.16],.061,.049,light,head,.713,.151,paint)
    for (const s of sides) {
      beam([s*.187,.658,-.194],[s*.224,.996,-.423],.137,.225,paint,torso,.144,.178,alloy)
      beam([s*.039,.583,.205],[s*.233,.867,.077],.164,.09,paint,torso,.735,.233,alloy)
      beam([s*.214,.823,.141],[s*.207,.981,.035],.075,.081,alloy,head,.223,.164,light)
    }
    return
  }
  cylinder([0,.802,.032],[0,.875,.032],.131,iron,head,.76,alloy,10)
  block([0,.899,.083],[.25,.12,.244],iron,head,.78,.18,[0,.013])
  block([0,.911,.19],[.202,.034,.062],light,head,.82,.2)
  block([0,.959,.065],[.274,.068,.314],alloy,head,.63,.1,[0,-.023],paint)
  block([0,.869,.209],[.124,.051,.047],paint,head,.76,.167)
  for (const s of sides) {
    block([s*.116,.899,.116],[.062,.094,.111],paint,head,.853,.174,[0,.01],alloy)
    if (detail) for (let j=0;j<3;j++)
      block([s*(.086+j*.038),.737,.214],[.022,.057,.024],alloy,torso,.87,0)
  }
}

function shoulderPlate(g, x, owner) {
  const { block, beam, cylinder, style, detail } = g
  const sign = Math.sign(x)
  switch (style) {
    case 1:
      cylinder([x,.697,-.041],[x,.802,-.041],.113,iron,owner,1.16,paint,12)
      cylinder([x,.796,-.041],[x,.833,-.041],.156,paint,owner,1,alloy,12)
      cylinder([x,.833,-.041],[x,.868,-.041],.122,alloy,owner,.79,light,12)
      cylinder([x,.864,-.041],[x,.885,-.041],.069,iron,owner,.855,paint,12)
      if (detail) beam([x,.781,-.151],[x,.862,-.394],.106,.084,alloy,owner,.242)
      break
    case 2:
      cylinder([x-.121,.771,-.002],[x+.121,.771,-.002],.086,iron,owner,1,alloy,8)
      cylinder([x,.771,-.002],[x+.129*sign,.771,-.002],.059,alloy,owner,.932,light,8)
      beam([x,.831,-.107],[x,.708,.223],.195,.133,paint,owner,.41,.17,alloy)
      beam([x,.769,-.119],[x+.084*sign,.871,-.311],.171,.142,paint,owner,.396,.18,iron)
      if (detail) for (let i=0;i<3;++i) {
        const z = -.108+i*.04
        block([x,.899-i*.016,z],[.122,.024,.019],iron,owner,.947,0)
      }
      break
    case 3:
      beam([x,.741,.106],[x-.084*sign,.922,-.267],.24,.152,paint,owner,.299,.21,light)
      beam([x+sign*.08,.695,.125],[x+sign*.077,.799,-.319],.078,.121,alloy,owner,.3,.168,paint)
      if (detail) beam([x,.822,.089],[x-.04*sign,.893,-.132],.082,.032,light,owner,.172)
      break
    default:
      block([x,.763,-.012],[.231,.128,.345],paint,owner,.833,.1,[0,-.034])
      block([x,.827,-.046],[.165,.045,.223],alloy,owner,.86,.18)
      block([x,.856,-.043],[.117,.023,.163],paint,owner,.9,.26)
      if (detail) block([x+sign*.106,.779,.016],[.018,.047,.196],iron,owner,.91,0)
  }
}

function longCannon(g, { shoulder, elbow, end }) {
  const { block, beam, cylinder, bones, detail } = g
  const pivot = bones[shoulder].p, hinge = bones[elbow].p
  const [sx,sy,sz] = pivot, [x,y,z] = hinge
  const axis = (t,lift=0) => end.map((v,k)=>hinge[k]+t*(v-hinge[k])+(k===1 ? lift : 0))
  cylinder([-.196,sy,sz],[sx-.061,sy,sz],.084,iron,shoulder)
  beam(pivot,hinge,.165,.153,iron,shoulder,.812,.18,alloy)
  beam([sx,sy,-.033],[x,y,-.053],.108,.097,paint,shoulder,.73,.217)
  shoulderPlate(g,sx,shoulder)
  block([sx,.793,-.177],[.173,.115,.169],paint,18,.789,.23,[0,-.015],alloy)
  cylinder([x+.085,y,z],[x-.089,y,z],.083,iron,elbow,.913,alloy,12)
  cylinder([x-.083,y,z],[x-.104,y,z],.063,alloy,elbow,.727,paint,10)
  cylinder(hinge,axis(.972),.056,iron,elbow,.741,alloy,12)
  beam(axis(.003),axis(.586),.188,.161,paint,elbow,.771,.156,alloy)
  beam(axis(.551),axis(.772),.138,.123,alloy,elbow,.873,.237,iron)
  cylinder(axis(.821),axis(.966),.072,paint,elbow,.807,alloy,10)
  cylinder(axis(.956),end,.051,alloy,elbow,.752,light,10)
  if (detail) {
    beam(axis(.047,.081),axis(.652,.066),.079,.034,iron,elbow,.695,.21)
    for (let j=0;j<5;j++)
      block(axis(.107+j*.068,.099-j*.0018),[.046,.011,.025],light,elbow,.927,.122)
    for (const sign of sides) {
      const a=axis(.399), b=axis(.88)
      a[0]+=sign*.087
      b[0]+=sign*.061
      beam(a,b,.026,.047,iron,elbow,.697,.106,alloy)
    }
  }
}

function supportArms(g) {
  const { block, beam, cylinder, bones, dims, torso, id, support } = g
  const point = slot => bones[slot].rest.map((v,k) => v/dims[k])
  const [grip,pivot,bore,exit] = support.gun
  const [wrist,tool,tip] = support.tool
  if (point(exit)[0]*point(tip)[0] >= 0) throw Error('Crossed support arms on '+id)

  function arm(shoulder,elbow,sleeve,end,builder) {
    const root = point(shoulder)
    const start = point(elbow)
    const finish = point(end)
    const side = Math.sign(finish[0])
    if (root[0]*side <= 0 || start[0]*side <= 0 || finish[2] <= start[2])
      throw Error('Invalid arm span on '+id)
    const along = (t,x=0,y=0) => start.map((a,i) => a+(finish[i]-a)*t+[x,y,0][i])
    const socket = [.19*side,.76,.002]
    cylinder(socket,root,.081,iron,torso,.94,alloy)
    shoulderPlate(g,root[0],shoulder)
    if (shoulder !== elbow) {
      const upper = bones[elbow].parent
      beam(root,start,.145,.151,iron,upper,.79)
      cylinder([start[0]-.081,start[1],start[2]],[start[0]+.081,start[1],start[2]],
        .066,alloy,upper,1,paint,10)
    }
    cylinder(start,finish,.053,iron,sleeve,.89,light,10)
    beam(along(-.033),along(.68),.191,.151,paint,elbow,.81,.19,alloy)
    if (builder) {
      for (const s of sides)
        beam(along(.53,s*.078),along(1.04,s*.072),.061,.103,alloy,elbow,.65,.15,light)
    } else {
      cylinder(along(.82),along(.974),.071,alloy,sleeve,.88,iron,10)
      cylinder(along(.963),finish,.039,light,sleeve)
    }
    beam(along(.12,0,.073),along(.58,0,.070),.068,.025,iron,elbow,.83,.18)
    for (const t of [.22,.34,.46]) block(along(t,0,.084),[.045,.009,.018],light,elbow,1,0)
  }

  arm(grip,pivot,bore,exit,false)
  arm(wrist,tool,tool,tip,true)
  if (id === 'url0301') {
    cylinder(point(10),point(16),.079,iron,16,.91,alloy)
    for (const [base,end] of [[23,38],[24,39]]) {
      beam(point(16),point(base),.062,.063,paint,16,.88)
      cylinder(point(base),point(end),.033,alloy,base,.82,light,8)
    }
  }
}

export function mech(g) {
  const { block, beam, cylinder, bones, id, arms, torso, style, detail, seed } = g
  const head = bones.find(b => b.name === 'Head')?.i ?? torso
  const command = id.endsWith('0001') || id.endsWith('0301')
  const width = [ .65, .625, .536, .56 ][style]
  const cut = [.1,.32,.19,.25][style]
  runningGear(g)
  block([0,.455,0],[.534,.107,.294],iron,0,.81,.24)
  cylinder([0,.483,0],[0,.592,0],.18,alloy,torso,.96,iron,12)
  block([0,.644,-.05],[.411,.212,.36],iron,torso,1.24,.22)
  block([0,.747,-.015],[width,.178,.455],paint,torso,.81,cut,[0,.046],paint)
  block([0,.655,.142],[.218,.138,.118],alloy,torso,1.16,.24,[0,.037])
  block([0,.691,.237],[.124,.063,.037],iron,torso,.71,.16)
  block([0,.696,.257],[.076,.03,.023],light,torso,.67,.08)
  cockpit(g, head)
  block([0,.735,-.225],[.275,.232,.169],iron,torso,.87,.21,[0,-.045])
  const braced = id === 'uel0001'
  if (braced) {
    block([0,.857,-.251],[.206,.123,.166],alloy,12,.864,.117,[0,0],paint)
    block([0,.862,-.335],[.133,.054,.019],iron,12,.831,.142,[0,0],light)
  }
  for (const side of sides) {
    const back = bones.find(b => /back_upgrade/i.test(b.name))?.i ?? torso
    block([side*.083,.754,braced ? -.254 : -.278],[.112,.15,.148],paint,back,.85,.17,[0,-.027])
    cylinder([side*.082,.751,-.3],[side*.082,.751,braced ? -.344 : -.392],.048,iron,back,.85,light,8)
    if (detail) {
      block([side*.159,.807,.177],[.116,.025,.126],alloy,torso,.94,.19,[0,.017])
      block([side*.157,.826,.194],[.071,.015,.049],light,torso,.92,.1)
      for (let n = 0; n < 3; ++n)
        block([side*.15,.618+n*.038,-.194],[.098,.018,.146],alloy,torso,.85,0)
      if (style===0 && (command || side === (seed%2 ? 1 : -1)))
        cylinder([side*.183,.778,-.17],[side*.198,.993,-.219],.017,alloy,torso,.48,light,6)
    }
  }
  if (g.support) return supportArms(g)
  for (const arm of arms) {
    const {elbow,side,shoulder,builder,end} = arm
    if (braced && !builder) {
      longCannon(g,arm)
      continue
    }
    const joint = bones[elbow].p, x = end[0]
    const upper = shoulder ?? torso
    cylinder([.211*side,.761,.008],[x,.761,.008],.088,iron,upper)
    beam([x,.764,-.038],joint,.146,.17,iron,upper,.815)
    shoulderPlate(g,x,upper)
    const pod = bones.find(b => b.role === 'upgrade' && Math.sign(b.p[0]) === side)?.i
    if (pod) block([x,.796,-.179],[.161,.122,.17],paint,pod,.814,.26,[0,-.018],alloy)
    const [,,z] = end
    const bore = arm.sleeve ?? elbow
    cylinder(joint,[x,.596,z],.058,iron,bore,.93,light,10)
    beam([x,.60,-.041],[x,.60,z*.735],.208,.167,paint,elbow,.784,cut,alloy)
    if (builder) {
      for (const jaw of sides) {
        beam([x+jaw*.079,.60,.194],[x+jaw*.078,.60,z+.027],.067,.116,alloy,elbow,.66,.15,light)
      }
    } else {
      cylinder([x,.599,z-.084],[x,.599,z-.005],.073,alloy,bore,.90,iron,10)
      cylinder([x,.599,z-.009],[x,.599,z+.001],.038,light,bore)
    }
    if (detail) {
      block([x,.68,.125],[.071,.026,.171],iron,elbow,.87,.22)
      for (let i = 0; i < 3; ++i)
        block([x,.696,.079+i*.046],[.046,.009,.019],light,elbow,1,0)
      cylinder([x,.74,-.108],[x,.592,-.044],.032,alloy,upper,.69)
    }
  }
}

export function armor(g) {
  const { block, beam, cylinder, seed, style, id, detail, lod, kind, bones, motion } = g
  const walker = kind === 'walker'
  const hover = motion===7
  const artillery = /0103|0111|0304/.test(id)
  const recon = id.endsWith('0101')
  const cut = [.106,.33,.192,.238][style]
  const baseY = walker ? .521 : .329
  if (walker) runningGear(g)
  else for (const sign of sides) {
    const x = sign*.363
    if (id === 'xsl0104' && hasPassengerFolds(g.edition) && !lod) {
      const hinge = sign < 0 ? 3 : 4
      block([sign*.477,.241,.008],[.058,.168,.687],alloy,hinge,.87,.2,[0,0],paint)
      block([sign*.506,.254,.209],[.012,.052,.098],light,hinge,.84,.1)
    }
    if (hover) {
      beam([x,.197,-.461],[x+sign*.018,.223,.436],.216,.212,iron,0,.817,.24)
      beam([x,.136,-.436],[x+sign*.028,.152,.417],.117,.054,light,0,.763,.21)
      beam([x,.294,-.352],[x+sign*.037,.313,.485],.239,.185,paint,0,.463,.272,alloy)
      cylinder([x,.27,-.414],[x,.276,-.499],.071,alloy,0,.721,light,8)
    } else if (recon || style===2 && !artillery) {
      block([x,.241,0],[.145,.184,.726],iron)
      for (const z of sides) {
        const wheel = recon ? .168 : .151
        cylinder([x-.122,.179,z*.306],[x+.122,.179,z*.306],wheel,iron,0,1,iron,12)
        cylinder([x,.179,z*.306],[x+sign*.128,.179,z*.306],wheel*.76,alloy,0,.863,paint,8)
        cylinder([x,.179,z*.306],[x+sign*.134,.179,z*.306],wheel*.357,iron,0,.71,light,8)
        beam([x,.345,z*.116],[x,.374,z*.457],.266,.101,paint,0,.637,.19,alloy)
      }
    } else {
      block([x,.149,0],[.225,.271,.899],iron,0,.99,.18)
      if (lod < 2) for (let i = 0; i < (detail ? 5 : 3); ++i) {
        const z = detail ? -.33+i*.165 : -.32+i*.32
        cylinder([x,.145,z],[x+sign*.117,.145,z],detail ? .077 : .11,alloy,0,.96,iron,8)
        if (detail) cylinder([x,.145,z],[x+sign*.122,.145,z],.038,iron,0,1,paint,6)
      }
      block([x,.29,0],[.249,.113,.938],paint,0,.91,.135)
    }
    if (lod < 2 && !recon) {
      const pieces = 2 + (seed%3)
      for (let i = 0; i<pieces; ++i)
        block([x,.357,-.44+(.5+i)*.88/pieces],[.207,.062,.81/pieces],i===0 ? alloy : paint,0,.885,cut)
      block([x,.261,.452],[.14,.05,.046],light,0,.85,.17)
      cylinder([x,.222,-.326],[x,.222,-.479],.057,iron,0,.77,light,8)
    }
  }
  block([0,baseY,-.027],[walker ? .533 : .631,.312,walker ? .581 : .792],iron,0,.93,.21)
  if (walker) {
    block([0,baseY+.124,.017],[.653,.175,.723],paint,0,.768,cut,[0,-.031],paint)
    for(const s of sides) {
      const x = s*.281
      beam([x,baseY+.083,-.162],[x,baseY+.224,.276],.206,.128,alloy,0,.483,.172,light)
      cylinder([x,baseY+.168,-.118],[x,baseY+.191,-.284],.079,iron,0,.745,light,10)
    }
  } else if (style===1) {
    cylinder([0,baseY-.027,0],[0,baseY+.254,0],.361,paint,0,.747,alloy,12)
    beam([0,baseY+.116,.107],[0,baseY+.176,.499],.374,.184,alloy,0,.225,.211,light)
  } else if (style===2 || style===3) {
    beam([0,baseY+.124,-.433],[0,baseY+.105,.461],.681,.223,paint,0,style===2?.584:.197,cut,iron)
    for(const s of sides) {
      beam([s*.263,baseY+.193,-.268],[s*.069,baseY+.238,.387],.146,.112,alloy,0,.418,.207,light)
      if (style===3) beam([s*.198,baseY+.168,-.128],[s*.313,baseY+.496,-.439],.099,.144,paint,0,.17)
    }
  } else {
    block([0,baseY+.137,.023],[.633,.217,.873],paint,0,.739,cut,[0,-.081])
    block([0,baseY+.207,.232],[.335,.112,.318],alloy,0,.63,.15,[0,-.045])
  }
  block([0,baseY+.256,.214],[.206,.057,.114],iron,0,.87,.26,[0,-.027],light)
  if (detail) {
    block([0,baseY+.149,-.278],[.244,.188,.206],paint,0,.97,.112)
    for (let i = 0; i < 4; ++i)
      block([0,baseY+.242,-.341+i*.043],[.219,.025,.021],iron,0,1,0)
    for (const s of sides) {
      const x = s*(walker ? .177 : .138)
      const z = walker ? .321 : .376
      block([x,baseY+.069,z],[.141,.087,.159],iron,0,.859,.183)
      block([x,baseY+.078,z+.074],[.105,.048,.041],light,0,.85,.14)
    }
  }
  if (kind === 'builder') {
    for (const s of sides) {
      const b = g.panels[s<0 ? 0 : 1] ?? g.panels[0] ?? 0
      const x = .23*s
      beam([x,.403,-.18],[x,.814,-.328],.091,.112,iron,b)
      beam([x,.814,-.328],[x,.91,.109],.103,.141,paint,b,.68,.21,light)
      for (const jaw of sides)
        beam([x,.916,.06],[x+.041*jaw,.879,.236],.04,.052,alloy,b,.671,.16,light)
      cylinder([x,.81,-.311],[x,.81,-.38],.079,alloy,b,.89,iron,8)
      if (detail) block([x,.901,-.07],[.09,.035,.134],alloy,b,.88)
    }
  }
  if (artillery) {
    for (const s of sides) {
      const x = s*.304
      block([x,.594,-.249],[.162,.267,.298],iron,0,.835,.163,[0,-.044],alloy)
      for (let i=0;i<3;i++)
        cylinder([x,.681,-.389+i*.072],[x,.769,-.389+i*.072],.036,paint,0,.73,light,7)
    }
  } else if (recon) {
    const pivot = g.first('rotor') || g.first('turret')
    cylinder([-.147,.577,-.209],[-.168,.951,-.238],.023,alloy,pivot,.513,light,6)
    block([-.167,.884,-.235],[.143,.062,.071],paint,pivot,.841,.126,[0,0],light)
  }
  if (!g.mounts.length && !g.barrels.length) {
    const wheel = g.first('rotor') || g.first('panel')
    cylinder([0,baseY+.217,0],[0,.854,-.064],.194,paint,wheel,.71,alloy,12)
    block([0,.892,-.054],[.297,.094,.331],iron,wheel,.82,cut,[0,.018],paint)
    block([0,.95,-.066],[.191,.054,.077],light,wheel,.82)
  }
}
