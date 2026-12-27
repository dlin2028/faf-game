import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import result from './observation.json' with {type:'json'}

const [reference, candidate] = result.roles
const host = readFileSync(new URL('../D11/captures.tsv',import.meta.url),'utf8').split('\n')[1].split('\t')

test('two completed observations preserve the host and the private file identities', () => {
  assert.deepEqual(host.slice(0,3), ['1','replay','host'])
  assert.equal(result.recording, host[3])
  assert.deepEqual(result.roles.map(r => r.profile), ['reference','candidate'])
  const hashes = result.roles.flatMap(r => Object.values(r.files))
  assert.equal(new Set(hashes).size, 8)
  for (const value of hashes) assert.match(value,/^[a-f0-9]{64}$/)
  assert.deepEqual(result.roles.map(r => r.helperBytes), [615723,614759])
  for (const r of result.roles) {
    assert.equal(r.exit, 0)
    assert.equal(r.identicalReads, 2)
    assert.equal(r.parentAlive, true)
    assert.equal(r.events, 6)
    assert.deepEqual(r.log, {warnings:13,tracebacks:1,receiverInterrupt:0,faults:0,results:6})
    assert.equal(r.sequence, 'f605cb7cde0f216f460d0235adc983cef3a39b7b9b0e8a565cbf349461a8f1d6')
  }
})

test('one existence check per icon in both processes, data mapped only in the desktop', () => {
  assert.deepEqual(reference.helper, candidate.helper)
  const h = reference.helper
  assert.equal(h.terminal, 1)
  assert.equal(h.warnings, 8)
  assert.deepEqual([h.groups,h.stems,h.repeatedPaths,h.max], [614,114,372,87])
  assert.deepEqual(h.states, {rest:614, selected:614, over:614, 'selected over':614})
  assert.equal(h.failed, h.groups * 4)
  assert.equal(h.paths, h.stems * 4)
  assert.equal(h.repeated, h.failed - h.paths)
  assert.equal(h.repeated, 2000)
  for (const {traces:t} of result.roles) {
    assert.equal(t.unmatched, 0)
    assert.equal(t.partial, false)
    assert.deepEqual(t.primary.counts, {stat:h.paths,map:h.paths,read:0,open:0})
    assert.deepEqual(t.secondary.counts, {stat:h.paths,map:0,read:0,open:0})
    assert.equal(t.primary.mark,'010')
    for (const lane of [t.primary,t.secondary]) {
      assert.equal(lane.extraStat,0)
      assert.equal(lane.recording,1)
      assert.equal(lane.fields,3)
      assert.equal(lane.operations, lane.data + lane.stats + lane.listed)
    }
  }
})

test('compare by virtual name without equating complete traces', () => {
  for (const [role,lane,more,only,stats] of [
    ['parent','primary',6,[19,1],[0,0]], ['helper','secondary',0,[5,0],[2,1]]
  ]) {
    const {icons,full:c} = result.comparison[role]
    const shared = c.equal + c.providerOnly + c.operationsOnly + c.both
    assert.equal(icons, 456 + more)
    for (const r of result.roles) assert.equal(r.traces[lane].additional,more)
    assert.deepEqual([c.leftOnly,c.rightOnly], only)
    assert.deepEqual([c.operationsOnly,c.both], stats)
    assert.equal(reference.traces[lane].paths, shared + c.leftOnly)
    assert.equal(candidate.traces[lane].paths, shared + c.rightOnly)
  }
})
