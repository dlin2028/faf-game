import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { attachments, checkFrames } from '../generators/model/frames.mjs'
import { designs, models } from '../generators/models.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const gate = '/units/urb0304/urb0304_lod0.scm'
const table = name => readFileSync(new URL('../spec/reference/fixtures/T77/'+name+'.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(l => l.split('\t'))
const fields = new Map(table('launch-fields').map(([field,,, ...values]) => [field,values.map(Number)]))
const observations = table('launch-gates').filter(r => r[1] === 'R')

function errors(edition) {
  const model = models(reference,edition).find(([file]) => file === gate)[1]
  const failures = []
  for (const [field,,point,x,z] of observations) {
    const owner = fields.get(field)
    const [a,b,c] = world(controls(model,+point),owner.slice(0,7),owner[7])
    assert.equal(b,Math.fround(17.6866436))
    if (a !== Math.fround(+x) || c !== Math.fround(+z)) failures.push([field,+point])
  }
  return failures
}

test('six gate outlets project to the measured coordinates on all four headings', () => {
  assert.equal(observations.length,24)
  assert.deepEqual(errors('sim-41'),[['oblique',25]])
  assert.deepEqual(errors('sim-42'),[])
})

function design(edition) {
  return designs(reference,edition).find(r => r.path === gate).design
}

test('launch pivots leave the construction and targeting points in their prior rest frames', () => {
  const old = design('sim-41')
  const current = design('sim-42')
  for (let i=18; i<=24; i++) {
    const a = old.bones[i], b = current.bones[i]
    assert.equal(b.parent,0)
    assert.equal(b.name,a.name)
    assert.deepEqual(b.rest.map(Math.fround),a.rest)
    assert.deepEqual(b.restRotation.slice(1),[0,0,0])
    assert.ok(Math.abs(b.restRotation[0]-1) < 2**-24)
  }
  assert.deepEqual(current.bones.slice(25).map(b => b.parent),[6,7,10,11,14,15])
  const occupied = old.bones.map(b => b.i === 6 ? { ...b, name: 'Occupied' } : b)
  assert.throws(() => attachments({ ...old, bones: occupied },'sim-42'),/Occupied/)
  const bad = current.bones.map(b => b.i === 25 ? { ...b, parent: 2 } : b)
  assert.throws(() => checkFrames({ ...current, bones: bad },31),/Invalid attachment/)
})
