import { readFileSync } from 'node:fs'
import { hasFiringPaths } from '../../spec/inventory/edition.mjs'

const routes = new Map([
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
  bindings ??= layouts()
  return bindings.get(id)
}

export function tacticalLauncher(id,edition) {
  return hasFiringPaths(edition) && routes.has(id) && id.endsWith('b2108')
}
