import movement from '../../spec/inventory/commander-movement.json' with { type: 'json' }
import { hasCommanderTurn } from '../../spec/inventory/edition.mjs'
import { walkControls } from './walk-controls.mjs'
import { commanderTransfer } from './commanders.mjs'
import { checkFrames } from './frames.mjs'
import { bend, hingedLeg, sampleJoints, skeleton, withinReach } from './joints.mjs'

const neutral = [0,0,0]

function loadedTurn(angle) {
  const [s,c] = commanderTransfer(angle)
  return [s,c,2*s*c,c*c-s*s,c,s]
}

function cybran(j,s,c,w,h,turn=s,nod=w) {
  j.offset(0,[-.138+7.18*turn,1.075-3.36*w,.025+3.83*c],[.00275-.046*c,-.2655-.043*h,.0313+.038*w-.02*h])
  j.offset(2,[-3.27-6.37*turn,20.07+.51*nod,-3.29+.24*c],[0,-.00485,.00887])
  j.offset(5,[6.35*turn,-11.13-.37*w,.09-1.84*c],[0,-.108+.0046*h,.0051])
  j.offset(7,neutral,[.0005,-.0589,-.01304])
  j.offset(6,[4.2,-13.96,3.6],[-.0525,-.0811,.0216])
  j.offset(14,[0,5.54,0],[-.0276,.0542,.0024])
  j.offset(21,neutral,[-.0008,.0085,-.163])
  j.offset(10,[1.64,1.76,.66],[.0224,-.0812,.0216])
  j.offset(15,[-1.57,-6.49,.61],[.0558,.0664,.0028])
  j.offset(22,neutral,[.0002,-.0131,-.1712])
}

function aeon(j,s,c,w,h) {
  j.offset(0,[11.58*s,-1.5+3.4*h,-.14-2.6*c],[-.001-.044*c,-.017+.009*h+.021*w,-.04*h])
  j.offset(1,[4.27-10.15*s+1.1*c,12.45-.28*h,4.57+c])
  j.offset(4,[-.07+7.62*s,-24.55-2.14*h,.05+2.65*c],[.0004,.0133-.008*h,.0081+.0081*w])
  j.offset(5,[-3.16,5.89,-2.18],[-.002,0,.0014])
  j.offset(10,[-.16,-.14,-2.63])
  j.offset(14,[-.47,-12.34,3.3])
  j.offset(6,[-.48,-7.51,-6.85])
  j.offset(11,[.82,-1.04,15.32])
  j.offset(15,[-.41,-.76,-8.31])
}

function uef(j,s,c,w,h) {
  j.offset(0,[1.31+13.13*s,.03+.06*w,.25-3.26*c],[-.001-.047*c,-.023+.048*h,.005])
  j.offset(1,[-.82-11.26*s-.5*c,-.94+.31*h+.22*w,-.2+3.66*c],[0,-.008-.002*h,0])
  j.offset(4,[-2.03,0,0],[0,-.0106-.0112*h,0])
  j.offset(5,[.51,-7.2,.56],[0,.0016,0])
  j.offset(10,neutral,[-.0006,-.0012,.0178])
  j.offset(15,[-5,8.94,0],[.0004,0,.0133])
  j.offset(25,neutral,[.0099,.0116,.0002])
  j.offset(6,[4.45,7.06,-2.34],[0,.0016,0])
  j.offset(11,neutral,[.002,0,-.0181])
  j.offset(16,[-5,-4.49,0],[.0015,0,-.0132])
  j.offset(26,neutral,[-.0098,.0103,0])
}

function balance(j,[shoulder,elbow,tip],target,side) {
  const start = j.current(shoulder).p
  const pivot = bend(start,target,j.span(elbow),j.span(tip),[.05*side,-1,0])
  j.aim(shoulder,elbow,start,pivot)
  j.aim(elbow,tip,pivot,target)
  j.offset(tip,neutral)
}

function seraphim(j,s,c,w,h) {
  j.offset(0,neutral)
  j.offset(1,[8*s,0,-.1-4*c],[-.037*c,.119+.055*h,-.146])
  j.offset(3,[.13*s,5.02+2.69*w,.08+2.48*c])
  const [builder,gun] = movement.xsl0001.arms
  balance(j,builder,[.523-.017*c,1.733+.032*h,.597-.011*w],1)
  balance(j,gun,[-.509-.022*c,1.639+.029*h,.942+.01*w],-1)
}

const strides = {
  url0001:{ pose:cybran, transfer:commanderTransfer, width:.164, reach:.625, floor:-.016, lift:[.189,.194], pitch:-1 },
  ual0001:{ pose:aeon, width:.12, reach:.44, lift:[.43,.43], pitch:1 },
  uel0001:{ pose:uef, width:.27, reach:.53, lift:[.33,.41], pitch:1 },
  xsl0001:{ pose:seraphim, width:.29, reach:.74, lift:[.4,.4], pitch:1 },
}

function step(j,path,index,style,s,c) {
  const side = index ? -1 : 1
  const [hip,knee] = path
  const ankle = path.at(-2), marker = path.at(-1)
  const swing = Math.max(0,side*c)
  const lift = style.lift[index]*(1-(1-swing*swing)**3)
  const height = j.rest(ankle)[1]-j.rest(marker)[1]+(style.floor ?? .005)+lift
  const target = [side*style.width,height,j.rest(ankle)[2]+side*style.reach*s]
  if (path.length === 5) {
    hingedLeg(j,path,target,style.pitch)
    j.offset(marker,neutral)
    return
  }

  const start = j.current(hip).p
  const a = j.span(knee), b = j.span(ankle)
  const end = withinReach(start,target,.998*(a+b))
  const pivot = bend(start,end,a,b,[.14*side,0,style.pitch])
  j.aim(hip,knee,start,pivot)
  j.aim(knee,ankle,pivot,end)
  j.place(ankle,j.bind(ankle))
  if (style.pose === uef) j.offset(marker,[0,0,-10],[-.0125,0,side*.006])
}

export function commanderWalk(design,path,frames,duration) {
  const { id,bones } = design
  const { scale,slots,legs,bindings,walk,intervals,hz } = movement[id]
  if (path !== '/units/'+id+'/'+id+'_'+walk+'.sca' || frames !== intervals+1 ||
      duration !== Math.fround(intervals/hz)) throw Error('Invalid commander walk on '+id)
  checkFrames(design,slots)
  const controls = walkControls(design,path,frames,duration,scale)
  const style = strides[id]
  const transfer = id === 'url0001' && hasCommanderTurn(design.edition) ? loadedTurn : style.transfer
  const result = sampleJoints(bones,t => {
    const j = skeleton(bones,scale,controls?.(t))
    const phase = t === 1 ? 0 : t
    const a = (phase-.25)*Math.PI*2
    const s = Math.sin(a), c = Math.cos(a)
    const body = transfer ? transfer(phase*Math.PI*2) : [s,c,Math.sin(2*a),Math.cos(2*a)]
    style.pose(j,...body)
    for (const [i,path] of legs.entries()) step(j,path,i,style,s,c)
    return j.keys
  },!controls)
  if (result.length !== bindings.length || bindings.some((n,i) => result[i].name !== bones[n].name))
    throw Error('Invalid commander bindings on '+id)
  return result
}
