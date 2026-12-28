import { alloy, iron, light, paint, sides, turn } from './forge.mjs'
import { inverse, rotate, unit } from './joints.mjs'

const doors = new Map([
  ['uab2108',[2,3,3,0,.21]],
  ['ueb2108',[1,2,0,3.75,.85]],
  ['xsb2108',[1,2,0,3.5,.84]],
])

export function tacticalCovers(id,path,bones) {
  if (!doors.has(id) || path !== '/units/'+id+'/'+id+'_aopen.sca')
    throw Error('Unknown tactical opening on '+id)
  const [left,right,x,z,duration] = doors.get(id)
  const delta = rotate(inverse(unit(bones[0].rotation)),[x,0,z])
  return [left,right].map((slot,i) => {
    const bone = bones[slot]
    if (bone?.name !== 'Lug'+slot || bone.parent !== 0) throw Error('Occupied tactical panel on '+id)
    const {name,local,rotation} = bone
    return {name,sample(t) {
      if (!(t >= 0 && t <= 1)) throw RangeError('Invalid tactical phase')
      const u = Math.min(1,t/duration)
      const s = sides[i]*u*u*(3-2*u)
      return [...local.map((v,k) => s ? v+s*delta[k] : v),...rotation]
    }}
  })
}

function outlet({bones,dims},slot) {
  return bones[slot].rest.map((v,i) => v/dims[i])
}

function rim({plate},x,z,w,d,n,base,top,side,cap) {
  const at = (i,r) => [x+w*r*Math.cos(i*turn/n),z+d*r*Math.sin(i*turn/n)]
  for (let i=0;i<n;i++)
    plate([at(i,.61),at(i,1),at(i+1,1),at(i+1,.61)],(base+top)/2,top-base,side,0,1,cap)
}

function crescent(g) {
  const {plate,beam,cylinder} = g
  const [x,,rear] = outlet(g,6), z = rear+.019
  rim(g,x,z,.276,.113,20,.005,.234,iron,alloy)
  rim(g,x,z,.27,.111,20,.234,.296,paint,light)
  cylinder([0,.009,.072],[0,.271,.077],.329,iron,0,.93,alloy,16)
  cylinder([0,.259,.084],[0,.432,.117],.266,paint,0,.77,alloy,18)
  cylinder([0,.429,.117],[0,.474,.117],.142,iron,0,.74,light,18)
  for (const s of sides) {
    const slot = s < 0 ? 2 : 3
    const shell = Array.from({length:11},(_,i) =>
      [x+s*(.001+.19*Math.sin(i*turn/20)),z+.082*Math.cos(i*turn/20)])
    plate(shell,.354,.101,alloy,slot,.95,paint)
    beam([x+s*.042,.408,z],[x+s*.158,.417,z],.061,.035,alloy,slot,.43,.22,light)
    const joint = [s*.336,.168,-.106]
    beam([s*.205,.101,z],joint,.151,.186,paint,0,1.34,.32,alloy)
    beam(joint,[s*.259,.709,.326],.218,.209,paint,0,.43,.26,alloy)
    beam([s*.33,.29,-.118],[s*.257,.775,.274],.107,.087,alloy,0,.24,.21,light)
    beam([s*.321,.394,.047],[s*.172,.85,.398],.114,.121,paint,0,.26,.24,light)
  }
}

function magazine({block}) {
  for (const s of sides) {
    const slot = s < 0 ? 1 : 2
    block([s*.318,.25,0],[.286,.49,.87],iron,0,1,.16,[0,0],alloy)
    block([0,.246,s*.297],[.354,.482,.276],iron,0,1,.073,[0,0],paint)
    block([s*.319,.545,0],[.216,.382,.694],paint,0,.86,.18,[0,0],alloy)
    block([s*.316,.75,-.04],[.149,.131,.437],iron,0,.86,.16)
    for (let i=-2;i<=2;i++)
      block([s*.316,.818,-.04+i*.08],[.122,.093,.055],alloy,0,.91,.16,[0,.019],paint)
    block([s*.319,.663,.328],[.106,.055,.058],light)
    block([s*.203,.55,0],[.018,.12,.817],alloy,0,1,.18)
    block([0,.557,s*.092],[.376,.108,.182],alloy,slot,.97,.1,[0,0],paint)
    block([0,.614,s*.029],[.309,.037,.025],iron,slot,.91,.21)
    for (const side of sides)
      block([side*.138,.612,s*.106],[.043,.051,.126],paint,slot,.79,.21,[0,0],alloy)
  }
}

function cells(g) {
  const {block,beam,cylinder} = g
  block([0,.139,0],[.949,.269,.691],iron,0,.92,.14,[0,0],alloy)
  block([0,.348,0],[.364,.329,.815],paint,0,.79,.24,[0,0],iron)
  for (const s of sides) {
    beam([0,.318,s*.345],[0,.936,s*.104],.221,.211,alloy,0,.6,.25,paint)
    beam([0,.517,s*.299],[0,.959,s*.107],.079,.151,iron,0,.63,.19,light)
  }
  for (const slot of [12,11,10,9]) {
    const [x,y,z] = outlet(g,slot)
    cylinder([x,.197,z],[x,.345,z],.155,alloy,0,.93,iron,6)
    rim(g,x,z,.143,.143,6,.343,y-.115,paint,iron)
    rim(g,x,z,.149,.149,6,y-.115,y-.058,iron,light)
    rim(g,x,z,.14,.14,6,y-.058,y-.012,alloy,iron)
  }
}

function crest(g) {
  const {beam,plate} = g
  const [x,,z] = outlet(g,8)
  rim(g,x,z,.464,.43,8,.004,.185,iron,alloy)
  rim(g,x,z,.39,.344,8,.185,.321,paint,iron)
  rim(g,x,z,.337,.249,4,.321,.421,alloy,light)
  for (const s of sides) {
    const slot = s < 0 ? 1 : 2
    plate([[x-.234,z+s*.001],[x+.234,z+s*.001],[x,z+s*.186]],
      .472,.09,alloy,slot,.97,paint)
    beam([x,.511,z+s*.021],[x,.564,z+s*.129],.12,.057,iron,slot,.24,.28,light)
    const base = [s*.384,.337,-.046]
    beam([s*.223,.091,.304],base,.158,.189,alloy,0,1.13,.24)
    beam(base,[s*.273,.988,-.216],.196,.197,paint,0,.15,.31,light)
    beam([s*.329,.201,-.298],[s*.366,.773,-.09],.16,.17,alloy,0,.41,.25,paint)
    beam([s*.326,.324,.167],[s*.333,.68,-.055],.088,.099,light,0,.25,.28)
  }
}

const hulls = new Map([
  ['uab2108',crescent], ['ueb2108',magazine], ['urb2108',cells], ['xsb2108',crest],
])

export function tacticalHull(g) {
  hulls.get(g.id)(g)
  return g.finish()
}
