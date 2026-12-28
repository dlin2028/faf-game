import { controlFrames } from './frames.mjs'
import limits from '../../spec/inventory/firing-constraints.json' with { type: 'json' }

const f = Math.fround
const e = 2 ** -22
const u = 2 ** -20

function nearestEven(n) {
  return Math.abs(n % 1) === .5 ? 2*Math.round(n/2) : Math.round(n)
}

export function projectTurret(tracks,controls) {
  const s = .820843
  const heights = new Map()
  let w = 1, x = 0, z = 0
  for (const index of [0,5,17,25,57]) {
    const { name } = controls.get(index)
    const track = tracks.find(t => t.name === name)
    const [,y,dz,a,b,c,d] = track.sample(1).map(f)
    if (c || d) throw Error('Expected an axial carrier rotation')
    const p = z
    const rise = f(y*f(2*w*x))
    const reach = f(dz*f(1-f(2*x*x)))
    z = f(p+f(rise+reach))
    const oldW = w
    w = f(f(w*a)-f(x*b))
    x = f(f(x*a)+f(oldW*b))
    if (index === 0) continue
    const end = z
    const seat = nearestEven((y/u-s*end)/2)+nearestEven(s*p/2)
    const height = index === 5
      ? travel => y-.8*u*travel
      : travel => u*(2*(seat-nearestEven(s*(p+travel)/2))+s*(end+travel))
    if (f(height(0)) !== y) throw Error('Projection moved settled turret')
    heights.set(name,height)
  }
  return tracks.map(track => {
    const height = heights.get(track.name)
    if (!height) return track
    return {
      name: track.name,
      sample(t) {
        const travel = 22842846*u*Math.max(0,1-2*t)
        return track.sample(t).with(1,height(travel))
      },
    }
  })
}

export function deployGunship(frames) {
  if (frames !== 41) throw RangeError('Unexpected gunship opening length')
  const { across, aft, forward } = limits.xea0306.extension
  const slides = new Map([
    [4,[0,across[0],9.61350560,19,40]], [5,[0,across[1],-9.61360691,19,40]],
    [6,[2,aft,-4.69348707,19,34]], [9,[2,aft,-4.69348707,19,34]],
    [8,[2,forward,7.15703201,10,31]], [19,[2,forward,7.15817642,10,31]],
  ])
  return Array.from(controlFrames('xea0306'), ([index,{ name,local,rotation }]) => {
    if (!slides.has(index)) return { name,sample: () => [...local,...rotation] }
    const [axis,distance,speed,change,end] = slides.get(index)
    const remaining = distance-speed*change/30
    return {
      name,
      sample(t) {
        const i = Math.round(t*(frames-1))
        const offset = i <= change ? distance-speed*i/30 : remaining*Math.max(0,end-i)/(end-change)
        return [...local.with(axis,local[axis]-offset),...rotation]
      },
    }
  })
}

export function scoutDescent(frames) {
  if (frames !== 1201) throw RangeError('Unexpected scout descent')
  const span = 20, crossing = 1.65
  return [{
    name: 'UES0103',
    sample(fraction) {
      const t = Math.round(fraction*(frames-1))/60
      const remaining = span-t
      const descent = (8.177/.09)*t*(crossing-t)/(span*(span-crossing))
      const y = descent/(1+.43*remaining/(1+.1*remaining))
      return [0,y,0,0,1,0,0]
    },
  }]
}

export function surfaceGun({ id,bones },frames) {
  if (id !== 'xss0203' || frames !== 51) throw RangeError('Unexpected surfacing action')
  const [root,yaw,rack] = bones
  const [w,x] = root.rotation
  const tilt = f(-f(2*w*x)*yaw.local[2])
  const base = yaw.local[1]-1.3646687269210815-e/20
  const lift = t => f(base+1.4362114667892456*t*t*(3-2*t))
  return [0,1,2,3,4,5,6,8].map(index => {
    const { name,local:[a,b,c],rotation } = bones[index]
    return {
      name,
      sample(t) {
        if (index === 0) return [0,0,0,...rotation]
        if (index === 1) return [a,lift(t),c,...rotation]
        if (index === 2) {
          const y = lift(t)
          const top = f(rack.local[1]+f(y+f(tilt-e/4)))
          return [a,f(top-f(y+tilt)),c-792948*e,1,0,0,0]
        }
        if (index === 8) return [a,b+e,c+792948*e,...rotation]
        return [a,index === 4 ? b-e/64 : b,c,...rotation]
      },
    }
  })
}

export function launcherAction({ id,bones },frames,reload) {
  const mount = bones[4]
  if (id !== 'xel0306' || mount.name !== 'B05_Launcher' || frames !== (reload ? 106 : 46))
    throw RangeError('Unexpected launcher action')
  return [{
    name: mount.name,
    sample(t) {
      if (reload) return [...mount.local,...mount.rotation]
      const half = -Math.PI/9 * t*t*(3-2*t)
      return [...mount.local,Math.cos(half),Math.sin(half),0,0]
    },
  }]
}

export function submarineCannon({ id,bones },frames) {
  if (id !== 'xss0304' || frames !== 16) throw RangeError('Unexpected submarine deployment')
  const height = f(.049475937/.04)
  const slide = f(.09492434/.04)
  return [0,1,2,3,4,6,7,8,11,12,13,14].map(index => {
    const { name, local, rotation } = bones[index]
    return {
      name,
      sample(t) {
        const u = t*t*(3-2*t)
        const point = local.slice()
        if (index === 3) point[1] += (height-point[1])*u
        if (index === 4) point[0] += (slide-point[0])*u
        return [...point,...rotation]
      },
    }
  })
}
