import { hasWalkingWeapons } from '../../spec/inventory/edition.mjs'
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

export function walkingSupports(path,frames,duration,motion,edition) {
  const walk = walks.get(path) ?? (hasWalkingWeapons(edition) && weapons.get(path))
  if (!walk) return motion
  const [pose,scale,count,seconds,legCount,torso,slots] = walk
  if (frames !== count || Math.fround(seconds) !== duration) throw Error('Unexpected walk timing on '+path)
  const id = path.split('/')[2]
  const controls = controlFrames(id,edition)
  const legs = torso ? motion.slice(0,-1) : motion
  const names = new Set(legs.map(track => track.name))
  if (legs.length !== legCount || names.size !== legs.length ||
    (torso && motion.at(-1)?.name !== 'Torso')) throw Error('Unexpected leg tracks on '+path)
  const body = slots.map(([slot,parent],i) => {
    const joint = controls.get(slot)
    if (!joint || joint.parent !== parent || names.has(joint.name))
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
