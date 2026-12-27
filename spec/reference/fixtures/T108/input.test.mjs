import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { inputs, match } from './input.mjs'
import plan from './plan.json' with { type: 'json' }
import scripts from './scripts.json' with { type: 'json' }
import prior from '../T97/plan.json' with { type: 'json' }

const { base } = plan
const trial = inputs()
const sha = data => hash('sha256', data)
const table = path => records(readFileSync(new URL('../' + path + '.tsv', import.meta.url), 'utf8'))

test('the new scene uses the same site and save with a new descriptor, match and script pair', () => {
  for (const key of ['manifest','scfaRe']) assert.equal(plan[key], prior[key])
  for (const key of ['seed','family','subjectXZ','workerXZ','height','yawTurns','warp','create','split',
    'request','move','inventory','finalCredit','finalStores','stop','terrain','save','server','reader']) {
    assert.deepEqual(base[key], prior.base[key])
  }
  for (const key of ['terrain','save','match','scenario']) {
    assert.equal(sha(trial[key]), base[key === 'scenario' ? 'scenarioFile' : key])
  }
  const descriptor = trial.scenario.toString()
  const old = descriptor.replaceAll(base.scenario,prior.base.scenario).replace('T108 q133','T91 pqueue')
  assert.equal(sha(old), prior.base.scenarioFile)
  assert.notEqual(sha(old), base.scenarioFile)
  for (const suffix of ['.scmap','_save.lua','_script.lua']) assert(descriptor.includes(trial.stem + suffix))
  assert(trial.match.toString().includes(trial.stem + '_scenario.lua'))
  assert.throws(() => match([1,1]))
  assert.throws(() => match([2,1], ['1','1']))
  assert.deepEqual(match(), trial.match)
  const first = trial.clean.toString()
  const second = trial.observed.toString()
  assert.equal(first.split('local observe = false').length, 2)
  assert.equal(first.replace('local observe = false','local observe = true'), second)
  for (const [mode, pin] of Object.entries(scripts)) {
    assert.equal(sha(trial[mode]),pin.sha256)
    assert.equal(trial[mode].length,pin.bytes)
    assert.equal(trial[mode].at(-1),10)
  }
})

test('the order check counts registered types independently of the proposed erasure at 250', () => {
  const children = table('T08/children').filter(r => r.model.endsWith('/' + base.family + '_lod0.scm'))
  const types = [...new Set(children.map(r => r.spawned_blueprint))]
  const group = children[0].model.replace('_lod0.scm','_prop.bp')
  const family = [group, ...types]
  const matching = table('T02/registry').filter(r => family.includes(r.identifier))
  assert.deepEqual(matching.map(r => [r.class,r.identifier]),family.map(id => ['prop',id]))
  assert.deepEqual(family.map(id => children.filter(c => c.spawned_blueprint === id).length), base.inventory)
  assert.equal(children.length,plan.typeAtRemoval.uniqueLifetimes)
  const expected = children.map(r => family.indexOf(r.spawned_blueprint)).join('')
  assert(trial.clean.toString().includes("'" + expected + "'"))
  assert.equal(family[2].replace('_prop.bp','_lod0.scm'),plan.mount.path)
  assert.equal(base.inventory[2],plan.typeAtRemoval.targetLifetimes)
  assert.equal(base.erase[plan.typeAtRemoval.ordinal - 1],plan.typeAtRemoval.tick)
})

test('the full predicted queue is the earlier both schedule including all fourteen credits', () => {
  const changes = table('T91/removals').find(r => r.case === 'pqueue' && r.arm === 'both')
  const lists = ['erasures','inventory','credit','offers'].map(k => changes[k].split(',').map(Number))
  assert.deepEqual(lists, [base.erase,base.erase,base.credit,base.erase])
  assert.deepEqual(base.erase, Array.from({length:14}, (_,i) => base.work + 2 + 3*i))
  assert.deepEqual(base.credit, base.erase.map(beat => beat + 1))
  assert.equal(base.move,base.request + 1)
  assert.equal(base.stop - base.warp + 1,plan.samples)
  assert.equal(plan.serverStates,base.stop + 1)
  assert.deepEqual(base.liveChecks, Array.from({length:8}, (_,i) => 50*i))
  assert.deepEqual(plan.arms.map(x => x.id), ['E','B','M','H','I'])
  assert.deepEqual(plan.readersPerArm, ['clean','observed'])
  const pairs = n => n * (n-1) / 2
  assert.equal(pairs(plan.arms.filter(row => !row.held).length * 2), plan.releaseI.pairs)
  assert.equal(pairs(plan.arms.length * 2), plan.fullSeriesPairs)
})

function bounds(bytes) {
  const first = bytes.readUInt32LE(16)
  const count = bytes.readUInt32LE(24)
  const stride = (bytes.readUInt32LE(28) - first) / count
  assert.equal(count,174)
  assert.equal(stride,68)
  const axes = [0,4,8].map(k => Array.from({length:count}, (_,i) => bytes.readFloatLE(first + i*stride + k)))
  const low = axes.map(axis => Math.min(...axis))
  const high = axes.map(axis => Math.max(...axis))
  const span = Math.max(...high.map((v,i) => v - low[i]))
  return { low, high, size: Math.fround(Math.fround(span) * Math.fround(1.2)) }
}

test('one byte changes the label and only the upper round changes size and root bounds', () => {
  const { B, M } = trial.models
  assert.deepEqual(Object.keys(trial.models), ['B','M','H','I'])
  const size = bounds(B)
  const expected = Buffer.from(B)
  assert.equal(B.indexOf('TUND_PINE01_S2\0'),64)
  expected.write('TUND_PINE01_S1',64,'ascii')
  assert.deepEqual(M,expected)
  for (const arm of plan.arms.slice(1)) {
    const bytes = trial.models[arm.id]
    assert.equal(sha(bytes),arm.sha256)
    assert.equal(bytes.length,12596)
    const wrong = Buffer.from(bytes)
    wrong[192] ^= 1
    assert.notEqual(sha(wrong),arm.sha256)
    const extent = bounds(bytes)
    assert.deepEqual(extent.low,size.low)
    assert.deepEqual(extent.high,arm.id === 'H' ? size.high.with(1,size.high[1]+0.125) : size.high)
    assert.equal(extent.size,arm.id === 'H' ? 1.637523889541626 : 1.4875237941741943)
    if (!arm.vertices) continue
    assert.equal(bytes.filter((v,i) => v !== B[i]).length,36)
    const restored = Buffer.from(bytes)
    const first = arm.id === 'H' ? 138 : 102
    for (let j = first; j < first + 36; j++) {
      const offset = bytes.readUInt32LE(16) + 4 + 68*j
      const actual = bytes.readFloatLE(offset)
      assert.equal(actual - B.readFloatLE(offset),0.125)
      restored.writeFloatLE(actual - 0.125,offset)
    }
    assert.deepEqual(restored,B)
  }
})
