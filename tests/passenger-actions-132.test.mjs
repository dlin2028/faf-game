import assert from 'node:assert/strict'
import test from 'node:test'
import { seraphimReleaseInputs } from '../generators/model/consumer-controls.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'
import { table as ledger } from '../tools/differential/tables.mjs'
import { checkChanges } from './helpers/passenger-actions.mjs'

const additions = ['Left_Arm','Left_Arm_Muzzle','Left_Exhaust','Right_Exhaust']

test('T706 changes only the two measured XSL0301 actions, preserving track order',()=>{
  const controls = table('T700/inputs')
  const results = checkChanges(132,controls)
  assert.deepEqual([...results.keys()].sort(),['424','425'])
  for (const [group,frames] of [['424',76],['425',11]]) {
    const clip = results.get(group)
    assert.equal(clip.frames,frames)
    assert.deepEqual(clip.tracks.slice(-4),additions)
    const rows = controls.filter(t=>t.group===group)
    const slots = op=>rows.filter(t=>t.op===op).map(t=>+t.slot)
    assert.deepEqual(slots('append'),[5,13,16,17])
    assert.deepEqual(slots('replace'),[3,4,8,9,10,11])
  }
  const full = table('T700/layers').filter(t=>t.arm==='full')
  const files = ledger(new URL('../spec/reproduction/sim-132-changes.tsv',import.meta.url))
  assert.equal(files.length,2)
  assert.deepEqual(files.map(t=>[t.path,t.bytes,t.sha256]), full.map(t=>['content'+t.path,t.bytes,t.digest]))
})

function collect(selector,mutate) {
  return seraphimReleaseInputs((key,fixtures)=>{
    const rows=fixtures?table(key):inventory(key)
    return key===selector?mutate(rows):rows
  })
}

test('T706 keeps both legs, exhausts and build emitter on the same slots',()=>{
  const base = collect()
  const reversed = collect('actions',rows=>rows.toReversed())
  assert.deepEqual(base.bindings,reversed.bindings)
  assert.equal(base.bindings.length,20)
  assert.deepEqual(base.bindings.filter(t=>t.slot==='13').map(t=>t.name),[additions[1],additions[1]])
  assert.deepEqual(base.bindings.filter(t=>t.clip.endsWith('_aunfold.sca')).map(t=>+t.slot),[3,4,5,8,9,10,11,13,16,17])
  assert.throws(()=>collect('actions',rows=>rows.filter(t=>t.id!=='xsl0301')),/Missing base action/)
})

test('T706 rejects a misplaced track, wrong parent or timebase and missing values',()=>{
  for(const [field,value] of [
    ['slot','7'],['selector','Left_Exhaust'],['parent','2'],['scaleBits','00000000'],
    ['secondsBits','40200000'],['frames','76'],['op','replace'],['previous','6'],['refSha256','0'.repeat(64)]
  ]) assert.throws(()=>collect('T700/inputs',rows=>rows.with(-3,{...rows.at(-3),[field]:value})))
  for (const name of ['T700/inputs','T700/values']) {
    assert.throws(()=>collect(name,rows=>rows.toReversed()))
    assert.throws(()=>collect(name,rows=>[...rows,rows.at(-1)]))
    assert.throws(()=>collect(name,rows=>rows.slice(1)))
  }
})
