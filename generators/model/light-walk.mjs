import { walkingControls } from './walking-layout.mjs'
import { walkControls } from './walk-controls.mjs'
import { checkFrames, product } from './frames.mjs'
import { add, bend, footTravel, length, sampleJoints, skeleton, sub, swing, turn } from './joints.mjs'

function leg(j,[hip,knee],rest,goal,pole) {
  const upper = j.current(hip).p
  const shin = sub(rest,j.rest(knee))
  const joint = bend(upper,goal,j.span(knee),length(shin),sub(pole,upper))
  j.aim(hip,knee,upper,joint)
  j.place(knee,product(swing(shin,sub(goal,joint)),j.bind(knee)))
}

function travel(j,rig,t) {
  const a = t*2*Math.PI
  const h = Math.cos(2*a)
  const scout = rig.torso === 0
  if (scout) {
    j.offset(0,[0,2.857+7.413*Math.sin(2*a),0],[-.001207,.0124*(1-h),-.01902+.007923*h])
  } else {
    j.offset(1,[-.0159+2.053*Math.sin(a),.4329+3.912*Math.sin(2*a),.02649+2.931*Math.cos(a)],
      [-.01149,.003656-.0208*h,.04007+.02838*h])
  }
  const speed = scout ? 4.8 : 3.8
  const rate = scout ? 10 : 20
  const distance = speed*rig.intervals/30/rate/2
  for (const [i,pair] of rig.legs.entries()) {
    const rest = rig.feet[i]
    const group = scout ? i%2 === 1 : i === 1 || i === 2
    const angle = 2*a + (group ? Math.PI : 0)
    const rise = Math.max(0,Math.cos(angle))**2
    const back = !scout && i%2 === 0
    const lift = back ? .089 : .055
    const goal = add(rest,[0,lift*rise,footTravel(angle,distance)])
    const z = scout ? .027 : back ? .042 : .033
    const pole = add(j.rest(pair[1]),[0,lift*rise/2,z*Math.sin(angle)])
    leg(j,pair,rest,goal,pole)
  }
}

function diagonal(j,rig,t) {
  const a = t*2*Math.PI
  const r = -Math.cos(a), s = Math.sin(a)
  j.offset(0,[1.64+.19*s,.65+.98*r,.09+1.26*r],[0,-.01223+.00778*Math.cos(2*a),.02555])
  j.offset(5,[.02+5.41*r,-8.79+.32*r,-1.59-.22*s])
  for (const [i,pair] of rig.legs.entries()) {
    const angle = a + (i === 1 || i === 2 ? Math.PI : 0)
    const lift = .09*Math.max(0,Math.cos(angle))**2
    const rest = rig.feet[i]
    const goal = add(rest,[0,lift,footTravel(angle,3.7*2/8)])
    const pole = add(j.rest(pair[1]),[0,lift/2,.04*Math.sin(angle)])
    leg(j,pair,rest,goal,pole)
  }
}

function collapse(j,rig,t) {
  j.offset(0,[0,4*t,-3*t],[0,-.061*t,.021*t])
  for (const [i,pair] of rig.legs.entries()) {
    const rest = rig.feet[i]
    const side = Math.sign(rest[0])
    const goal = add(rest,[side*.039*t,0,.016*t])
    const pole = add(j.rest(pair[1]),[side*.022*t,-.049*t,.008*t])
    leg(j,pair,rest,goal,pole)
  }
}

function fold(j,rig,t) {
  for (const [i,[hip,knee]] of rig.legs.entries()) {
    const [x,,z] = rig.feet[i]
    const side = Math.sign(x), end = Math.sign(z)
    j.offset(hip,[0,-20*end*t,25*side*t])
    j.place(knee,product(turn(0,33*end*t,-10*side*t),j.bind(knee)))
  }
}

export function foldedLegs({ id,edition,bones }) {
  const rig = walkingControls(id,edition)
  return sampleJoints(bones,t => {
    const j = skeleton(bones,rig.scale)
    fold(j,rig,t*t*(3-2*t))
    return j.keys
  },false)
}

export function lightAction(design,path,frames,duration) {
  const { id,bones } = design
  const rig = walkingControls(id,design.edition)
  const paired = id === 'url0107'
  const { scale,slots,bindings,walk,fall,fold:packing } = rig
  const loop = path.endsWith('_'+walk+'.sca')
  const action = loop ? walk : fall ?? packing
  const intervals = loop ? rig.intervals : rig.fallIntervals ?? rig.foldIntervals
  const fps = paired ? 10 : 30
  if (!action || path !== '/units/'+id+'/'+id+'_'+action+'.sca' ||
      frames !== intervals+1 || duration !== Math.fround(intervals/fps))
    throw Error('Invalid light walker action on '+id)
  checkFrames(design,slots)
  const active = !loop && packing ? [...bindings,10] : bindings
  const controls = loop ? walkControls(design,path,frames,duration,scale) : undefined
  const pose = paired ? diagonal : loop ? travel : fall ? collapse : fold
  return sampleJoints(bones,t => {
    const measured = controls?.(t)
    const j = skeleton(bones,scale,measured)
    pose(j,rig,loop ? t : t*t*(3-2*t))
    for (const i of active) {
      if (!j.keys.has(i)) j.keys.set(i,[...bones[i].local,...bones[i].rotation])
    }
    if (j.keys.size !== active.length) throw Error('Unexpected light walker channel')
    if (measured) for (const [slot,key] of measured) j.keys.set(slot,key)
    return j.keys
  },loop && !controls)
}
