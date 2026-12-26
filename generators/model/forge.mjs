export const paint = 0, alloy = 1, iron = 2, light = 3
export const mast = 4, finial = 5
const symbol = 6
const tiles = [
  [.25,.25,.42], [.75,.25,.42], [.25,.75,.42], [.75,.75,.16],
  [.16,.5,.08], [.035,.5,.04], [.5,.5,1,-1]
]
export const sides = [-1, 1]
export const turn = 2 * Math.PI
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul = (a,s) => [a[0]*s,a[1]*s,a[2]*s]
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit = a => mul(a,1/Math.hypot(...a))
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const up = [0,1,0], right = [1,0,0]

// A convex facet starts with outward cross product. Direct3D wants clockwise front indices.
export function forge(r, lod, count, record) {
  const { dims, bones, id, seed } = r
  const vertices = [], indices = [], skinSlots = new Set()
  let skin = 1
  const scale = ([x,y,z]) => [dims[0]*x,dims[1]*y,dims[2]*z]
  function paletteJoint(bone) {
    while (bone >= Math.min(count,80)) bone = bones[bone].parent
    return bone
  }
  function face(points, material, joint) {
    const bone = paletteJoint(joint)
    skinSlots.add(bone)
    skin = Math.max(skin,bone+1)
    const start = vertices.length / 17
    const first = sub(points[1],points[0])
    const final = sub(points.at(-1),points[0])
    const normal = unit(cross(first,final))
    const u = unit(first)
    const v = cross(normal,u)
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
    for (const pt of points) {
      const x = dot(pt,u), y = dot(pt,v)
      u0 = Math.min(u0,x)
      u1 = Math.max(u1,x)
      v0 = Math.min(v0,y)
      v1 = Math.max(v1,y)
    }
    const [uc,vc,width,height=width] = tiles[material]
    for (const pt of points) {
      const s = uc + width*((dot(pt,u)-u0)/(u1-u0)-.5)
      const t = vc + height*((dot(pt,v)-v0)/(v1-v0)-.5)
      vertices.push(...pt,...normal,...u,...v,s,t,s,t,bone)
    }
    for (let j = 2; j < points.length; ++j) indices.push(start,start+j,start+j-1)
  }

  function panel(center, width, rise) {
    record?.(['panel',center,width,rise])
    const normal = unit(cross(right,rise))
    for (const side of sides) {
      const bottom = add(sub(center,mul(rise,.5)),mul(normal,side*.003))
      const half = mul(right,side*width*.5)
      const a = sub(bottom,half), b = add(bottom,half)
      face([a,b,add(b,rise),add(a,rise)].map(scale),symbol,0)
    }
  }

  function sweep(a, b, profile, mat, bone, taper, cap, basis, ends='both') {
    const axis = unit(sub(b,a))
    const [u,v] = basis ?? (() => {
      const x = unit(cross(Math.abs(axis[1]) > .95 ? [0,0,-1] : up,axis))
      return [x,cross(axis,x)]
    })()
    const offsets = profile.map(([x,y]) => add(mul(u,x),mul(v,y)))
    const lower = offsets.map(d => scale(add(a,d)))
    const upper = offsets.map(d => scale(add(b,mul(d,taper))))
    for (let i = 0; i < lower.length; ++i) {
      const j = (i+1)%lower.length
      face([lower[i],lower[j],upper[j],upper[i]],mat,bone)
    }
    if (ends==='both' || ends==='start') face(lower.reverse(),mat,bone)
    if (ends==='both' || ends==='end') face(upper,cap,bone)
  }

  function cylinder(a, b, radius, mat, bone = 0, taper = 1, cap = mat, segments = 10, ends = 'both') {
    record?.(['round',a,b,radius,mat,paletteJoint(bone),taper,cap,segments,ends])
    const n = Math.max(4, Math.ceil(segments/(1+lod*.57)))
    const profile = Array.from({length:n}, (_,i) => [radius*Math.cos(i*turn/n),radius*Math.sin(i*turn/n)])
    sweep(a,b,profile,mat,bone,taper,cap,undefined,ends)
  }
  const cutRect = (w, h, cut) => {
    const a = w*.5, b = h*.5, c = Math.min(w,h)*cut
    return cut > 0 && lod < 2 ?
      [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]] :
      [[-a,-b],[a,-b],[a,b],[-a,b]]
  }
  function block([x,y,z], [w,h,d], mat, bone = 0, taper = 1, cut = .16, shift = [0,0], cap = mat) {
    record?.(['block',[x,y,z],[w,h,d],mat,paletteJoint(bone),taper,cut,shift,cap])
    sweep([x,y-h/2,z],[x+shift[0],y+h/2,z+shift[1]],cutRect(w,d,cut),mat,bone,taper,cap,[right,[0,0,-1]])
  }
  function beam(a,b,w,h,mat,bone=0,taper=1,cut=.16,cap=mat) {
    record?.(['beam',a,b,w,h,mat,paletteJoint(bone),taper,cut,cap])
    sweep(a,b,cutRect(w,h,cut),mat,bone,taper,cap)
  }
  function plate(points, y, height, mat, bone = 0, taper = .85, cap = mat) {
    record?.(['plate',points,y,height,mat,paletteJoint(bone),taper,cap])
    const center = points.reduce((a,p) => [a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0])
    const profile = points.map(([x,z]) => [x-center[0],center[1]-z])
    const p = [center[0],y-height/2,center[1]]
    const [[ax,ay],[bx,by],[cx,cy]] = profile
    if ((bx-ax)*(cy-ay)<(by-ay)*(cx-ax)) profile.reverse()
    sweep(p, add(p,[0,height,0]),profile,mat,bone,taper,cap,[right,[0,0,-1]])
  }
  const first = role => bones.find(b => b.role === role)?.i ?? 0
  const style = Math.max(0,'ears'.indexOf(id[1]))
  const detail = lod === 0
  return { ...r, lod, seed, block, plate, beam, cylinder, panel, first, style, detail, skinSlots,
    finish: () => ({vertices, indices, skin}) }
}
