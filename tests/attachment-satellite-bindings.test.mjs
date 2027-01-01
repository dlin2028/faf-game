import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { table } from '../tools/differential/tables.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip } from '../spec/v2/evaluate.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'

const layers = table(new URL('../spec/reference/fixtures/T632/layers.tsv', import.meta.url))
  .filter(r => r.arm === 'both')
const bindings = ['exact','exact','exact','none','exact','exact','exact','none']

test('T643 reads the eight measured satellite channels on regenerated actions', () => {
  const {bytes} = simulationFrames('sim-124')
  const result = audit(bytes)
  assert.equal(layers.length, 2)
  for (const {path, group, sha256} of layers) {
    assert.equal(hash('sha256', bytes(path)), sha256)
    assert.deepEqual(result.channelByGroup.get(group), bindings)
  }
  assert.deepEqual(result.actions.channels,
    {exact:8223, none:2947, different:461, omitted:1367, extra:14})

  // Change the last X sample of the generated B01 track by one bit.
  const path = layers.find(r => r.group === '304').path
  const changed = Buffer.from(bytes(path))
  const plan = clip(changed)
  const track = plan.tracks.indexOf('B01')
  assert(track >= 0)
  const frame = plan.frames - 1
  const sample = changed.readUInt32LE(28) + 36 + frame * (8 + plan.tracks.length * 28) + track * 28
  const original = plan.key(track, frame)
  changed[sample] ^= 1
  assert.notEqual(plan.key(track, frame)[0], original[0])
  const after = audit(p => p === path ? changed : bytes(p))
  assert.deepEqual(after.channelByGroup.get('304'), bindings.with(2, 'different'))
  for (const [group, expected] of result.channelByGroup) {
    if (group !== '304') assert.deepEqual(after.channelByGroup.get(group), expected)
  }
  assert.deepEqual(after.actions.timing, result.actions.timing)
  assert.deepEqual(after.requests, result.requests)
})

test('T643 preserves the four historical satellite channel omissions', () => {
  const before = audit(simulationFrames('sim-119').bytes)
  for (const {group} of layers) {
    const rows = before.channelByGroup.get(group)
    assert.deepEqual([rows[0],rows[2],rows[4],rows[6]], ['exact','omitted','exact','omitted'])
  }
  assert.equal(before.actions.channels.exact, 8101)
})
