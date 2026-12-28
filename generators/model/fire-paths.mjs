import { readFileSync } from 'node:fs'
import { hasFiringPaths, hasAirSeaFire, hasBeamOrigins } from '../../spec/inventory/edition.mjs'

const beamOrigins = new Map([
  ['dal0310', [5, [0,1,2,4], {0:'DAL311'}]],
  ['uaa0310', [34, [0,13]]],
  ['uab4201', [7, [0,1,4]]],
  ['ual0202', [13, [0,7,11]]],
  ['ueb4201', [6, [0,1,3,4,5], {4:'Turret_Barrel_B01'}]],
  ['ura0401', [41, [0,7,8,9,10,11,12,19,20,21,22,23,24,33,34,35,36,37,38,39,40], {8:'Back_Turret01',10:'LeftFront_Turret',11:'RightFront_Turret',12:'Front_Turret01'}]],
  ['urb4201', [4, [0,1,3]]],
  ['url0202', [8, [0,1,2,6,7]]],
  ['xes0307', [19, [0,9,10]]],
  ['xsa0402', [12, [0,6,7,8,9,10]]],
  ['xsb2301', [5, [0,1,3,4]]],
  ['xsb4201', [5, [0,1,2,4], {0:'xsb4202'}]],
  ['xsl0203', [7, [0,1,2,6]]],
  ['xss0202', [15, [0,1,2,3,4,5,6,7,10,11,12,13,14]]],
])

const airSea = new Map([
  ['uaa0102', [5, [0,1,2]]],
  ['uaa0103', [6, [0]]],
  ['uas0102', [6, [0,1,2,5]]],
  ['uea0103', [4, [0,3]]],
  ['ueb2204', [8, [0,1,3,4,5,6,7]]],
  ['ues0203', [13, [0,2,3,4,5,12]]],
  ['ura0102', [4, [0,1,3]]],
  ['ura0103', [11, [0,2,3,4,6,7,8]]],
  ['urs0103', [16, [0,1,2,6,7,8,12,13,14,15]]],
  ['urs0203', [7, [0,1,2,4,5,6]]],
  ['xra0105', [2, [0,1]]],
  ['xsa0102', [4, [0,2]]],
  ['xsa0103', [4, [0,2]]],
  ['xsl0103', [5, [0,1,2,4]]],
  ['xsl0201', [8, [0,1,2,7]]],
  ['xss0103', [13, [0,1,2,3,4,8,9,10,11,12]]],
])

const routes = new Map([
  ...beamOrigins,
  ...airSea,
  ['uab2108', [9, [0,1,6], {1:'Slider'}]],
  ['ueb2108', [8, [0,3]]],
  ['urb2108', [15, [0,9,10,11,12]]],
  ['xsb2108', [9, [0,8], {0:'xsb2108'}]],
  ['ueb2301', [7, [0,1,2,3,4,5,6]]],
  ['ueb2304', [10, [0,1,3,4,5,6,7,8,9]]],
  ['ual0101', [5, [0,1,2,4], {2:'Turret_Barrel'}]],
  ['ual0103', [7, [0,1,2,4], {1:'Turret'}]],
  ['ual0201', [7, [0,1,2]]],
])

function decode(value) {
  if (!/^[0-9a-f]{8}$/.test(value)) throw Error('Invalid firing control word')
  const v = Buffer.from(value,'hex').readFloatBE()
  if (!Number.isFinite(v)) throw Error('Nonfinite firing control')
  return v
}

function layouts() {
  const file = new URL('../../spec/v2/weapons/controls.tsv',import.meta.url)
  const lines = readFileSync(file,'utf8').trimEnd().split(/\r?\n/).slice(1)
  const rows = new Map()
  for (const line of lines) {
    const [model,slot,parent,selector,scale,world,local] = line.split('\t')
    const id = model.split('/')[2]
    if (!routes.has(id)) continue
    const key = id+'/'+slot
    if (rows.has(key) || model !== '/units/'+id+'/'+id+'_lod0.scm') throw Error('Invalid firing path '+key)
    const xyz = local.split(' ').map(decode)
    const pose = world.split(' ').map(decode)
    const factor = decode(scale)
    if (xyz.length!==3 || pose.length!==7 || factor<=0 ||
        !xyz.every((x,i)=>Object.is(Math.fround(x*factor),pose[i])))
      throw Error('Invalid firing scale '+key)
    rows.set(key,{parent:Number(parent),selector,xyz,rotation:pose.slice(3)})
  }
  const out = new Map()
  for (const [id,[count,slots,names = {}]] of routes) {
    const parents = [-1,...Array(count-1).fill(0)]
    const values = slots.map(i => {
      const {parent,selector,xyz,rotation} = rows.get(id+'/'+i)
      const name = names[i] ?? (i===0 ? id.toUpperCase() : selector)
      if (i>=count || name==='-' || (selector!=='-' && selector!==name))
        throw Error('Invalid firing selector '+id+'/'+i)
      parents[i] = parent
      return [i,parent,name,xyz,rotation]
    })
    out.set(id,[set=>values.forEach(row=>set(...row)),parents])
  }
  return out
}

let bindings
export function firingPath(id,edition) {
  if (!hasFiringPaths(edition) || !routes.has(id)) return
  if (airSea.has(id) && !hasAirSeaFire(edition)) return
  if (beamOrigins.has(id) && !hasBeamOrigins(edition)) return
  if (id==='uaa0310' || id==='xes0307') return
  bindings ??= layouts()
  return bindings.get(id)
}

export function alignLaunchSlots(id,edition,frames) {
  if (!hasBeamOrigins(edition) || (id!=='uaa0310' && id!=='xes0307')) return
  bindings ??= layouts()
  const [configure] = bindings.get(id)
  configure((slot,parent,name,local,rotation)=>{
    if (slot===0) return
    const current = frames.get(slot)
    if (current && (current.name!==name || current.parent!==parent))
      throw Error('Unexpected firing slot '+id+'/'+slot)
    frames.set(slot,{name,parent,local:local.slice(),rotation:rotation.slice()})
  })
}

export function tacticalLauncher(id,edition) {
  return hasFiringPaths(edition) && routes.has(id) && id.endsWith('b2108')
}
