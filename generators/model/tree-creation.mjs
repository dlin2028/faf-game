import { registrationFrame } from './tree-frame.mjs'

const f = Math.fround
const forest = '/env/evergreen/props/trees/'
const axes = ['x','y','z']
const quaternion = ['qw','qx','qy','qz']

function model(path) {
  if (!path.startsWith(forest) || !path.endsWith('_prop.bp')) throw Error('Invalid evergreen path')
  return path.replace(/_prop\.bp$/, '_lod0.scm')
}

function measure(row, field) {
  const value = Number(row[field])
  if (!row[field]?.trim() || !Number.isFinite(value) || value !== f(value))
    throw Error('Invalid tree event '+field)
  return value
}

function socket(row) {
  const scale = measure(row,'parent_scale')
  const expected = row.group.includes('pine06_big') ? .08 : row.group.includes('pine06') ? .05 : .06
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
  return { name: stem+'_'+row.ordinal, position, rotation, frame:registrationFrame(rotation,position,scale) }
}

function childRoot(design) {
  const h = f(Math.SQRT1_2)
  const shift = design.id.startsWith('dc01') ? [f(8.6644837438e-9/.06),0,0]
    : design.id.startsWith('pine06') ? [0,0,f(6.040278322e-9/.05)] : [0,0,0]
  const root = { ...design.bones[0], rest:shift, local:shift, pitch:-Math.PI/2, rotation:[h,-h,0,0] }
  return { ...design, bones:[root] }
}

export function treeCreation(events, children) {
  const groups = Map.groupBy(events, row => model(row.group))
  const singles = new Set(events.map(row => model(row.child)))
  if (events.length !== 146 || groups.size !== 9 || singles.size !== 21) throw Error('Incomplete evergreen set')
  const registry = Map.groupBy(children, row => row.model)
  const bindings = new Map()
  for (const [path, rows] of groups) {
    const ordered = registry.get(path)
    if (ordered?.length !== rows.length) throw Error('Invalid evergreen group '+path)
    bindings.set(path, rows.map((row,i) => {
      if (row.ordinal !== String(i+1) || row.ordinal !== ordered[i].index || row.child !== ordered[i].spawned_blueprint)
        throw Error('Tree creation order mismatch '+path)
      return socket(row)
    }))
  }

  return design => {
    const { path, bones } = design
    const slots = bindings.get(path)
    if (!slots && !singles.has(path)) return design
    const [root] = bones
    if (bones.length !== 1+(slots?.length ?? 0) || root.parent !== -1 || root.local.some(x => x !== 0) ||
        root.rest.some(x => x !== 0) || root.pitch || root.restRotation ||
        (root.rotation && root.rotation.join() !== '1,0,0,0'))
      throw Error('Unexpected evergreen root '+path)
    if (!slots) return childRoot(design)
    const controls = slots.map(({name,position,rotation,frame},i) => {
      const point = bones[i+1]
      if (point.name !== name || point.parent !== 0) throw Error('Invalid tree socket '+name)
      return { ...point, local:position, rest:position, rotation, restRotation:frame }
    })
    return { ...design, rootPlants:true, bones:[root,...controls] }
  }
}
