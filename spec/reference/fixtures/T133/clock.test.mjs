import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { test } from 'node:test'
import { clock, interval, markers, projection } from './clock.mjs'

const samples = Array.from({ length: 1446 }, (_, i) => 'L ' + [10*i,10*i+1,10*i+1,4,6,7].join(' '))
const load = ['# scfa load trace 2', ...samples, 'C 14419 14420 14420', 'D 14420 14420 1.0 0 1', ''].join('\n')
const data = []
const native = []
const header = 'model\tblueprint\tapi\targ\trule\tkind\tselector\tindex\tstatus'
const shot = ['uaa0203_lod0.scm','uaa0203','cfunc_UnitWeaponCreateProjectileL',
  '2','extended','string','Turret_Muzzle04','10','hit'].join('\t')
const fault = shot.replace('UnitWeaponCreateProjectile','CreateAttachedEmitter').replace('10\thit','-\terror')
for (let tick = 14200; tick <= 14449; tick++) {
  for (const phase of ['A','Z']) {
    data.push(['info: T133',phase,tick,1,'-1900123123','uel0001','false'].join('|'))
    native.push(['uel0001_lod0.scm','uel0001','cfunc_EntityIsValidBoneL','2','test','string',
      'T133_' + phase + '_' + tick,'-','miss'].join('\t'))
  }
}
const log = data.join('\n') + '\n'
const path = [fault, shot, shot, fault, shot, shot]
const trace = rows => Buffer.from([header,...rows,''].join('\r\n'))
const original = trace(path)
const expected = { rows: path.length, bytes: original.length, sha256: hash('sha256', original) }
const sequence = [fault, ...native.slice(0,400), shot, native[400], shot, fault, native[401], shot,
  ...native.slice(402,404), shot, ...native.slice(404)]
const select = (rows, events = log) => projection(trace(rows), expected, events, 'M')

test('the load samples on either side of beat 14400 use the advancing index', () => {
  const parsed = clock(load)
  assert.deepEqual(parsed.anchors.at(0), {index:14190, beat:14191, tick:14191})
  assert.deepEqual(parsed.anchors.at(-1), {index:14450, beat:14451, tick:14451})
  assert.deepEqual([parsed.loads,parsed.collections,parsed.dispatches], [1446,1,1])
  for (const row of ['L 14400 14400 14400 4 6 7', samples[1441], samples[1440].replace('14401 4','14400 4'), '']) {
    assert.throws(() => clock(load.replace(samples[1440], row)))
  }
})

test('an emitter or projectile request can have exact, adjacent or open timing bounds', () => {
  const { positions, requests } = select(sequence)
  assert.equal(positions.length, 500)
  assert.deepEqual(requests.map(r => [r.original,r.ordinal,r.status,r.lower,r.upper,r.relation]), [
    [1,1,'error',null,14200,'by check'],
    [2,402,'hit',14399,14400,'by check'],
    [3,404,'hit',14400,14400,'by check'],
    [4,405,'error',14400,14400,'by check'],
    [5,407,'hit',14400,14401,'open'],
    [6,410,'hit',14401,14402,'later']
  ])
  assert.deepEqual(interval(undefined,undefined), {lower:null,upper:null,relation:'unobserved'})
  assert.deepEqual(interval({tick:14449}), {lower:14449,upper:null,relation:'later'})
  assert.deepEqual(interval({tick:14400}), {lower:14400,upper:null,relation:'open'})
})

test('the silent task and ordinary recording retain every original selector', () => {
  const silent = log.replaceAll('false','skip')
  assert.deepEqual(markers(log, 'M'), markers(silent, 'S'))
  const clean = projection(original, expected, '', 'O')
  assert.deepEqual(projection(original, expected, silent, 'S'), clean)
  assert.equal(clean.positions.length, 0)
  assert.equal(clean.requests.length, 6)
  assert.ok(clean.requests.every(r => r.relation === 'unobserved'))
  assert.throws(() => projection(original, expected, log, 'O'))
  assert.throws(() => projection(original, expected, log, 'S'))
  assert.throws(() => select(path))
})

test('a probe must match the exact receiver, phase, position and result', () => {
  for (const bad of [log.replace(data[1] + '\n',''), log.replace('14200','14201'),
    log.replace('Z','A'), log.replace('-1900123123','-1900123122'), log.replace('false','true')]) {
    assert.throws(() => select(sequence, bad))
  }
  for (const bad of [
    sequence.toSpliced(1,2,native[1],native[0]),
    sequence.toSpliced(1,0,native[0]),
    sequence.toSpliced(2,1),
    sequence.with(1,native[0].replace('uel0001','ual0001')),
    sequence.with(1,native[0].replace('miss','hit')),
    sequence.toSpliced(0,1),
    sequence.with(0,fault.replace('uaa0203','xaa0305')),
    sequence.with(0,fault.replace('error','other'))
  ]) assert.throws(() => select(bad))
  assert.throws(() => projection(Buffer.from(trace(sequence).toString().replaceAll('\r\n','\n')), expected, log, 'M'))
})
