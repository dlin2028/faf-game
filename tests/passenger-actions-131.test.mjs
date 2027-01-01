import assert from 'node:assert/strict'
import test from 'node:test'
import { releaseBuildInputs } from '../generators/model/consumer-controls.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'
import { table as ledger } from '../tools/differential/tables.mjs'
import { checkChanges } from './helpers/passenger-actions.mjs'

const arm = ['Arm_Right_B01','Arm_Right_B02','Arm_Right_B03']

test('T697 changes only the two measured UAL0301 actions, preserving track order',()=>{
  const controls = table('T692/inputs')
  const results = checkChanges(131,controls)
  assert.deepEqual([...results.keys()].sort(),['83','84'])
  for (const [group,frames] of [['83',81],['84',17]]) {
    const clip = results.get(group)
    assert.equal(clip.frames,frames)
    assert.deepEqual(clip.tracks.slice(-3),arm)
    const rows = controls.filter(t=>t.group===group)
    const slots = op=>rows.filter(t=>t.op===op).map(t=>+t.slot)
    assert.deepEqual(slots('append'),[6,11,13])
    assert.deepEqual(slots('replace'),group==='83'?[1,2,4,5,9,10]:[])
  }
  const full = table('T692/layers').filter(t=>t.arm==='full')
  const files = ledger(new URL('../spec/reproduction/sim-131-changes.tsv',import.meta.url))
  assert.equal(files.length,2)
  assert.deepEqual(files.map(t=>[t.path,t.bytes,t.sha256]), full.map(t=>['content'+t.path,t.bytes,t.digest]))
})

function collect(selector,mutate) {
  return releaseBuildInputs((key,fixtures)=>{
    const rows=fixtures?table(key):inventory(key)
    return key===selector?mutate(rows):rows
  })
}

test('T697 binds anonymous slots by number on both clips and inherits the base controls',()=>{
  const base = collect()
  const reversed = collect('actions',rows=>rows.toReversed())
  assert.deepEqual(base.bindings,reversed.bindings)
  assert.equal(base.bindings.length,12)
  assert.deepEqual(base.bindings.filter(t=>t.slot==='6').map(t=>t.name),[arm[0],arm[0]])
  assert.deepEqual(base.bindings.filter(t=>t.clip.endsWith('_aunfold.sca')).map(t=>+t.slot),[6,11,13])
  assert.throws(()=>collect('actions',rows=>rows.filter(t=>t.id!=='ual0301')),/Missing base action/)
})

test('T697 rejects a misplaced track, wrong parent or timebase and missing values',()=>{
  for(const [field,value] of [
    ['slot','7'],['selector','Arm_Right_B02'],['parent','2'],['scaleBits','00000000'],
    ['secondsBits','402aaaab'],['frames','81'],['op','replace'],['previous','6'],['refSha256','0'.repeat(64)]
  ]) assert.throws(()=>collect('T692/inputs',rows=>rows.with(-3,{...rows.at(-3),[field]:value})))
  for (const name of ['T692/inputs','T692/values']) {
    assert.throws(()=>collect(name,rows=>rows.toReversed()))
    assert.throws(()=>collect(name,rows=>[...rows,rows.at(-1)]))
    assert.throws(()=>collect(name,rows=>rows.slice(1)))
  }
})
