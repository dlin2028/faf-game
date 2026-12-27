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
const crossbar = encodeMesh(input('sim-36'))
const steady = encodeMesh(input('sim-37'))
const expected = 'ed36bedd9aad001038bc619163cec2dc3ee27776649592e3d74731032dfefa85'

function compareCatalog(parent, name, priorMesh, currentMesh, digest) {
  const ship = compile(reference, name).files.find(r => r.vpath === beamShip)
  const before = catalog(parent)
  const after = catalog(name)
  const previous = models(reference, parent)
  const changed = []
  let count = 0
  for (const [path, bytes] of models(reference, name)) {
    const [prior, original] = previous.next().value
    assert.equal(path, prior)
    count++
    if (bytes.equals(original)) continue
    changed.push(path)
    assert.equal(path, beamShip)
    assert(original.equals(priorMesh))
    assert(bytes.equals(currentMesh))
    checkScm(ship, bytes)
    assert.equal(hash('sha256', bytes), digest)
  }
  assert(previous.next().done)
  assert.equal(count, 1702)
  assert.deepEqual(changed, [beamShip])
  assert.equal(after.files.length, 6486)
  for (const [i, row] of before.files.entries()) {
    const revision = row.source === 'reproduction' ? after.revision : row.revision
    const replacement = row.path === 'content' + beamShip ?
      { sha256: digest, reference: 'spec/reproduction/' + name + '-changes.tsv' } : {}
    assert.deepEqual(after.files[i], { ...row, revision, ...replacement })
  }
}

test('sim-35 replaces only the named ship in both complete model catalogs', () => {
  compareCatalog('sim-34', 'sim-35', old, mesh, expected)
  assert.deepEqual(launcher('d5fc965dd6404462744c21caef44f966769a6e1294da3b1427eca87174d20f65'), { build: 'sim-35', launcher: 'Historical' })
  assert.deepEqual(launcher('ee3f7457bcdd92ab793788164108252d8d37a944ee02da3f6c6cd277ddc545fa'), { build: 'sim-35', launcher: 'Local' })
  assert.throws(() => launcher('e5175fbacbc0dc1d184521224e64b4880832fac2204906bd122bf8525aeaccdc'))
})

test('sim-36 changes only the rear crossbar and its hinge on the same ship', () => {
  compareCatalog('sim-35', 'sim-36', mesh, crossbar,
    '4511f071443426f326bf63f91a1ae6d4b8ae9653d577c33d46a925bb364a4f6d')
  assert.deepEqual(launcher('98a3b2b82907ffad850121b4d05e39531360a8433a77cabdcdf91e74faf47dd5'), { build: 'sim-36', launcher: 'Historical' })
  assert.deepEqual(launcher('ba390be3fbdf19cea58eb95fe89cd7d72669bb3957ab083221f9ed396173a486'), { build: 'sim-36', launcher: 'Local' })

  const expectedMesh = Buffer.from(mesh)
  const start = mesh.readUInt32LE(8)
  for (const slot of [6,10,16,17,18]) {
    const offset = start + 108 * slot
    for (const field of [48,64]) {
      const p = offset + field
      assert(!mesh.subarray(p, p + 12).equals(crossbar.subarray(p, p + 12)))
      crossbar.copy(expectedMesh, p, p, p + 12)
    }
  }
  assert(crossbar.equals(expectedMesh))
  const left = controls(crossbar, 17), right = controls(crossbar, 18)
  assert.deepEqual(left.slice(0,4), right.slice(0,4))
  assert.equal(left[2].local[2], controls(mesh, 17)[2].local[2] - 1051 * 2**-23)
  assert(left[4].local[0] > 0 && right[4].local[0] < 0)
  for (const link of [left[3], left[4], right[4]]) assert(link.local[1] > 0 && link.local[2] > 0)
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
  assert.throws(() => beamControls(design, entry, [], 'sim-38'), /edition/)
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

test('sim-37 changes only the fourth point and its inverse bind', () => {
  compareCatalog('sim-36', 'sim-37', crossbar, steady,
    '9e4eec5cb337e0a9a1305fdc3a04c9fc2bd73a03dd72cf230d339afdf9d8d5e6')
  assert.deepEqual(launcher('6bbf01dca21b47e9eb730b3423bd7d3ca3797f3d212666bddc0a5d141bd52c05'), { build: 'sim-37', launcher: 'Historical' })
  assert.deepEqual(launcher('2189ea272682bee184131064c77cb6ce24add60a02e87fec25025c55e0caae88'), { build: 'sim-37', launcher: 'Local' })
  const copy = Buffer.from(crossbar)
  const offset = copy.readUInt32LE(8) + 18 * 108
  for (const field of [48, 64]) steady.copy(copy, offset + field, offset + field, offset + field + 12)
  assert(copy.equals(steady))
  const local = bytes => controls(bytes, 18).at(-1).local
  const before = local(crossbar)
  assert.deepEqual(local(steady).map((x, i) => (x - before[i]) * 2**23), [-33, 0, -4])
})

const file = new URL('../spec/reference/fixtures/T83/flight-observations.tsv', import.meta.url)
const readings = records(readFileSync(file, 'utf8').replaceAll('\r',''), 'T83')
const pose = (place, tick, id, model) => {
  const row = readings.find(r => r.place === place && +r.tick === tick && +r.id === id && r.model === model)
  return ['x','y','z','qw','qx','qy','qz'].map(field => Math.fround(row[field]))
}

function idleReadings(model) {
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
      const error = predict(model).map((x, j) => Math.abs(x - target[j]))
      if (tick === 8 && place === 'fixed') assert(!error.some(Boolean))
      for (const [j, e] of error.entries()) if (!e) score[j < 3 ? 0 : 1]++
      if (!error.some(Boolean)) score[2]++
      score[3] = Math.max(score[3], ...error.slice(0, 3))
      score[4] = Math.max(score[4], ...error.slice(3))
    }
  }
  return stats
}

test('reproduce the earlier idle observations and preserve measured near, east and west errors', () => {
  const stats = idleReadings(mesh)
  assert.deepEqual(stats.design, [105,142,31,2**-16,2**-35])
  assert.deepEqual(stats.west, [22,34,2,2**-16,2**-35])
})

test('sim-36 places all four tips at the measured locations at fixed, near and east', () => {
  const stats = idleReadings(crossbar)
  assert.deepEqual(stats.design, [108,142,34,0,2**-35])
  assert.deepEqual(stats.west, [28,34,2,2**-16,2**-35])
})

test('the fourth firing point keeps its X offset when the hull moves by one step', () => {
  const stats = idleReadings(steady)
  assert.deepEqual(stats.design, [108,142,34,0,2**-35])
  assert.deepEqual(stats.west, [26,34,2,2**-16,2**-35])
  const hull = pose('fixed', 50, 81, 'R')
  const pitch = pose('fixed', 8, 1342177281, 'S31').slice(3)
  const step = 2**-18
  function offsets(bytes, slot) {
    const chain = controls(bytes, slot)
    chain[2].rotation = pitch
    return [-1, 0, 1].map(d => {
      const location = hull.slice()
      location[0] += d * step
      return (world(chain, location, .085)[0] - location[0]) / step
    })
  }
  assert.deepEqual(offsets(crossbar, 18), [-1037155, -1037156, -1037155])
  for (const [slot, distance] of [[14,463867],[15,444975],[17,-1018053],[18,-1037156]]) {
    assert.deepEqual(offsets(steady, slot), [distance, distance, distance])
  }
})

test('port and starboard broadsides retain the same elevation on all four beams', () => {
  for (const model of [mesh, crossbar, steady]) for (const side of [-1, 1]) for (const angle of [-.05, .05]) {
    for (const slot of [14,15,17,18]) {
      const chain = controls(model, slot)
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
