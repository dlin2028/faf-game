import { alloy, iron, light, paint, sides, turn } from './forge.mjs'
import { inverse, rotate, unit } from './joints.mjs'

const petals = [1,2,3,5].map((slot,i) => [slot,turn*(i+.5)/4])
const vents = [6,7,8,9].map((slot,i) => [slot,i*turn/4])
const jaws = [1,2,3].map((slot,i) => [slot,i*turn/3])
const radial = (angle,r) => [Math.cos(angle)*r,Math.sin(angle)*r]
const slide = (pairs,r) => pairs.map(([slot,angle]) => [slot,...radial(angle,r)])
const stations = {
  uab2305:{ span:3.2222223, outlet:12, shape:halo, aopen:slide(vents,.056), alaunchsequence:slide(petals,.192) },
  ueb2305:{ span:72.50001, outlet:5, shape:vault, aopen:[[1,-.217,0],[2,.217,0]] },
  urb2305:{ span:15.263159, outlet:7, shape:claws, aactivate:slide(jaws,.205) },
  xsb2305:{ span:72.50001, outlet:10, shape:spires, aopen:[[1,0,-.209],[2,0,.209]] },
}

export function siloCovers(id,path,bones) {
  const station = stations[id]
  const prefix = '/units/'+id+'/'+id+'_'
  const action = path.slice(prefix.length,-4)
  const panels = station?.[action]
  if (!Array.isArray(panels) || path !== prefix+action+'.sca') throw Error('Unknown silo action on '+id)
  const parent = inverse(unit(bones[0].rotation))
  return panels.map(([slot,x,z],i) => {
    const bone = bones[slot]
    if (bone?.parent !== 0 || bone.name !== 'Lug'+slot) throw Error('Invalid silo panel on '+id)
    const {name,local,rotation} = bone
    const travel = rotate(parent,[station.span*x,0,station.span*z])
    const start = id === 'urb2305' ? .05*i : 0
    const duration = action === 'alaunchsequence' ? .12 : .88
    return {name,sample(t) {
      if (!(t >= 0 && t <= 1)) throw RangeError('Invalid silo phase')
      const u = Math.min(1,Math.max(0,(t-start)/duration))
      const s = u*u*(3-2*u)
      return [...local.map((v,k) => s ? v+travel[k]*s : v),...rotation]
    }}
  })
}

function layout(g,outlet) {
  const [cx,,cz] = g.bones[outlet].rest.map((v,i) => v/g.dims[i])
  const p = (x,y,z) => [cx+x,y,cz+z]
  const xy = (angle,r) => [cx+r*Math.cos(angle),cz+r*Math.sin(angle)]
  const at = (angle,r,y) => p(r*Math.cos(angle),y,r*Math.sin(angle))
  function band(n,inner,outer,low,high,side,slot=0,cap=side) {
    for (let i=0;i<n;i++) {
      const a = i*turn/n, b = (i+1)*turn/n
      g.plate([xy(a,inner),xy(a,outer),xy(b,outer),xy(b,inner)],
        (low+high)/2,high-low,side,slot,1,cap)
    }
  }
  function leaf(slot,angle,width,n,r,y,h) {
    const [dx,dz] = radial(angle,.001)
    const points = [[cx+dx,cz+dz]]
    for (let i=0;i<=n;i++) {
      const [x,z] = xy(angle+width*(i/n-.5),r)
      points.push([x+dx,z+dz])
    }
    g.plate(points,y,h,alloy,slot,.97,paint)
  }
  return { ...g,p,xy,at,band,leaf }
}

function halo({at,band,leaf,beam,cylinder}) {
  band(24,.151,.469,.007,.184,iron,0,alloy)
  band(24,.157,.428,.184,.422,paint,0,iron)
  band(24,.157,.404,.422,.466,light)
  band(24,.157,.437,.466,.604,alloy,0,paint)
  band(24,.161,.234,.604,.648,iron,0,alloy)
  band(20,.101,.136,.082,.172,alloy,4,light)
  band(20,.116,.14,.224,.285,paint,4,alloy)
  for (let i=0;i<8;i++) {
    const a = i*turn/8
    cylinder(at(a,.124,.165),at(a,.124,.233),.009,light,4,1,alloy,8)
  }
  for (const [slot,a] of petals) {
    leaf(slot,a,turn/4,6,.193,.709,.112)
    beam(at(a,.04,.768),at(a,.17,.788),.018,.062,iron,slot,1.42,.24,alloy)
    beam(at(a,.055,.796),at(a,.147,.811),.009,.019,light,slot,1,.14)
    cylinder(at(a,.38,.113),at(a,.388,.584),.101,paint,0,.76,alloy,12)
  }
  for (const [slot,a] of vents) {
    cylinder(at(a,.333,.601),at(a,.333,.624),.037,iron,0,.82,light,12)
    beam(at(a,.289,.709),at(a,.382,.708),.094,.132,paint,slot,1.2,.31,alloy)
    beam(at(a,.31,.777),at(a,.371,.779),.042,.025,alloy,slot,.71,.3,light)
  }
}

function vault({p,block,cylinder}) {
  for (const side of sides) {
    const slot = side < 0 ? 1 : 2
    block(p(side*.323,.25,0),[.302,.49,.89],iron,0,1,.19,[0,0],alloy)
    block(p(0,.251,side*.315),[.345,.492,.271],iron,0,1,.1,[0,0],paint)
    block(p(side*.3,.557,0),[.251,.124,.41],alloy,0,1,.08)
    block(p(0,.56,side*.209),[.846,.121,.056],alloy,0,1,.09)
    block(p(side*.1,.701,0),[.199,.15,.393],iron,slot,.97,.065,[0,0],paint)
    block(p(side*.023,.775,0),[.025,.029,.36],alloy,slot,.8,.07)
    for (let k=-2;k<=2;k++)
      block(p(side*.12,.797,k*.067),[.138,.048,.048],paint,slot,.84,.18,[0,0],alloy)
    block(p(0,.657,side*.221),[.862,.083,.026],iron,0,.97,.14,[0,0],alloy)
    block(p(0,.61,side*.343),[.284,.236,.161],paint,0,.92,.17)
    for (let k=-2;k<=2;k++)
      block(p(.046*k,.72,side*.344),[.023,.03,.092],iron,0,1,.12)
    for (const end of sides) {
      block(p(end*.31,.656,side*.343),[.238,.333,.198],paint,0,.91,.16,[0,0],alloy)
      block(p(end*.31,.826,side*.343),[.15,.086,.135],iron,0,.96,.14)
      cylinder(p(end*.31,.863,side*.343),p(end*.31,.933,side*.343),.043,alloy,0,.92,light,8)
      block(p(end*.27,.69,side*.25),[.038,.069,.021],light)
    }
  }
}

function claws({at,band,leaf,beam,cylinder}) {
  band(12,.148,.419,.006,.203,iron,0,alloy)
  band(12,.148,.358,.203,.366,alloy,0,iron)
  band(12,.149,.266,.366,.419,paint,0,iron)
  band(12,.163,.176,.419,.431,light)
  for (const [slot,a] of jaws) {
    leaf(slot,a,turn/3,2,.21,.492,.11)
    beam(at(a,.064,.543),at(a,.18,.58),.092,.054,iron,slot,.47,.22,light)
    for (const side of sides) {
      const b = a+side*.68
      beam(at(b,.092,.543),at(b,.173,.549),.028,.026,alloy,slot,.57,.18)
      beam(at(a+side*.36,.234,.219),at(a+side*.19,.438,.356),
        .072,.106,iron,0,.83,.2,paint)
    }
    const b = a+turn/6
    cylinder(at(b,.337,.013),at(b,.349,.465),.132,paint,0,.88,alloy,6)
    beam(at(b,.426,.203),at(b,.361,.807),.14,.157,iron,0,.72,.28,alloy)
    beam(at(b,.358,.77),at(b,.264,.98),.104,.115,paint,0,.4,.29,light)
    for (const side of sides)
      cylinder(at(b+.14*side,.408,.427),at(b+.12*side,.328,.827),
        .015,alloy,0,.61,light,7)
  }
}

function spires({p,band,plate,beam,cylinder}) {
  band(8,.142,.435,.006,.168,iron,0,paint)
  band(8,.142,.351,.168,.291,alloy,0,iron)
  band(8,.148,.227,.291,.345,paint,0,alloy)
  for (const side of sides) {
    const slot = side < 0 ? 1 : 2
    const shape = [[-.192,.001],[.192,.001],[.154,.114],[0,.199],[-.154,.114]]
    const leaf = shape.map(([x,z]) => {
      const [u,,v] = p(x,0,z*side)
      return [u,v]
    })
    plate(leaf,.391,.082,alloy,slot,.965,paint)
    beam(p(0,.428,.017*side),p(0,.483,.165*side),.129,.061,alloy,slot,.19,.21,light)
    beam(p(0,.46,.031*side),p(0,.496,.136*side),.026,.018,light,slot,.33,.17)
    for (const end of sides) {
      const foot = p(side*.218,.068,end*.32)
      const root = p(side*.356,.461,end*.074)
      const peak = p(side*.261,.887,end*.017)
      beam(foot,root,.148,.177,paint,0,.84,.29,alloy)
      beam(root,peak,.12,.139,alloy,0,.31,.32,light)
      beam(p(side*.261,.202,end*.239),p(side*.28,.628,end*.08),
        .046,.066,light,0,.68,.22)
    }
    cylinder(p(side*.375,.032,0),p(side*.353,.471,0),.108,iron,0,.79,alloy,9)
    beam(p(side*.373,.371,0),p(side*.311,.802,0),.1,.134,paint,0,.87,.29,alloy)
    beam(p(side*.307,.786,0),p(side*.245,.996,0),.081,.112,paint,0,.13,.32,light)
    beam(p(side*.412,.351,0),p(side*.397,.669,0),.069,.073,alloy,0,.34,.22,light)
  }
}

export function siloHull(g) {
  const {outlet,shape} = stations[g.id]
  shape(layout(g,outlet))
  return g.finish()
}
