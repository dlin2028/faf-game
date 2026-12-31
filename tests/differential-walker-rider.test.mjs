import assert from 'node:assert/strict'
import test from 'node:test'
import { decode, table } from './helpers/weapon-models.mjs'

const read = file => table('T523/' + file)
const trials = read('trials')
const group = run => trials.filter(t => t.run === run)
const sum = (rows, keys) => keys.map(k => rows.reduce((n,r) => n + Number(r[k]), 0))

test('T523 pins both scripts on the same seat and distinguishes live agreement from marker agreement', () => {
  const pairs = read('pairs'), native = read('native')
  assert.deepEqual(pairs.map(r => r.groups), ['429,430','429,430','428,430','427,430'])
  assert.equal(native.length, 8)
  for (const row of pairs) {
    assert.deepEqual([row.seat,row.attached,row.detached], ['Attachpoint_Lrg_01','41','250'])
    const runs = group('base').filter(t => t.family === row.family)
    assert.deepEqual(runs.map(t => t.id), [row.probe.slice(0,-1)+'a',row.probe])
    for (const t of runs) {
      const source = native.find(s => s.id === t.id)
      assert.deepEqual([source.scriptSHA256,source.nativeSHA256], [t.scriptSHA256,t.replaySHA256])
      assert.deepEqual([+source.changedStates,+source.changedChecks,+source.wrong,+source.distinct,+source.lastReport],
        [0,0,0,11,500])
      assert.deepEqual([t.group,t.manifestSHA256], [row.groups.split(',')[0],
        t.id === row.probe ? row.probeManifestSHA256 : row.ordinaryManifestSHA256])
    }
  }
  const base = group('base')
  assert.deepEqual(sum(base, ['live','ordered','statesDiff','checksDiff','viewsDiff','entriesDiff','markerDiff']),
    [2,1,1254,26,1254,1254,5658])
  assert.deepEqual(base.filter(t => t.id.endsWith('-p')).map(t => [t.firstMarker,t.first,t.firstCheck]),
    [['265','272','300'],['265','272','300'],['265','-','-'],['265','274','300']])
  const all = group('b-all')
  assert.deepEqual(sum(all, ['states','checks','views','entries','markers','calls']), [4008,88,4008,37648,13014,197])
  assert.deepEqual(sum(all, ['live','ordered','strict','markerDiff','native']), [8,8,0,0,0])
  for (const row of trials) {
    const original = base.find(t => t.id === row.id)
    for (const key of ['group','pin','scriptSHA256','replaySHA256','manifestSHA256'])
      assert.equal(row[key], original[key])
  }
})

function branches(prefix) {
  const draws = read(prefix+'helper-draws')
  const results = []
  for (const [id,[a,b]] of Map.groupBy(read(prefix+'first-branch'), r => r.id)) {
    const sequence = side => draws.filter(r => r.id === id && r.side === side)
    const ref = sequence(a.side), other = sequence(b.side)
    const fields = r => [r.ordinal,r.tick,r.helper,r.lowBits,r.highBits,r.valueBits]
    const n = +a.changedDraw - 1
    assert.deepEqual(ref.slice(0,n).map(fields), other.slice(0,n).map(fields))
    for (const [row,actual] of [[a,ref[n]],[b,other[n]]]) {
      assert.deepEqual(fields(actual), [row.changedDraw,row.tick,row.helper,row.lowBits,row.highBits,row.valueBits])
      const y = decode(row.measuredXYZ)[1]
      const surface = decode(row.surface)[0]
      assert.equal(surface, 12)
      assert.equal(y > surface, row.derivedSide === 'above')
      assert.equal(row.helper, y > surface ? 'GetRandomFloat' : 'GetRandomInt')
    }
    assert.notEqual(a.derivedSide,b.derivedSide)
    results.push([+a.tick,a.path,n+1])
  }
  return results
}

test('T523 identifies the exact draw where a lifetime replaces a wait or a wait replaces a lifetime', () => {
  assert.deepEqual(branches(''), [[265,'0',13],[273,'0',25],[294,'0/1/5',45],[296,'0/1/2',47]])
  assert.deepEqual(branches('torso/'), [[290,'0/1/3',42],[280,'0/1/6',32],[267,'0/1/3',17]])
  assert.deepEqual(sum(read('pitch-fit'), ['total','omitPitch','reverseRotationOrder','pitchAfterAction']), [96,0,42,96])
  assert.deepEqual(sum(read('body-fit'), ['rows','currentBodyFit','selectedFit']), [21798,21414,21798])
  for (const r of read('sinkers')) assert.equal(r.calculatedXYZ_WXYZ, r.measuredXYZ_WXYZ)
})

test('T523 matching the helper and torso alone introduces a live failure on death 428', () => {
  for (const [,rows] of Map.groupBy(read('torso/first-chain'), r => r.id)) {
    assert.equal(rows.length, 6)
    const [root,torso,leg,otherRoot,otherTorso,otherLeg] = rows
    for (const [a,b] of [[root,otherRoot],[torso,otherTorso]]) {
      assert.equal(a.calculatedWorldXYZ_WXYZ, b.calculatedWorldXYZ_WXYZ)
      assert.equal(a.measuredXYZ, b.measuredXYZ)
    }
    assert.equal(leg.slot,otherLeg.slot)
    assert.notEqual(leg.deathKey,'-')
    assert.equal(otherLeg.deathKey,'-')
    assert.notEqual(leg.measuredXYZ, otherLeg.measuredXYZ)
  }
  assert.deepEqual(group('b-torso').map(r => [+r.group,+r.first,+r.statesDiff,+r.checksDiff]),
    [[428,283,218,5],[428,283,218,5],[427,275,219,4],[427,275,219,4]])
})
