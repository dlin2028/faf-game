const d = 2 ** -24
const local = (scale,x,y,z) => [x,y,z].map(v=>Math.fround(v/scale))
const pitch = (w,x) => [Math.fround(w),Math.fround(x),0,0]

function bind(bones,b) {
  const parent = bones[b.parent]
  const [u,v,r] = parent?.rest ?? [0,0,0]
  const a = parent?.pitch ?? 0
  const [x,y,z] = b.local
  const [w,q] = b.rotation ?? [1,0]
  const c = Math.cos(a), s = Math.sin(a)
  b.rest = [u+x,v+c*y-s*z,r+s*y+c*z]
  b.pitch = a+2*Math.atan2(q,w)
}

function coupling(bones,rotation,offset) {
  const root = bones[0]
  root.rotation = rotation
  if (offset) root.local = offset
  bind(bones,root)
  const c = Math.cos(root.pitch), s = Math.sin(root.pitch)
  for (const b of bones) {
    if (b.parent !== 0) continue
    if (b.rotation) throw Error('Unexpected child rotation on '+b.name)
    const [x,y,z] = b.rest.map((v,k)=>v-root.rest[k])
    b.local = [x,c*y+s*z,c*z-s*y].map(Math.fround)
    b.rotation = pitch(rotation[0],-rotation[1])
    bind(bones,b)
  }
}

function bearing(bones) {
  const [,body,,barrel,muzzle] = bones
  if (body.name!=='Turret' || barrel.parent!==1 || muzzle.parent!==3)
    throw Error('Unexpected XSB2301 controls')
  body.local = local(.06,0,.925,-.000008)
  body.rotation = pitch(1-d,0)
  barrel.local = local(.06,.33830997,.154987,.06184562)
  barrel.rotation = pitch(1,-d)
  muzzle.local = local(.06,.0390701,0,.30164474)
  muzzle.rotation = pitch(1,d)
  for (const b of bones) bind(bones,b)
}

function rails(bones) {
  const mount = (i,parent,x,y,z) => {
    const b = bones[i]
    if (b.parent!==0 || b.rotation || bones.some(other=>other.parent===i))
      throw Error('Occupied launcher control '+i)
    b.parent = parent
    b.local = local(.07,x,y,z)
    bind(bones,b)
  }
  for (const i of [2,3,4]) {
    if (bones[i].external || bones[i].name!=='Lug'+i) throw Error('Occupied rail support '+i)
  }
  mount(2,0,-.84,1.5,.7)
  mount(3,0,-.84,1.5,-.7)
  mount(4,0,.875,1.5,0)
  mount(25,4,.187671,.186644,1.438492)
  mount(26,2,-.157642,.186644,.738528)
  mount(27,4,.187672,.186644,.010585)
  mount(28,2,-.157642,.186644,-.689377)
  mount(29,4,.187671,.186644,-1.428241)
  mount(30,3,-.157642,.186644,-.728203)
}

const layouts = new Map([
  ['uea0001',bones=>{
    bones[0].rotation = pitch(1-d,Math.SQRT2*d)
    for (const b of bones) bind(bones,b)
  }],
  ['xsb2301',bearing],
  ['urb0304',rails],
  ['ueb0304',bones=>coupling(bones,pitch(Math.SQRT1_2,-Math.SQRT1_2),local(.07,.000017,.17475,0))],
  ['xrb2308',bones=>coupling(bones,pitch(1-d,d))],
  ['urb4201',bones=>{
    const [,body,,tip] = bones
    if (body.name!=='Turret' || tip.name!=='Turret_Muzzle' || tip.parent!==1)
      throw Error('Unexpected URB4201 controls')
    body.local = local(.1,0,1.2761173,0)
    body.rotation = pitch(1-d,d)
    bind(bones,body)
    tip.local = [0,0,0]
    bind(bones,tip)
  }],
])

export function launchControls(design) {
  const layout = layouts.get(design.id)
  if (!layout) return design
  const bones = design.bones.map(b=>({...b}))
  layout(bones)
  return {...design,bones}
}
