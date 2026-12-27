import assert from 'node:assert/strict'
import { edition } from '../../../forms/editions.mjs'
import { encodeMesh } from '../../../forms/reproduction/reproduce.mjs'
import { inputs as scene } from '../T108/input.mjs'
import plan from '../T108/plan.json' with { type: 'json' }

const { mount } = plan

function raise(bytes, first) {
  const result = Buffer.from(bytes)
  for (let i = first; i < first + 36; i++) {
    const offset = mount.yOffset + i * mount.stride
    result.writeFloatLE(bytes.readFloatLE(offset) + 0.125, offset)
  }
  return result
}

export function inputs() {
  const trial = scene()
  const meshes = edition(plan.provider).meshes.trimEnd().split('\n').map(JSON.parse)
  const models = { B: [], M: [], H: [], I: [] }
  for (const type of [1, 2, 3]) {
    const path = mount.path.replace('_s2_', '_s' + type + '_')
    const design = meshes.find(mesh => mesh.path === path)
    const name = 'TUND_PINE01_S' + type
    assert.deepEqual(design.scale, [1, 1, 1])
    assert.deepEqual(design.joints, [[name, -1, [0, 0, 0], 0, [0, 0, 0], [1, 0, 0, 0]]])
    const bytes = encodeMesh(design)
    assert.equal(bytes.length, mount.baselineBytes)
    assert.equal(bytes.indexOf(name + '\0'), 64)
    assert.equal(bytes.readUInt32LE(16) + 4, mount.yOffset)
    assert.equal(bytes.readUInt32LE(24), mount.vertexCount)
    const label = Buffer.from(bytes)
    label.write(String(type % 3 + 1), 77, 'ascii')
    models.B.push(bytes)
    models.M.push(label)
    models.H.push(raise(bytes, 138))
    models.I.push(raise(bytes, 102))
  }
  for (const arm of ['B', 'H', 'I']) assert.deepEqual(models[arm][1], trial.models[arm])
  return { ...trial, models }
}

export function creation(key, identifier, tick) {
  assert.match(key, /^[0-9a-f]{8}$/)
  assert.match(identifier, /^\/(?:[a-z0-9_]+\/)*[a-z0-9_]+_prop\.bp$/)
  assert(Number.isInteger(tick) && tick >= 0 && tick <= 0xffffffff)
  const fields = Buffer.alloc(4 + identifier.length + 1 + 4)
  fields.writeUInt32LE(Number.parseInt(key, 16))
  fields.write(identifier, 4, 'ascii')
  fields.writeUInt32LE(tick, fields.length - 4)
  let value = 0xcbf29ce484222325n
  for (const byte of fields) {
    value = BigInt.asUintN(64, (value ^ BigInt(byte)) * 0x100000001b3n)
  }
  return value.toString(16).padStart(16, '0')
}
