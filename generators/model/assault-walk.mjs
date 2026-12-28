import rigs from '../../spec/inventory/experimental-frames.json' with { type: 'json' }
import { hasForwardFall, hasExtendedWalk } from '../../spec/inventory/edition.mjs'
import { walkControls } from './walk-controls.mjs'
import { checkFrames } from './frames.mjs'
import { add, bend, dot, footTravel, mul, sampleJoints, skeleton, sub, unit, withinReach } from './joints.mjs'

const level = [0,0,0]

function stride(j,[hip,knee,foot,marker],side,lift,angle) {
  const soleHeight = j.rest(foot)[1] - j.rest(marker)[1]
  const swing = Math.max(0,Math.cos(angle))**2
  const height = soleHeight + .006 + lift*swing
  const end = [.03+side*(.715+.04*swing),height,.22+footTravel(angle,4)]
  const start = j.current(hip).p
  const pivot = bend(start,end,j.span(knee),j.span(foot),[.04*side,0,1])
  j.aim(hip,knee,start,pivot)
  j.aim(knee,foot,pivot,end)
  j.place(foot,j.bind(foot))
}

function tractor(j,legs,clock) {
  const a = clock-.75*Math.PI
  const s = Math.sin(a), c = Math.cos(a), h = Math.cos(2*a+Math.PI/4)
  const twist = .62*s+.785*c
  j.offset(0,[.12-7.4*twist,-.8,-9.86*c+.18],[-.024-.254*c,-.323+.191*h+.016*c,.593])
  j.offset(2,[1.37+7.13*twist+1.29*Math.sin(2*a),1.19+.68*h,.27+10.2*c])
  j.offset(5,[-8.31,-.54,2.13])
  j.offset(6,[-9.36,-6.37,14.35])
  j.offset(9,[4.8,.9,-9.36])
  j.offset(12,[7.35+.23*s,11.13+2.48*s,-5.29])
  j.offset(13,[-10.85,2.07-2.5*s,.88])
  j.offset(22,level,[.0513,.0159,0])
  stride(j,legs[0],-1,1.12,a+Math.PI)
  stride(j,legs[1],1,.84,a)
}

const pads = [
  [-1.46,2.04,.60], [-2.05,.04,.47], [-2.16,-2.03,.57],
  [1.62,2.17,.85], [2.24,.02,.86], [2.45,-2.02,.68],
]

function tripod(j,[hip,knee,ankle,toe],index,clock) {
  const [x,z,lift] = pads[index]
  const front = index%3 === 0
  const angle = clock + (index%2)*Math.PI - (front ? 0 : Math.PI/8)
  const swing = Math.max(0,Math.cos(angle))
  const clearance = index%3 === 2 ? 3-2*swing : 1
  const height = .008 + lift*swing*swing*clearance
  const target = [x+Math.sign(x)*.12*swing*swing,height,z+footTravel(angle,3)]
  const start = j.current(hip).p
  const inward = sub(start,target)
  const lean = index%3 === 2 ? .12 : .09
  const axis = unit([inward[0]*lean,1,inward[2]*lean])
  const end = add(target,mul(axis,j.span(toe)))
  const pole = [front ? Math.sign(x)*.5 : 0,1,0]
  const pivot = bend(start,end,j.span(knee),j.span(ankle),pole)
  j.aim(hip,knee,start,pivot)
  j.aim(knee,ankle,pivot,end)
  j.aim(ankle,toe,end,target)
}

export function sixLegged(a) {
  const s = Math.cos(a)
  const h = Math.cos(3*a)
  return [
    [.012+.0147173258*s,.017+.006*s-.0026876376*h,.041-.0414512354*h,.32-.22*s-.16*h,0,-.19-.5*s-.18*Math.cos(2*a)],
    [0,0,0,-.0001,.0148,.0191],
  ]
}

function alignGuns(j) {
  j.offset(11,level,[-.002,.00064,-.00025])
  j.offset(12,level,[-.0003,0,0])
  j.offset(36,level,[-.00555,-.00073,.00021])
  j.offset(37,level,[-.00557,-.00007,-.00003])
}

function bolter(j,legs,a) {
  for (const [i,[x,y,z,pitch,yaw=0,roll=0]] of sixLegged(a).entries())
    j.offset(i,[yaw,pitch,roll],[x,y,z])
  alignGuns(j)
  for (const [i,leg] of legs.entries()) tripod(j,leg,i,a)
}

function ease(t) {
  const u = Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}

function kneel(j,legs,t) {
  const drop = ease((t-.1)/.58)
  const slump = ease((t-.3)/.55)
  const brace = Math.sin(ease(t/.58)*Math.PI)
  j.offset(0,[4*drop,5*slump,-4*drop],[.08*slump,.008-2.28*drop,-.56*drop])
  j.offset(2,[-8*slump,35*slump,9*drop])
  j.offset(5,[4*brace,24*drop,-8*slump])
  j.offset(6,[7*slump,-8*brace,14*brace])
  j.offset(9,[-9*drop,-12*brace,-14*brace])
  j.offset(12,[7*drop,10*brace-11*slump,0])
  j.offset(13,[-5*drop,19*brace-18*slump,0])
  j.offset(22,level,[.0513,.0159,0])
  for (const [hip,knee,foot] of legs) {
    const start = j.current(hip).p
    const end = j.rest(foot)
    const pole = [.08*Math.sign(end[0]),0,1]
    const pivot = bend(start,end,j.span(knee),j.span(foot),pole)
    j.aim(hip,knee,start,pivot)
    j.aim(knee,foot,pivot,end)
    j.place(foot,j.bind(foot))
  }
}

function slide(j,legs,t,controls,support = j) {
  const push = ease((t-.24)/.2)
  const rise = ease(t/.1)
  const drop = ease((t-.17)/.24)
  const recoil = rise-push
  const yaw = 8*push-2.8*recoil
  const x = .14*push-.014*recoil
  const z = 2.54*push-.014*recoil
  j.offset(0,[yaw,19*push-14.5*recoil,4*(recoil-push)],[x,.34*rise-1.11*drop,z])
  j.offset(1,[.0148,-.0001,.0191])
  alignGuns(j)
  slip(support,legs,push,yaw,x,z,.012,controls)
  if (controls) {
    for (const [slot,key] of support.keys) j.keys.set(slot,key)
    for (const [slot,key] of controls) j.keys.set(slot,key)
  }
}

function settle(j,legs,t) {
  const drop = ease((t-.05)/.47)
  const roll = ease(t/.63)
  j.offset(0,[2*drop,5*roll,-3*drop],[.04*roll,.005-.68*drop,.012+.09*roll])
  j.offset(1,level,[0,0,.002])
  alignGuns(j)
  slip(j,legs,drop,0,0,0,.006)
}

function groundLeg(j,knee,ankle,toe,goal,out) {
  const pivot = j.current(knee).p
  const a = j.span(ankle), b = j.span(toe)
  const dy = goal[1]-pivot[1]
  const radius = Math.sqrt((.995*(a+b))**2-dy*dy)
  const reach = Math.min(radius,Math.max(.32*(a+b),dot(out,sub(goal,pivot))))
  const tip = add(pivot,mul(out,reach))
  tip[1] = goal[1]
  const end = bend(pivot,tip,a,b,[0,1,0])
  j.aim(knee,ankle,pivot,end)
  j.aim(ankle,toe,end,tip)
}

function slip(j,legs,push,yaw,x,z,clearance,controls) {
  const angle = yaw*Math.PI/180
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const swivel = ([a,b,d]) => [a*c+d*s,b,d*c-a*s]
  for (const [hip,knee,ankle,toe] of legs) {
    const start = j.current(hip).p
    const pad = j.rest(toe)
    const [u,v,w] = sub(pad,j.rest(ankle))
    const out = unit(swivel([u,0,w]))
    const span = j.span(toe)
    const lean = Math.acos(-v/span)+.04+.55*push
    const tip = add(add(swivel(pad),[x,0,z]),mul(out,.25*push))
    tip[1] = clearance
    const end = sub(add(tip,[0,span*Math.cos(lean),0]),mul(out,span*Math.sin(lean)))
    const pole = swivel(sub(j.rest(knee),j.rest(hip)))
    if (pad[2] > 1) pole[0] += Math.sign(u)*(.15+.65*push)
    if (controls) {
      if (!controls.has(hip)) {
        const a = j.span(knee), b = j.span(ankle)
        const goal = withinReach(start,end,.995*(a+b))
        j.aim(hip,knee,start,bend(start,goal,a,b,pole))
      }
      groundLeg(j,knee,ankle,toe,tip,out)
      continue
    }
    const pivot = bend(start,end,j.span(knee),j.span(ankle),pole)
    j.aim(hip,knee,start,pivot)
    j.aim(knee,ankle,pivot,end)
    j.aim(ankle,toe,end,tip)
  }
}

function animate(design,path,frames,duration,loop) {
  const { id,bones } = design
  const rig = rigs[id]
  const { scale,slots,legs,bindings } = rig
  const [clip,intervals] = loop ? [rig.walk,rig.intervals] : [rig.fall,rig.fallIntervals]
  if (path !== '/units/'+id+'/'+id+'_'+clip+'.sca' || frames !== intervals+1 ||
      duration !== Math.fround(intervals/30)) throw Error('Invalid experimental walk or fall on '+id)
  checkFrames(design,slots)
  const measured = loop || (id === 'url0402' && hasExtendedWalk(design.edition))
  const controls = measured ? walkControls(design,path,frames,duration,scale) : undefined
  const fall = hasForwardFall(design.edition) ? slide : settle
  const pose = id === 'ual0401' ? (loop ? tractor : kneel) : (loop ? bolter : fall)
  return sampleJoints(bones,t => {
    const keys = controls?.(t)
    const j = skeleton(bones,scale,loop ? keys : undefined)
    if (!loop && keys) slide(j,legs,t,keys,skeleton(bones,scale,keys))
    else pose(j,legs,loop ? (t === 1 ? 0 : t)*2*Math.PI : t)
    for (const slot of bindings) if (!j.keys.has(slot)) j.offset(slot,level)
    if (j.keys.size !== bindings.length) throw Error('Invalid experimental bindings on '+id)
    return j.keys
  },loop && !controls)
}

export function assaultWalk(design,path,frames,duration) {
  return animate(design,path,frames,duration,true)
}

export function assaultFall(design,path,frames,duration) {
  return animate(design,path,frames,duration,false)
}
