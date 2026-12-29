import { readFileSync } from 'node:fs'
import { hasImpactFrames } from '../../spec/inventory/edition.mjs'

// Numeric effect reads can reach any slot on the observed aircraft.
const aircraft = [
  ['uaa0101',3], ['uaa0103',6], ['uea0101',4], ['uea0103',4],
  ['ura0101',4], ['xsa0101',1], ['xsa0102',4], ['xsa0103',4],
]
const layouts = new Map(aircraft.map(([id,n]) =>
  [id, { parents:[-1,...Array(n-1).fill(0)], slots:Array.from({length:n},(_,i)=>i) }]))
layouts.set('ual0105',{parents:[-1,...Array(10).fill(0)],slots:[0,6,8]})
layouts.set('url0105',{parents:[-1,...Array(9).fill(0)],slots:[0,3,4]})
layouts.set('xsl0105',{parents:[-1,0,1,0,2],slots:[0,1,2,3,4]})

function decode(word) {
  if (!/^[0-9a-f]{8}$/.test(word)) throw Error('Invalid attachment component')
  const n = Buffer.from(word,'hex').readFloatBE()
  if (!Number.isFinite(n)) throw Error('Nonfinite attachment component')
  return n
}

function load() {
  const rows = new Map()
  for (const file of ['impacts','engineers']) {
    const data = readFileSync(new URL('../../spec/v2/'+file+'.tsv',import.meta.url),'utf8')
    for (const line of data.trimEnd().split(/\r?\n/).slice(1)) {
      const [path,slot,parent,name,scale,bits,world,local] = line.split('\t')
      const id = path.split('/')[2]
      const controls = rows.get(id) ?? []
      const layout = layouts.get(id)
      const factor = decode(bits)
      const xyz = local.split(' ').map(decode)
      const pose = world.split(' ').map(decode)
      if (!layout || path!=='/units/'+id+'/'+id+'_lod0.scm' ||
          +slot!==layout.slots[controls.length] || +parent!==layout.parents[+slot] ||
          !name || factor<=0 || factor!==+scale || xyz.length!==3 || pose.length!==7 ||
          !xyz.every((n,i)=>Object.is(Math.fround(n*factor),pose[i])))
        throw Error('Invalid attachment '+id+'/'+slot)
      controls.push([+slot,+parent,name,xyz,pose.slice(3)])
      rows.set(id,controls)
    }
  }
  const result = new Map()
  for (const [id,{parents,slots}] of layouts) {
    const controls = rows.get(id)
    if (controls?.length!==slots.length || new Set(controls.map(r=>r[2])).size!==slots.length)
      throw Error('Incomplete attachment path for '+id)
    result.set(id,[set=>controls.forEach(row=>set(...row)),parents])
  }
  return result
}

let controls
export function impactLayout(id,edition) {
  if (!hasImpactFrames(edition) || !layouts.has(id)) return
  controls ??= load()
  return controls.get(id)
}
