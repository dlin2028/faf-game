import { hasResourceControls } from '../../spec/inventory/edition.mjs'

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

function compound(bones,slot,name,from,to,offset,rotation) {
  const b = bones[slot], support = bones[to]
  if (b.name!==name || b.parent!==from || bones.some(other=>other.parent===slot) ||
      !support || support.restRotation || to>=slot)
    throw Error('Unexpected terminal control '+name)
  b.parent = to
  b.local = offset.map(Math.fround)
  b.rotation = rotation.map(Math.fround)
  bind(bones,b)
  const angle = (support.pitch??0)/2
  const c = Math.cos(angle), s = Math.sin(angle)
  const [w,x,y,z] = b.rotation
  b.restRotation = [c*w-s*x,c*x+s*w,c*y-s*z,c*z+s*y]
  delete b.pitch
}

function carrier(bones) {
  const support = bones[4]
  if (support.name!=='Lug4' || support.parent!==0 || support.rest.some(v=>v!==0) ||
      bones[14].name!=='Attachpoint02' || bones[14].parent!==4)
    throw Error('Unexpected UAA0310 support')
  compound(bones,13,'Center_Muzzle',0,4,
    [0,30.602514266967773,-.00000515919828103506],
    [.7071070671081543,.7071065306663513,1.1520225484673574e-7,-1.1520234721729139e-7])
  compound(bones,15,'Attachpoint01',0,4,
    [0,5.130435943603516,-230.7019805908203],
    [2.3841855067985307e-7,1.9470724055281607e-7,1,1.9470724055281607e-7])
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
  ['uea0001',(bones,edition)=>{
    if (hasResourceControls(edition)) {
      const child=bones[1]
      if (bones.length!==2 || child.parent!==0 || child.name!=='Lug1' || child.rotation)
        throw Error('Unexpected external factory helper')
      child.local=[0,0,0]
    }
    bones[0].rotation = pitch(1-d,Math.SQRT2*d)
    for (const b of bones) bind(bones,b)
  }],
  ['xsb2301',bearing],
  ['urb0304',rails],
  ['uaa0310',carrier],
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

export function launchControls(design,edition) {
  const layout = layouts.get(design.id)
  if (!layout) return design
  const bones = design.bones.map(b=>({...b}))
  layout(bones,edition)
  return {...design,bones}
}
