import { pitch, product } from './frames.mjs'

const opening = new Map([
  [4,[70,0,.8]],
  [5,[-80,0,.75]],
  [6,[105,.32,1]],
])

function ease(t) {
  const u = Math.min(1,Math.max(0,t))
  return u*u*(3-2*u)
}

function offset(bone,build) {
  const point = bone.local.slice()
  if (bone.i === 0) point[1] = 0
  if (bone.i === 4) {
    point[0] -= .01875508058583364
    if (build) point[1] -= .00048661231994628906
    point[2] += build ? .00017571449279785156 : .00000035762786865234375
  }
  if (bone.i === 5) {
    point[0] += .04443639516830444
    point[1] += build ? .000486799 : .000000476837158203125
    point[2] += build ? -.000175214 : .0000002384185791015625
  }
  return point.map(Math.fround)
}

export function engineerAction({ id,bones },path,frames,duration,covers) {
  const build = path === '/units/uel0208/uel0208_aopen.sca'
  if (id !== 'uel0208' || (!build && path !== '/units/uel0208/uel0208_awheels.sca') ||
      frames !== (build ? 61 : 51) || duration !== Math.fround((frames-1)/30))
    throw Error('Invalid engineer action')
  if (covers.length !== 2 || covers[0].name !== 'Lug1' || covers[1].name !== 'Lug3')
    throw Error('Invalid engineer covers')
  const active = [0,2,4,5,6].map(i => {
    const b = bones[i]
    const point = offset(b,build)
    const hinge = build && opening.get(i)
    return {
      name:b.name,
      sample(t) {
        if (!build && i === 0) return [point[0],point[1]-1.5*ease(t),point[2],...b.rotation]
        if (!hinge) return [...point,...b.rotation]
        const [degrees,start,end] = hinge
        const angle = degrees*Math.PI/180*(1-ease((t-start)/(end-start)))
        return [...point,...product(b.rotation,pitch(angle))]
      },
    }
  })
  return [active[0],...covers,...active.slice(1)]
}
