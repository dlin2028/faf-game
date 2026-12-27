import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { beamControls, beamShip } from '../generators/model/beams.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { designs, models } from '../generators/models.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile } from '../spec/inventory/catalog.mjs'
import { checkScm } from '../spec/inventory/generated-models.mjs'
import { records } from '../spec/reference/audit.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { edition as launcher } from '../tools/replay/selection.mjs'

const reference = fileURLToPath(new URL('../spec/reference/', import.meta.url))
const input = name => JSON.parse(edition(name).meshes.split('\n').find(s => s.includes(beamShip)))
const old = encodeMesh(input('sim-34'))
const form = input('sim-35')
const mesh = encodeMesh(form)
const entry = compile(reference, 'sim-35').files.find(r => r.vpath === beamShip)
const expected = 'ed36bedd9aad001038bc619163cec2dc3ee27776649592e3d74731032dfefa85'

test('sim-35 replaces only the named ship in both complete model catalogs', () => {
  const before = catalog('sim-34')
  const after = catalog('sim-35')
  const previous = models(reference, 'sim-34')
  const changed = []
  let count = 0
  for (const [path, bytes] of models(reference, 'sim-35')) {
    const [prior, original] = previous.next().value
    assert.equal(path, prior)
    count++
    if (bytes.equals(original)) continue
    changed.push(path)
    assert.equal(path, beamShip)
    assert(original.equals(old))
    assert(bytes.equals(mesh))
    checkScm(entry, bytes)
    assert.equal(hash('sha256', bytes), expected)
  }
  assert(previous.next().done)
  assert.equal(count, 1702)
  assert.deepEqual(changed, [beamShip])
  assert.equal(after.files.length, 6486)
  for (const [i, row] of before.files.entries()) {
    const revision = row.source === 'reproduction' ? after.revision : row.revision
    const replacement = row.path === 'content' + beamShip ?
      { sha256: expected, reference: 'spec/reproduction/sim-35-changes.tsv' } : {}
    assert.deepEqual(after.files[i], { ...row, revision, ...replacement })
  }
  assert.deepEqual(launcher('d5fc965dd6404462744c21caef44f966769a6e1294da3b1427eca87174d20f65'), { build: 'sim-35', launcher: 'Historical' })
  assert.deepEqual(launcher('ee3f7457bcdd92ab793788164108252d8d37a944ee02da3f6c6cd277ddc545fa'), { build: 'sim-35', launcher: 'Local' })
  assert.throws(() => launcher('e5175fbacbc0dc1d184521224e64b4880832fac2204906bd122bf8525aeaccdc'))
})

test('only the rear assembly turns and no former skin is reassigned to the new supports', () => {
  const joints = mesh.readUInt32LE(8), vertices = mesh.readUInt32LE(16)
  const indices = mesh.readUInt32LE(28)
  assert(old.subarray(0, joints).equals(mesh.subarray(0, joints)))
  assert(old.subarray(indices).equals(mesh.subarray(indices)))
  const delta = []
  for (let p = joints, i = 0; p < vertices; p += 108, i++) {
    if (!old.subarray(p, p + 108).equals(mesh.subarray(p, p + 108))) delta.push(i)
    assert.equal(mesh.readUInt32LE(p + 92), old.readUInt32LE(p + 92))
  }
  assert.deepEqual(delta, [3,6,8,9,10,14,15,16,17,18])
  const pivot = old.readFloatLE(joints + 3 * 108 + 72)
  const owners = { 3: 0, 6: 0 }
  for (let p = vertices; p < indices; p += 68) {
    const bone = old[p + 64]
    const source = Buffer.from(old.subarray(p, p + 68))
    assert(![8,9,10,14,15,16,17,18].includes(bone))
    if (bone === 3 || bone === 6) {
      owners[bone]++
      for (const k of [0,8,12,20,24,32,36,44])
        source.writeFloatLE((k === 8 ? 2 * pivot : 0) - source.readFloatLE(k), k)
    }
    assert(source.equals(mesh.subarray(p, p + 68)))
  }
  assert.deepEqual(owners, { 3: 300, 6: 384 })
})

test('reject a used support, altered parent, independent marker or weighted compound frame', () => {
  const { design } = designs(reference, 'sim-34').find(row => row.path === beamShip)
  const build = (source, item = entry, tracks = []) => beamControls(source, item, tracks)
  const revised = build(design)
  assert.equal(design.bones[8].parent, 0)
  assert.throws(() => build(design, { ...entry, numeric: ['8'] }), /Occupied/)
  assert.throws(() => build(design, entry, [{ name: 'Lug16' }]), /Occupied/)
  for (const [slot, value] of [[6, 1], [9, 8], [15, 6]]) {
    const invalid = { ...design, bones: structuredClone(design.bones) }
    invalid.bones[slot].parent = value
    assert.throws(() => build(invalid))
  }
  const skin = surface(design, 0, 19)
  for (const slot of [3, 6]) {
    const edited = structuredClone(form)
    edited.joints[slot][3] = 0
    assert.throws(() => encodeMesh(edited), /aft pair/)
    edited.joints[3][3] = edited.joints[6][3] = [0,0,-1,0]
    assert.throws(() => encodeMesh(edited), /Weighted compound/)
    const change = { ...revised, bones: structuredClone(revised.bones) }
    delete change.bones[slot].aft
    assert.throws(() => writeSCM(change, skin, 19), /rear frame/)
  }
  const corrupt = structuredClone(form)
  corrupt.joints[6][5] = [0,0,1,0]
  assert.throws(() => encodeMesh(corrupt), /aft joint/)
  const fresh = build(design)
  revised.bones[14].rotation[0] = 0
  assert(writeSCM(fresh, skin, 19).equals(mesh))
  assert(writeSCM(build(design), skin, 19).equals(mesh))
})

test('reproduce the earlier idle observations and preserve measured near, east and west errors', () => {
  const file = new URL('../spec/reference/fixtures/T83/flight-observations.tsv', import.meta.url)
  const readings = records(readFileSync(file, 'utf8').replaceAll('\r',''), 'T83')
  const pose = (place, tick, id, model) => {
    const row = readings.find(r => r.place === place && +r.tick === tick && +r.id === id && r.model === model)
    return ['x','y','z','qw','qx','qy','qz'].map(field => Math.fround(row[field]))
  }
  const pitch = pose('fixed', 8, 1342177281, 'S31').slice(3)
  const stats = { design: [0,0,0,0,0], west: [0,0,0,0,0] }
  for (const place of ['fixed','near','east','west']) for (const tick of [8,43,50]) {
    const hull = pose(place, tick, 81, 'R')
    const score = place === 'west' ? stats.west : stats.design
    for (const [i, slot] of [14,15,17,18].entries()) {
      const id = 1342177281 + i
      const predict = bytes => {
        const chain = controls(bytes, slot)
        assert.deepEqual(chain[2].rotation, [1,0,0,0])
        chain[2].rotation = pitch
        return world(chain, hull, .085)
      }
      assert.deepEqual(predict(old), pose(place, tick, id, 'S31'))
      const target = pose(place, tick, id, 'R')
      const error = predict(mesh).map((x, j) => Math.abs(x - target[j]))
      if (tick === 8 && place === 'fixed') assert(!error.some(Boolean))
      for (const [j, e] of error.entries()) if (!e) score[j < 3 ? 0 : 1]++
      if (!error.some(Boolean)) score[2]++
      score[3] = Math.max(score[3], ...error.slice(0, 3))
      score[4] = Math.max(score[4], ...error.slice(3))
    }
  }
  assert.deepEqual(stats.design, [105,142,31,2**-16,2**-35])
  assert.deepEqual(stats.west, [22,34,2,2**-16,2**-35])
})

test('port and starboard broadsides retain the same elevation on all four beams', () => {
  for (const side of [-1, 1]) for (const angle of [-.05, .05]) {
    for (const slot of [14,15,17,18]) {
      const chain = controls(mesh, slot)
      const h = side * (slot < 17 ? 1 : -1) * Math.PI / 4
      const yaw = [Math.cos(h), 0, Math.sin(h), 0].map(Math.fround)
      chain[1].rotation = world([{ local: [0,0,0], rotation: yaw }],
        [0,0,0,...chain[1].rotation], .085).slice(3)
      assert.deepEqual(chain[2].rotation, [1,0,0,0])
      chain[2].rotation = [Math.cos(angle/2), -Math.sin(angle/2), 0, 0].map(Math.fround)
      const [,,,w,x,y,z] = world(chain, [0,0,0,1,0,0,0], .085)
      assert(side * 2 * (x*z + y*w) > .99)
      assert(Math.abs(2 * (y*z - x*w) - Math.sin(angle)) < .000002)
    }
  }
})
