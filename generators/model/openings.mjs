import { hasGroundGuns, hasBatteries, hasExtendedWalk } from '../../spec/inventory/edition.mjs'
import { walkControls } from './walk-controls.mjs'
import batteries from '../../spec/inventory/air-defense.json' with { type:'json' }
import artillery from '../../spec/inventory/ground-batteries.json' with { type:'json' }
import factories from '../../spec/inventory/attachment-constraints.json' with { type: 'json' }
import docking from '../../spec/inventory/docking-constraints.json' with { type: 'json' }
import firing from '../../spec/inventory/firing-constraints.json' with { type: 'json' }
import { controlFrames, pitch, product } from './frames.mjs'
import { cradleTravel } from './defense.mjs'
import { projectTurret } from './deployment.mjs'

const ease = t => t*t*(3-2*t)
const fixed = (name, pose) => ({ name, sample: () => pose })
const hinge = (name, angle) => ({ name, sample: t => [0,0,0,...pitch(angle*ease(t))] })

function factory({ held }, name, base, angle) {
  return [
    ...Object.entries(held).map(([label, pose]) => fixed(label, pose)),
    {
      name,
      sample(t) {
        const turn = pitch(angle*t*t*(3-2*t))
        return [...base.slice(0,3), ...product(base.slice(3), turn)]
      },
    },
  ]
}

function anchor(frames, index, offset) {
  const { name, local, rotation } = frames.get(index)
  return fixed(name, [...(offset ?? local), ...rotation])
}

function platform(high) {
  const frames = controlFrames(high ? 'xeb0204' : 'xeb0104')
  const { openLow, openTower } = docking.platform
  return [
    anchor(frames, 0),
    anchor(frames, 1, high ? undefined : openLow),
    anchor(frames, 2, high ? undefined : openTower),
    hinge('B03_Door', .24),
    hinge('B02_Door', -.24),
  ]
}

function satellite() {
  const frames = controlFrames('xea0002')
  return [
    ...[0,1,7,11,17].map(i => anchor(frames, i)),
    ...[1,2,3,4].map(i => hinge('Shell0'+i, i%2 ? .18 : -.18)),
  ]
}

function lift() {
  const { support, top, socket, correction } = docking.lift
  const [x,y,z] = support.map(Math.fround)
  const travel = Math.fround(top) - y
  const [w,r] = docking.down
  const interval = Math.fround(1/50)
  return [
    fixed('XEB2402', [0,0,0,...docking.level]),
    {
      name: 'B03',
      sample(t) {
        const u = Math.round(t*50) * interval
        return [x, y + travel*ease(u), z, ...docking.down]
      },
    },
    fixed('Attachpoint01', [...socket, w,-r, ...correction]),
  ]
}

export function heldOrigin(id, frames, edition) {
  if (frames !== ({ uea0107: 56, uel0105: 51, ual0105: 51 })[id]) throw RangeError('Unexpected opening length')
  return anchor(controlFrames(id,edition), 0)
}

export function unfold(frames) {
  if (frames !== 41) throw RangeError('Unexpected gunship opening length')
  const controls = controlFrames('xea0306')
  const { across, aft, forward } = firing.xea0306.extension
  const remaining = t => 1 - ease(Math.max(0, Math.min(1,t)))
  const slide = (slot, width, reach = 0) => {
    const { name, local: [x,y,z], rotation } = controls.get(slot)
    return {
      name,
      sample(t) {
        const u = reach < 0 ? (t-.35)/.5 : (t-.225)/.55
        return [x - width*remaining(2*t), y, z - reach*remaining(u), ...rotation]
      },
    }
  }
  const moving = new Map([
    [4,slide(4,across[0])], [5,slide(5,across[1])],
    [6,slide(6,0,aft)], [9,slide(9,0,aft)],
    [8,slide(8,0,forward)], [19,slide(19,0,forward)],
  ])
  return Array.from(controls.keys(), slot => moving.get(slot) ?? anchor(controls, slot))
}

const u = 2 ** -20
const openingOffset = new Map([
  [7,-4], [8,-4], [13,-.8125], [14,-.8125], [15,-1], [16,-1], [17,-.8125], [25,.25],
  [47,.1796875], [48,.1796875], [49,.1806640625], [50,.1806640625],
  [51,.0546875], [52,.0546875], [53,.1806640625], [54,.1806640625],
  [55,.1806640625], [56,.1806640625],
])

function travel(slot,t) {
  if (slot === 5) return 21.78463554*Math.max(0,1-t)
  if (slot !== 3) return 0
  const distance = 40.49657726, speed = distance/2, a = 12.59055
  if (t <= 1) return distance-speed*t-a*t*(1-t/2)
  const h = t-1
  return (1-h)**2*((distance-a)*(1+2*h)/2-speed*h)
}

export function lightCarrierAction(action,frames,project = false) {
  const count = { aopen:61, aland:146, atakeoff:141 }[action]
  if (count !== frames) throw RangeError('Unexpected carrier action')
  const controls = controlFrames('ura0104')
  const start = controls.get(0).local
  const root = anchor(controls,0,start.with(1,start[1]-230188*u))
  if (action !== 'aopen') {
    const { name,local } = controls.get(6)
    return [root,fixed(name,[...local.with(1,local[1]+10*u),1,0,0,0])]
  }
  const tracks = [root]
  for (const [slot,{ name,local:[x,y,z],rotation }] of controls) {
    if (!((slot >= 3 && slot <= 17) || slot === 25 || (slot >= 41 && slot <= 57))) continue
    const delta = (openingOffset.get(slot) ?? 0)*u
    tracks.push({ name, sample: t => [x,y,z+delta+travel(slot,2*t),...rotation] })
  }
  return project ? projectTurret(tracks,controls) : tracks
}

const land = factories.landFactory
const sea = factories.seaFactory
const openings = new Map([
  ['/units/uel0401/uel0401_aactivate.sca', [432, () => factory(land,'Bay_Cover',land.cover,.28)]],
  ['/units/ues0401/ues0401_aopen.sca', [91, () => factory(sea,'B01',sea.front,.16)]],
  ['/units/ues0401/ues0401_aopen02.sca', [93, () => factory(sea,'Back_Panel',sea.rear,-.16)]],
  ['/units/xeb0104/xeb0104_aopen.sca', [61, () => platform(false)]],
  ['/units/xeb0204/xeb0204_aopen.sca', [61, () => platform(true)]],
  ['/units/xea0002/xea0002_aopen01.sca', [191, satellite]],
  ['/units/xeb2402/xeb2402_aopen01.sca', [51, lift]],
])

function openBattery(edition) {
  const controls = controlFrames('uab2304',edition)
  function arm(index) {
    const { begin, rise, travel, pitch:degrees } = cradleTravel.get(index)
    const { name, local:[x,y,z], rotation } = controls.get(index)
    return {
      name,
      sample(t) {
        const u = ease(Math.min(1,Math.max(0,(t-begin)/.75)))
        const turn = pitch(degrees*u*Math.PI/180)
        return [x,y+rise*u,z+travel*u,...product(rotation,turn)]
      },
    }
  }
  return [
    anchor(controls,0),
    anchor(controls,1),
    arm(8),
    arm(9),
    anchor(controls,13),
    anchor(controls,14),
  ]
}

const hinges = new Map([
  ['uab2301',[51,.2,[
    [3,.137754,1.129778,0],
    [7,0,0,-120],
    [9,0,0,115],
    [12,0,.735296,0,.6],
  ]]],
  ['uab2303',[71,1/7,[
    [4,.2,1.5,10],
    [5,0,0,-130],
    [6,-.013397,-.223205,110],
    [7,0,.6557,0],
  ]]],
])

function openCannon(id,frames,duration,edition) {
  const [count,delay,links] = hinges.get(id)
  if (frames !== count || duration !== Math.fround((count-1)/30))
    throw RangeError('Unexpected cannon opening duration')
  const moves = new Map(links.map(([slot,...move]) => [slot,move]))
  return [...controlFrames(id,edition)].map(([slot,{name,local,rotation}]) => {
    const [x,y,z] = local
    if (id === 'uab2303' && slot === 0) return fixed(name,[x,y,z-.1,...rotation])
    if (!moves.has(slot)) return fixed(name,[...local,...rotation])
    const [rise,travel,tilt,start=delay] = moves.get(slot)
    return {
      name,
      sample(t) {
        const u = ease(Math.max(0,(t-start)/(1-start)))
        const q = tilt ? product(rotation,pitch(tilt*u*Math.PI/180)) : rotation
        return [x,y+rise*u,z+travel*u,...q]
      },
    }
  })
}

function extendTelescope(frames,duration,edition) {
  if (frames !== 111 || duration !== Math.fround(110/30))
    throw RangeError('Unexpected telescope duration')
  const controls = controlFrames('ueb2401',edition)
  function hold(slot,correction) {
    const { name, local, rotation } = controls.get(slot)
    return fixed(name,[...local,...rotation].map((n,k) => n+correction[k]))
  }
  function slide(slot,start,span,level,min,max) {
    const { name, local:[x,y,z], rotation } = controls.get(slot)
    return {
      name,
      sample(t) {
        const u = ease(Math.max(0,Math.min(1,(t-start)/span)))
        return [x,y+level,z+min+(max-min)*u,...rotation]
      },
    }
  }
  return [
    hold(0,[0,0,0,0,2.468905080377226e-8,0,0]),
    hold(1,[-6.211126901689568e-8,0,-.0000133514404296875,0,-2.384185791015625e-7,0,0]),
    hold(2,[-1.2803866411559284e-8,.00019550323486328125,.0000019073486328125,0,0,0,0]),
    slide(4,0,.64,-.0000219,.0000458,54.0739594),
    slide(5,.45,.55,.000002,-.0000162,44.4457073),
    hold(10,[0,-.0000144,-.0000628,0,0,0,0]),
  ]
}

function measuredOpening(id,path,frames,edition,duration) {
  const {scale} = batteries[id] ?? artillery[id]
  const bones = []
  for (const [slot,bone] of controlFrames(id,edition)) bones[slot] = bone
  const model = '/units/'+id+'/'+id+'_lod0.scm'
  const pose = walkControls({id,path:model,edition,bones},path,frames,duration,scale)
  return bones.flatMap(({name},slot) => {
    if (!pose(0).has(slot)) throw Error('Missing opening contribution on '+id)
    return [{name,sample:t => pose(t).get(slot).slice()}]
  })
}

export function attachmentMotion(path, frames, edition, duration) {
  if (hasExtendedWalk(edition)) {
    const id = path.split('/')[2]
    if ((hinges.has(id) || id === 'uab2304') && path === '/units/'+id+'/'+id+'_aopen.sca')
      return measuredOpening(id,path,frames,edition,duration)
  }
  if (hasBatteries(edition) && path === '/units/ueb2401/ueb2401_aopen.sca')
    return extendTelescope(frames,duration,edition)
  if (hasBatteries(edition)) {
    const id = path.split('/')[2]
    if (hinges.has(id) && path === '/units/'+id+'/'+id+'_aopen.sca')
      return openCannon(id,frames,duration,edition)
  }
  if (hasGroundGuns(edition) && path === '/units/uab2304/uab2304_aopen.sca') {
    if (frames !== 81 || duration !== Math.fround(80/30)) throw RangeError('Unexpected anti-air opening duration')
    return openBattery(edition)
  }
  const opening = openings.get(path)
  if (!opening) return
  if (frames !== opening[0]) throw RangeError('Unexpected opening duration on ' + path)
  return opening[1]()
}
