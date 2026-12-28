import { registrationFrame } from './tree-frame.mjs'

const f = Math.fround
const scales = new Map([
  ['cactus01',.018], ['carotenoid01',.03], ['redtree01',.03], ['manzanita01',.04],
  ['palm01',.04], ['palm02',.04], ['brch01',.05], ['cypress01',.05], ['tund_pine01',.06],
  ['dead01',.06], ['dc01',.06], ['oak01',.06], ['pine07',.06], ['ficus01',.07], ['ficus02',.07]
])
const axes = ['x','y','z']
const quaternion = ['qw','qx','qy','qz']

function model(path) {
  if (!path.startsWith('/env/') || !path.includes('/props/trees/') || !path.endsWith('_prop.bp')) throw Error('Invalid tree path')
  return path.replace(/_prop\.bp$/, '_lod0.scm')
}

function measure(row, field) {
  const value = Number(row[field])
  if (!row[field]?.trim() || !Number.isFinite(value) || value !== f(value))
    throw Error('Invalid tree event '+field)
  return value
}

function socket(row,extended) {
  const scale = measure(row,'parent_scale')
  const type = row.child.split('/').at(-1).replace(/(?:_s[1-5])?_prop\.bp$/, '')
  const expected = type.startsWith('pine06_big') ? .08 : type.startsWith('pine06') ? .05 : scales.get(type)
  if (scale !== f(expected) || measure(row,'child_scale') !== scale || row.rescale_exact !== '1')
    throw Error('Wrong tree scale')
  const position = axes.map(axis => {
    const world = measure(row,'registered_'+axis)
    const local = f(world / scale)
    if (f(local * scale) !== world) throw Error('Inexact tree registration')
    return local
  })
  const rotation = quaternion.map(axis => measure(row,'registered_'+axis))
  if (Math.abs(Math.hypot(...rotation)-1) > 1e-6) throw Error('Invalid tree rotation')
  const stem = row.child.split('/').at(-1).replace(/_prop\.bp$/, '')
  return { name: stem+'_'+row.ordinal, position, rotation, frame:registrationFrame(rotation,position,scale,extended) }
}

function childRoot(design) {
  const { id } = design
  const type = id.replace(/_s[1-5]$/, '')
  const offset = [0,0,0]
  let pitch = -Math.PI/2
  if (type === 'dc01') offset[0] = f(8.6644837438e-9/.06)
  if (type.startsWith('pine06')) offset[2] = f(6.040278322e-9/.05)
  if (type === 'cypress01') offset[0] = offset[1] = f(4.6541894783e-10/.05)
  if (id === 'cactus01_s3') offset[2] = f(1.3330444748e-10/.018)
  if (type === 'manzanita01' || type === 'dead01') pitch = 1.685874053692e-7
  if (type === 'dead01' && id !== 'dead01_s1') {
    offset[0] = f(-9.7697759047e-5/.06)
    offset[1] = f(6.0526798099e-19/.06)
    offset[2] = f(-9.7707649693e-5/.06)
  }
  if (type === 'carotenoid01') pitch = [-1.571025352763,-1.850493710486,-1.256637371374][+id.at(-1)-1]
  const rotation = [f(Math.cos(pitch/2)),f(Math.sin(pitch/2)),0,0]
  const root = { ...design.bones[0], rest:offset, local:offset, pitch, rotation }
  return { ...design, bones:[root] }
}

export function treeCreation(baseline, children, extra) {
  const events = extra ? [...baseline,...extra] : baseline
  const groups = Map.groupBy(events, row => model(row.group))
  const singles = new Set(events.map(row => model(row.child)))
  const [count,owners,types] = extra ? [655,40,61] : [146,9,21]
  if (events.length !== count || groups.size !== owners || singles.size !== types || baseline.length !== 146)
    throw Error('Incomplete tree set')
  const registry = Map.groupBy(children, row => row.model)
  const bindings = new Map()
  for (const [path, rows] of groups) {
    const ordered = registry.get(path)
    if (ordered?.length !== rows.length) throw Error('Invalid tree group '+path)
    bindings.set(path, rows.map((row,i) => {
      if (row.ordinal !== String(i+1) || row.ordinal !== ordered[i].index || row.child !== ordered[i].spawned_blueprint)
        throw Error('Tree creation order mismatch '+path)
      return socket(row,extra !== undefined)
    }))
  }

  return design => {
    const { path, bones } = design
    const slots = bindings.get(path)
    if (!slots && !singles.has(path)) return design
    if (/^tund_pine01_s[123]$/.test(design.id) && bones.length === 1 &&
        bones[0].pitch === -Math.PI/2) return design
    const [root] = bones
    if (bones.length !== 1+(slots?.length ?? 0) || root.parent !== -1 || root.local.some(x => x !== 0) ||
        root.rest.some(x => x !== 0) || root.pitch || root.restRotation ||
        (root.rotation && root.rotation.join() !== '1,0,0,0'))
      throw Error('Unexpected tree root '+path)
    if (!slots) return childRoot(design)
    const controls = slots.map(({name,position,rotation,frame},i) => {
      const point = bones[i+1]
      if (point.name !== name || point.parent !== 0) throw Error('Invalid tree socket '+name)
      return { ...point, local:position, rest:position, rotation, restRotation:frame }
    })
    return { ...design, rootPlants:true, bones:[root,...controls] }
  }
}
