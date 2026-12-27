import factories from '../../spec/inventory/attachment-constraints.json' with { type: 'json' }
import docking from '../../spec/inventory/docking-constraints.json' with { type: 'json' }
import { controlFrames, pitch, product } from './frames.mjs'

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

export function attachmentMotion(path, frames) {
  const opening = openings.get(path)
  if (!opening) return
  if (frames !== opening[0]) throw RangeError('Unexpected opening duration on ' + path)
  return opening[1]()
}
