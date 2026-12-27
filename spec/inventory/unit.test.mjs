import assert from 'node:assert/strict'
import test from 'node:test'
import { readReference } from './catalog.mjs'
import { tables } from './tables.mjs'
import { designGaps, unitLookup } from './unit.mjs'

const table = tables(readReference())
const get = unitLookup('sim-36')

test('declarations preserve target order, repeated selectors and numeric zero', () => {
  const targets = Map.groupBy(table('fixtures/T15/targets.tsv', 'test unit model order selector index prior', 611),
    row => row.unit)
  for (const { unit } of table('fixtures/T15/counts.tsv', 'test unit model count', 429)) {
    assert.deepEqual(get(unit).requirements.targetBones, (targets.get(unit) ?? []).map(r => r.selector), unit)
  }
  const racks = get('ual0001').requirements.weapons.flatMap(w => w.RackBones)
  assert.ok(racks.some(r => r.RackBone === 0 && r.MuzzleBones.includes(0)))
})

test('T113 weapon labels lead to the independently observed firing slots', () => {
  const rows = table('fixtures/T113/aim.tsv',
    'trial label first last targetTicks other different firstAngle h p requests successful sequence')
  const { requirements, namedSlots } = get('xea0306')
  const shots = rows.filter(r => r.trial === '44-xea0306-air-auto-34')
  assert.equal(shots.length, 4)
  for (const { label, sequence } of shots) {
    const weapon = requirements.weapons.find(w => w.Label === label)
    assert.equal(namedSlots[weapon.RackBones[0].MuzzleBones[0]], Number(sequence))
  }
})

test('the gap report separates missing firing points from valid aim, known misses and unknown models', () => {
  const ship = get('xes0307', true)
  const gun = ship.requirements.weapons.find(w => w.Label === 'PhalanxGun')
  assert.equal(ship.namedSlots[gun.TurretBoneMuzzle], 5)
  assert.equal(ship.authoredJoints[18][1], 16)
  const gaps = designGaps(get)
  const missing = gaps.filter(g => g.model === ship.model)
  assert.equal(missing.length, 5)
  assert.ok(missing.some(g => g.selector === gun.RackBones[0].MuzzleBones[0]))
  assert.equal(missing.find(g => g.selector === 'Projectile01').uses.length, 4)
  assert.ok(!gaps.some(g => g.uses.some(u => get(u.id).observedMisses.includes(g.selector))))
  assert.equal(get('uea0101').model, undefined)
  assert.equal(get('opc1001').model, undefined)
  assert.equal(get('uel0401', true).authoredJoints, undefined)
})

test('the gap report keeps measured absences distinct from missing evidence', () => {
  const gaps = designGaps(get)
  assert.equal(gaps.length, 181)
  assert.equal(gaps.filter(g => Number.isInteger(g.referenceSlot)).length, 161)
  assert.equal(gaps.filter(g => g.referenceSlot === null).length, 20)
  assert(gaps.every(g => g.provider === 'units.scd'))
  const model = get('xes0307').model
  const ship = gaps.filter(g => g.model === model)
  assert.deepEqual(Object.fromEntries(ship.map(g => [g.selector, g.referenceSlot])), {
    Projectile01: 10, Projectile02: 9, Projectile03: 7, Projectile04: 8, Front_Turret01_Muzzle01: 16,
  })
  const probe = id => id === 'xes0307'
    ? { id, model, unresolvedUses: [{ status: 'absent from design', selector: 'projectile01', use: 'case' }] }
    : { id }
  assert.equal(designGaps(probe)[0].referenceSlot, undefined)
})
