import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs, models } from '../generators/models.mjs'
import { creationBindings } from '../generators/model/creation.mjs'
import { surface } from '../generators/model/surface.mjs'
import { compile } from '../spec/inventory/catalog.mjs'
import { creationSlots } from '../spec/inventory/creation.mjs'
import { checkScm } from '../spec/inventory/generated-models.mjs'

const reference = process.env.FAF_REFERENCE || fileURLToPath(new URL('../spec/reference/', import.meta.url))
const cases = {
  ura0104: {
    count: 59, prefix: 13, ends: [769, 785], offsets: [772, 788], size: 266192,
    point: [.31, -.16, .28], scale: [50, 28.333334, 100],
    joints: [[26, 'Front_Right_Leg03_B02', 0]],
  },
  urs0201: {
    count: 45, prefix: 20, ends: [480, 497], offsets: [480, 500], size: 322832,
    point: [0, .338, -.062], scale: [3.0927835, 2.8865979, 11.134021],
    joints: [[32, 'CannonBarrel_L', 1], [38, 'AA_Barrel_L02', 5]],
  },
  xea0306: {
    count: 120, prefix: 10, ends: [1306, 1363], offsets: [1308, 1364], size: 407228,
    point: [0, .188, .152], scale: [61.999996, 36, 136],
    joints: [[94, 'AA_Turret02_Muzzle01', 20], [104, 'AA_Turret01_Muzzle01', 21],
      [111, 'AA_Turret03_Muzzle01', 22], [112, 'AA_Turret04_Muzzle01', 23]],
  },
}
const entries = new Map(compile(reference, 'sim-34').files.filter(m => creationSlots(m).length)
  .map(m => [m.vpath, m]))

test('a caller cannot move the reviewed mount used by both generation and verification', () => {
  const model = entries.get('/units/xea0306/xea0306_lod0.scm')
  const slots = creationSlots(model)
  assert.equal(slots[0].index, 94)
  assert.throws(() => Object.assign(slots[0], { parent: 21, ancestor: 13 }), TypeError)
  slots.shift()
  assert.deepEqual(creationSlots(model).map(s => [s.index, s.parent, s.ancestor]),
    [[94, 20, 12], [104, 21, 13], [111, 22, 17], [112, 23, 18]])
})

function unpack(bytes, count, end, offset) {
  assert.equal(bytes.readUInt32LE(44), count)
  assert.equal(bytes.readUInt32LE(8), offset)
  let at = 64
  const joints = Array.from({ length: count }, (_, i) => {
    const start = offset + 108 * i
    const record = Buffer.from(bytes.subarray(start, start + 108))
    assert.equal(record.readUInt32LE(92), at)
    record.writeUInt32LE(0, 92)
    const stop = bytes.indexOf(0, at)
    assert(stop > at && stop < end)
    const name = bytes.toString('latin1', at, stop)
    at = stop + 1
    return { name, record }
  })
  assert.equal(at, end)
  assert.deepEqual(bytes.subarray(end, offset), Buffer.alloc(offset - end))
  return joints
}

function compareMesh(before, after, entry, { count, ends, offsets, size, point, scale, joints }) {
  checkScm(entry, after)
  assert.throws(() => checkScm(entry, before), /expected .* at slot/)
  const growth = offsets[1] - offsets[0]
  assert.equal(after.length, size)
  assert.equal(before.length, size - growth)
  const header = Buffer.from(before.subarray(0, 64))
  for (const at of [8, 16, 28]) header.writeUInt32LE(header.readUInt32LE(at) + growth, at)
  assert.deepEqual(after.subarray(0, 64), header)
  assert(before.subarray(before.readUInt32LE(16)).equals(after.subarray(after.readUInt32LE(16))))
  const expected = unpack(before, count, ends[0], offsets[0])
  const actual = unpack(after, count, ends[1], offsets[1])
  for (const [index, name, parent] of joints) {
    assert.equal(expected[index].name, 'Lug' + index)
    assert.equal(expected[index].record.readInt32LE(96), 0)
    const rest = point.map((v, i) => Math.fround(v * scale[i]))
    const local = rest.map((v, i) => Math.fround(v + expected[parent].record.readFloatLE(48 + 4 * i)))
    if (parent >= 20) assert.equal(local[2], 18.360000610351562)
    const record = Buffer.alloc(108)
    for (const at of [0, 20, 40, 60, 76]) record.writeFloatLE(1, at)
    rest.forEach((v, i) => record.writeFloatLE(-v, 48 + 4 * i))
    local.forEach((v, i) => record.writeFloatLE(v, 64 + 4 * i))
    record.writeInt32LE(parent, 96)
    expected[index] = { name, record }
  }
  assert.deepEqual(actual, expected)
  if (joints.length > 1) {
    const swapped = Buffer.from(after)
    swapped.writeInt32LE(joints[1][2], offsets[1] + joints[0][0] * 108 + 96)
    assert.throws(() => checkScm(entry, swapped), /creation parent/)
  } else {
    const weighted = Buffer.from(after)
    weighted.writeUInt32LE(Math.max(27, weighted.readUInt32LE(12)), 12)
    weighted[weighted.readUInt32LE(16) + 64] = 26
    assert.throws(() => checkScm(entry, weighted), /weighted creation marker/)
    const child = Buffer.from(after)
    child.writeInt32LE(26, offsets[1] + 27 * 108 + 96)
    assert.throws(() => checkScm(entry, child), /creation marker has child/)
  }
}

test('sim-34 changes only seven leaf records and their labels across the complete sim-33 model ledger', () => {
  for (const value of ['sim-102', '', null, ['sim-34'], { edition: 'sim-34' }])
    assert.throws(() => models(reference, value).next(), /Expected sim-/)
  const parent = models(reference, 'sim-33')
  const changed = [], lower = [], ledger = []
  let clips = 0
  for (const [path, bytes] of models(reference, 'sim-34')) {
    const [prior, before] = parent.next().value
    assert.equal(path, prior)
    ledger.push([path, before.length, hash('sha256', before)].join('\t'))
    if (path.endsWith('.sca')) clips++
    const id = path.split('/')[2]
    if (cases[id] && path.endsWith('_lod1.scm')) {
      lower.push(id)
      assert.equal(bytes.readUInt32LE(44), cases[id].prefix)
    }
    if (!bytes.equals(before)) {
      assert.equal(path, `/units/${id}/${id}_lod0.scm`)
      changed.push(id)
      compareMesh(before, bytes, entries.get(path), cases[id])
    }
  }
  assert(parent.next().done)
  assert.equal(clips, 266)
  assert.deepEqual(lower.sort(), Object.keys(cases))
  assert.deepEqual(changed.sort(), Object.keys(cases))
  assert.equal(hash('sha256', ['path\tbytes\tsha256', ...ledger.sort(), ''].join('\n')),
    '12864ae98accfec160865751390de21a76280aaa7f67071b546f781d9cc6e96a')
})

function parts(design) {
  const result = []
  surface(design, 0, design.bones.length, part => result.push(part))
  return result
}

test('markers preserve part and hook order and reject occupied, animated and weighted panels', () => {
  for (const {path, design} of designs(reference)) {
    if (!entries.has(path)) continue
    const slots = creationSlots(entries.get(path))
    const next = creationBindings(design, slots, [])
    const indices = slots.map(slot => slot.index)
    assert.deepEqual(next.panels, design.panels.map(i => indices.includes(i) ? 0 : i))
    assert.deepEqual(parts(next), parts(design))
    if (design.kind === 'air') {
      assert.equal(next.hooks.length, 18)
      assert.deepEqual(next.hooks, design.hooks)
    }
    if (design.id !== 'ura0104') continue
    assert.deepEqual(next.hooks.slice(2, 6).map(b => b.i), [3, 25, 22, 23])
    const invalid = (input, tracks = []) =>
      assert.throws(() => creationBindings(input, slots, tracks), /Occupied creation slot/)
    const change = (index, patch) => ({ ...design,
      bones: design.bones.map(b => b.i === index ? { ...b, ...patch } : b) })
    invalid(change(26, { name: 'Other' }))
    invalid(change(26, { role: 'hook' }))
    invalid(change(26, { external: true }))
    invalid(change(26, { parent: 1 }))
    invalid(change(27, { parent: 26 }))
    invalid(change(27, { name: slots[0].name }))
    invalid(design, [{ name: 'Lug26' }])
    invalid(design, [{ name: slots[0].name }])
    invalid({ ...design, panels: [26, ...design.panels.slice(1)] })
  }
})
