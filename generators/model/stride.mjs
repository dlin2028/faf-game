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
  const s = Math.cos(a-Math.PI/4)
  const u = Math.sin(a-Math.PI/4)
  const h = Math.cos(2*a+Math.PI/4)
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

function sixLegged(a) {
  const s = Math.cos(a)
  const h = Math.cos(3*a)
  return [
    [.012+.0147173258*s,.017+.006*s-.0026876376*h,.041-.0414512354*h,.32-.22*s-.16*h,0,-.19-.5*s-.18*Math.cos(2*a)],
    [0,0,0,-.0001,.0148,.0191],
  ]
}

const walks = new Map([
  ['/units/ual0401/ual0401_awalk.sca', [head,.1,101,10/3,[0,2,5]]],
  ['/units/url0001/url0001_awalk02.sca', [commander,.16,21,2,[0,2,7]]],
  ['/units/uel0301/uel0301_awalk01.sca', [engineer,.17,31,3,[0,3]]],
  ['/units/url0402/url0402_a001.sca', [sixLegged,.0725,135,134/30,[0,1]]],
])

export function walkingSupports(path,frames,duration,motion,edition) {
  const walk = walks.get(path)
  if (!walk) return motion
  const [pose,scale,count,seconds,slots] = walk
  if (frames !== count || Math.fround(seconds) !== duration) throw Error('Unexpected walk timing on '+path)
  const id = path.split('/')[2]
  const controls = controlFrames(id,edition)
  const legs = pose === sixLegged ? motion : motion.slice(0,-1)
  const names = new Set(legs.map(track => track.name))
  if (legs.length !== (pose === sixLegged ? 18 : 6) || names.size !== legs.length ||
    (pose !== sixLegged && motion.at(-1)?.name !== 'Torso')) throw Error('Unexpected leg tracks on '+path)
  const body = slots.map((slot,i) => {
    const joint = controls.get(slot)
    if (!joint || joint.parent !== (slots[i-1] ?? -1) || names.has(joint.name))
      throw Error('Unexpected walk joint on '+path)
    names.add(joint.name)
    return {
      name:joint.name,
      sample(t) {
        const angle = t === 1 ? 0 : t * 2 * Math.PI
        return adjust(joint,scale,pose(angle)[i])
      },
    }
  })
  return legs.concat(body)
}
