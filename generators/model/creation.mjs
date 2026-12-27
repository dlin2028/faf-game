import { surface } from './surface.mjs'

const points = {
  ura0104: [.31, -.16, .28],
  urs0201: [0, .338, -.062],
  xea0306: [0, .188, .152],
}

export function creationBindings(design, slots, tracks) {
  const { dims, path, id } = design
  const bones = design.bones.slice()
  const panels = design.panels.slice()
  const { vertices } = surface(design, 0, bones.length)
  const originalVertexOwners = new Set()
  for (let i = 16; i < vertices.length; i += 17) originalVertexOwners.add(vertices[i])
  for (const { path: target, index, name, parent, ancestor } of slots) {
    const old = bones[index], support = bones[parent], panel = panels.indexOf(index)
    if (target !== path || !Number.isInteger(index) || old?.name !== 'Lug' + index ||
        old.i !== index || old.external || old.role !== 'panel' || old.parent !== 0 ||
        panel < 0 || design.hooks.some(b => b.i === index) || originalVertexOwners.has(index) ||
        bones.some(b => b.parent === index || b.name === name) ||
        tracks.some(t => t.name === old.name || t.name === name))
      throw Error('Occupied creation slot ' + path + ' ' + index)
    if (support?.i !== parent || parent >= index || support.parent !== ancestor ||
        support.pitch || support.restRotation)
      throw Error('Unexpected creation parent for ' + name)
    const p = points[id].slice()
    const rest = p.map((value, k) => Math.fround(value * dims[k]))
    const local = rest.map((value, k) => Math.fround(value - support.rest[k]))
    bones[index] = { i: index, name, parent, p, rest, local, role: 'emitter', external: true }
    panels[panel] = 0
  }
  return { ...design, bones, panels }
}
