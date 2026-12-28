import { hasSupportArms, hasSupportBalance, hasWalkingWeapons } from '../../spec/inventory/edition.mjs'
import { add, inverse, rotate, sub } from './joints.mjs'
import { walkControls } from './walk-controls.mjs'
import { sixLegged } from './assault-walk.mjs'
import { commanderTransfer } from './commanders.mjs'
import { walkRig } from './mounts.mjs'
import { controlFrames, pitch, product } from './frames.mjs'

const radians = Math.PI/180

function adjust(joint,scale,[x,y,z,lean = 0,yaw = 0,roll = 0]) {
  const [a,b,c] = joint.local
  const turn = yaw * radians/2
  const bank = roll * radians/2
  const q = product(joint.rotation,[Math.cos(turn),0,Math.sin(turn),0])
  const r = product(q,pitch(lean*radians))
  return [a+x/scale,b+y/scale,c+z/scale,...product(r,[Math.cos(bank),0,0,Math.sin(bank)])]
}

function head(a) {
  const s = Math.cos(a+Math.PI/4)
  const u = Math.sin(a+Math.PI/4)
  const h = Math.cos(2*a-Math.PI/4)
  return [
    [-.028+.25*s,-.33-.19*h-.016*s,.593,1+3*h,4*u,-3*s],
    [0,0,0,-2*h,-3*u,2*s],
    [0,0,0,-h],
  ]
}

function commander(a) {
  const [u,s,,h] = commanderTransfer(a)
  return [
    [-.046*s,-.272-.043*h,.03-.022*h,1.8+3.5*h,7*u,3.5*s],
    [0,-.00485,.00887,20.4+.5*h,-5*u,-1.5*s],
    [.0005,-.0589,-.013],
  ]
}

function engineer(a) {
  const h = Math.cos(2*a)
  return [
    [.044+.036*Math.sin(a),-.048-.023*h,.322+.032*h],
    [0,0,0,2.65+2.9*h,5*Math.cos(a)],
  ]
}

function balance(controls,joint,scale,a,slot,drive) {
  const load = Math.cos(2*a)
  if (slot === 0) {
    const travel = Math.cos(2*a-3*Math.PI/8)
    return adjust(joint,scale,[
      .04466+.036*Math.sin(a),-.04488-.02396*load,.32276+.03384*travel,
    ])
  }
  const torso = controls.get(3)
  const socket = controls.get(19).local
  const lean = pitch((5.74-1.35*Math.cos(2*a-Math.PI/4))*radians)
  const yaw = 5*Math.cos(a-Math.PI/16)
  const upper = adjust(torso,scale,[0,0,0,2.52+2.97*load,yaw])
  const target = product(lean,upper.slice(3))
  const stable = adjust(torso,scale,engineer(a)[1]).slice(3)
  if (slot === 3) {
    const center = add(rotate(lean,torso.local),rotate(target,socket))
    return [...sub(center,rotate(stable,socket)),...stable]
  }
  const delta = product(inverse(stable),target)
  const limb = adjust(joint,scale,drive)
  const point = add(socket,rotate(delta,sub(limb.slice(0,3),socket)))
  return [...point,...product(delta,limb.slice(3))]
}

function light(a) {
  const h = Math.cos(2*a)
  return [[.00147+.00677*Math.sin(a),.0233+.03426*h,.1146+.02953*Math.sin(2*a),7.14+1.18*h,.44*Math.sin(a)]]
}

function pulse(a) {
  const s = Math.sin(a)
  return [[-.00011+.0201*s,-.00763+.00987*Math.cos(2*a),-.01+.00705*Math.sin(2*a),0,2.85*s]]
}

function twin(a) {
  const s = Math.sin(a)
  return [
    [-.00021+.00872*s,.00765+.02259*Math.cos(2*a),-.02835+.02955*Math.sin(2*a),-2.61],
    [.0042,.016,-.013,9.11+8.8*s,3.2+3.1*s],
    [.0069,.0012,.005,-15.98,2.55,.93],
    [-.0069,-.0012,-.005,-15.79,.69,-.15],
  ]
}

function paired(a) {
  const s = Math.sin(a)
  const h = Math.cos(2*a)
  return [
    [0,-.01223+.00778*h,.02555,.92+.97*h,1.77+.19*s,.41+1.26*s],
    [0,0,0,-8.87+.32*h,-.27+5.42*s,-1.66-.22*s],
  ]
}

function scout(a) {
  const b = Math.sin(2*a)
  return [
    [0,.03895+.01988*Math.cos(2*a),.08177+.01046*b,17.55+4.84*b],
    [0,0,0,-14.72-5.64*b,.59,-.27],
  ]
}

function reacton(a) {
  const s = Math.sin(a)
  const h = Math.cos(2*a)
  return [
    [.042*s,-.040+.034*h,-.013+.045*Math.sin(2*a),-.61+1.53*h,-5.38*s,2.41*s],
    [0,0,0,4.4-1.8*h,-2.9+5.3*s,.3-.8*s],
    [0,0,0,-.44,4.6,-.58],
    [0,0,0,.96,1.84,.63],
    [0,0,0,-.08,.06,.02],
    [0,0,0,.33],
    [0,0,0,-.90],
  ]
}

function plasma(a) {
  return [
    ...engineer(a),
    [0,0,0,7.46,-23.30,2.26],
    [0,0,0,-21.91,21.32,2.28],
    [0,0,0,-.11,-5*Math.cos(a),-2.5*Math.sin(a)],
    [0,0,0,-7.55,-.06,-.07],
    [0,0,0,4.87,.01,.01],
    [0,0,0,-8.05,.26,-.01],
    [-.0009,-.0036,-.0004,5,-.01],
    [-.031,.025,-.018],
  ]
}

function disintegrator(a) {
  const s = Math.sin(a)
  const h = Math.cos(2*a)
  return [
    [0,-.129+.036*h,-.148+.011*Math.sin(2*a),16.48+1.91*h,-.25-1.41*s,.02+.11*s],
    [0,0,0,8.09,12.49,-1.67],
    [0,.0092,-.0197,-19.02,-3.50,-.68],
    [0,0,0,-.85,-.07,.28],
    [0,0,0,-2.50,-.33,.99],
    [0,0,0,-21.28,-.04,1.30],
    [-.00003,-.00374,-.00392,2.42,1.21,.11],
  ]
}

function chronatron(a) {
  const s = Math.sin(a)
  const h = Math.cos(2*a)
  return [
    [0,-.046+.062*h,.013+.035*Math.sin(2*a),-3.5+3.5*h,-2.3*s,-.2+4*s],
    [0,0,.017,.5-.4*h,10.2*s,-.1-4.2*s],
    [0,0,0,-3.4+2.5*s,-7.9*s,1.1*s],
    [0,0,0,4-2.5*s,.1-8*s,-.6*s],
    [0,.044-.012*h,0,2-3*h,.5+.1*s,.3-.2*s],
  ]
}

const supportWalks = new Map([
  ['/units/ual0301/ual0301_awalk01.sca', [reacton,.13,21,2,6,true,
    [[0,-1],[3,0],[6,3],[7,3],[12,7],[13,11],[14,12]]]],
  ['/units/uel0301/uel0301_awalk01.sca', [plasma,.17,31,3,6,true,
    [[0,-1],[3,0],[6,3],[7,3],[9,3],[13,6],[14,7],[15,13],[16,14],[17,15]]]],
  ['/units/url0301/url0301_awalk01.sca', [disintegrator,.13,37,3.6,6,true,
    [[0,-1],[11,3],[12,3],[17,11],[25,17],[27,25],[29,27]]]],
  ['/units/xsl0301/xsl0301_awalk01.sca', [chronatron,.05,31,1,6,true,
    [[1,0],[2,1],[5,2],[6,2],[7,2]]]],
])

const walks = new Map([
  ['/units/ual0401/ual0401_awalk.sca', [head,.1,101,10/3,6,true,[[0,-1],[2,0],[5,2]]]],
  ['/units/url0001/url0001_awalk02.sca', [commander,.16,21,2,6,true,[[0,-1],[2,0],[7,2]]]],
  ['/units/uel0301/uel0301_awalk01.sca', [engineer,.17,31,3,6,true,[[0,-1],[3,0]]]],
  ['/units/url0402/url0402_a001.sca', [sixLegged,.0725,135,134/30,18,false,[[0,-1],[1,0]]]],
])

const weapons = new Map([
  ['/units/ual0106/ual0106_awalk01.sca', [light,.08,11,1,6,false,[[0,-1]]]],
  ['/units/uel0106/uel0106_awalk01.sca', [twin,.0625,66,65/30,6,true,[[0,-1],[1,0],[5,1],[6,1]]]],
  ['/units/url0106/url0106_awalk01.sca', [pulse,.015,31,3,4,false,[[0,-1]]]],
  ['/units/url0107/url0107_a001.sca', [paired,.1475,21,2,6,true,[[0,-1],[5,0]]]],
  ['/units/xsl0101/xsl0101_awalk01.sca', [scout,.064,31,1,6,false,[[1,0],[4,1]]]],
])

export function walkingSupports(path,frames,duration,motion,edition,design) {
  const support = hasSupportArms(edition) ? supportWalks.get(path) : undefined
  const walk = support ?? walks.get(path) ?? (hasWalkingWeapons(edition) && weapons.get(path))
  if (!walk) return motion
  const [pose,scale,count,seconds,legCount,torso,slots] = walk
  if (frames !== count || Math.fround(seconds) !== duration) throw Error('Unexpected walk timing on '+path)
  const id = path.split('/')[2]
  const controls = controlFrames(id,edition)
  const legs = torso ? motion.slice(0,-1) : motion
  const names = new Set(legs.map(track => track.name))
  if (legs.length !== legCount || names.size !== legs.length ||
    (torso && motion.at(-1)?.name !== 'Torso')) throw Error('Unexpected leg tracks on '+path)
  if (support) {
    const { legs:chains,other } = walkRig(id,edition)
    const bindings = chains.flatMap(([hip,knee,foot,shoe = foot]) => [hip,knee,shoe])
    if (bindings.some((slot,i) => legs[i].name !== (other[slot] ?? 'Lug'+slot)))
      throw Error('Unexpected leg tracks on '+path)
  }
  const measured = design && walkControls(design,path,frames,duration,scale)
  const balanced = id === 'uel0301' && hasSupportBalance(edition)
  const body = slots.map(([slot,parent],i) => {
    const joint = controls.get(slot)
    if (!joint || joint.parent !== parent || names.has(joint.name))
      throw Error('Unexpected walk joint on '+path)
    names.add(joint.name)
    return {
      name:joint.name,
      sample(t) {
        const key = measured?.(t).get(slot)
        if (key) return key.slice()
        const angle = t === 1 ? 0 : t * 2 * Math.PI
        const drive = pose(angle)[i]
        if (balanced && (slot === 0 || slot === 3 || parent === 3))
          return balance(controls,joint,scale,angle,slot,drive)
        return adjust(joint,scale,drive)
      },
    }
  })
  if (measured) {
    for (const slot of measured(0).keys()) {
      const {name} = design.bones[slot]
      if (names.has(name)) continue
      body.push({name,sample:t => measured(t).get(slot).slice()})
    }
  }
  return legs.concat(body)
}
