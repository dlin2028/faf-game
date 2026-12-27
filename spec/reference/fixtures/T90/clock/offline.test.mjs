import assert from 'node:assert/strict'
import {test} from 'node:test'
import {resolve} from 'node:path'
import {inputs, clip, script, phases, sha256} from './generate.mjs'
import {checkLog} from './observe.mjs'
import {diagnostics} from './diagnostics.mjs'

const project = process.env.D2_PROJECT || resolve(import.meta.dirname, '../../../../..')
const kit = resolve(import.meta.dirname, 'unused-kit')
const offsets = (a, b) => [...a.keys()].filter(i => a[i] !== b[i])
const filesChanged = (a, b) => [...a.keys()].filter(k => k !== 'receipt.json' && !a.get(k).equals(b.get(k)))
const floats = (b, i, n) => Array.from({length:n}, (_,k) => {
  const value = b.readFloatLE(i + 4*k)
  assert.ok(Number.isFinite(value))
  return value === 0 ? 0 : value
})

function model(b, rest) {
  assert.equal(b.length, 2220)
  assert.equal(b.toString('ascii',0,4), 'MODL')
  assert.deepEqual([4,8,12,16,20,24,28,32,36,40,44].map(i => b.readUInt32LE(i)),
    [5,84,1,516,0,24,2148,36,0,0,4])
  assert.equal(b.toString('ascii',64,81), 'root\0tap\0aux\0cue\0')
  for (let j = 0; j < 4; j++) {
    const at = 84 + j*108
    const x = j === 1 ? rest : 0
    assert.deepEqual(floats(b,at,23), [1,0,0,0,0,1,0,0,0,0,1,0,x ? -x : 0,0,0,1,x,0,0,1,0,0,0])
    assert.equal(b.readUInt32LE(at+92), [64,69,73,77][j])
    assert.equal(b.readInt32LE(at+96), j ? 0 : -1)
  }
  for (let i = 0; i < 24; i++) {
    const v = 516 + i*68
    const [x,y,z] = floats(b, v, 3)
    assert.deepEqual([Math.abs(x),Math.abs(y-.25),Math.abs(z)], [.25,.25,.25])
    assert.equal(b.readUInt32LE(v+64), 0)
  }
  for (let i = 2148; i < b.length; i+=2) assert.ok(b.readUInt16LE(i) < 24)
}

function decode(b, variant) {
  assert.equal(b.length, 196)
  assert.equal(b.toString('ascii',0,4), 'ANIM')
  assert.deepEqual([4,8,16,20,24,28].map(i => b.readUInt32LE(i)), [5,2,2,32,0,40])
  assert.equal(b.readFloatLE(12),1)
  assert.equal(b.toString('ascii',32,40), variant === 'U' ? 'aux\0cue\0' : 'tap\0cue\0')
  for (const p of [68,132]) assert.equal(b.readBigUInt64LE(p), 0n)
  for (const p of [40,76,104,140,168]) {
    const x = p === 168 ? 8 : p === 140 && ['A','M'].includes(variant) ? 2 : 0
    assert.deepEqual(floats(b,p,7), [x,0,0,1,0,0,0])
  }
}

test('first changes only the promised bytes or the mask, with an additive root mount', async () => {
  const built = []
  for (const variant of 'UHAM') {
    const files = await inputs(project, 'first', variant, kit)
    built.push(files)
    assert.equal(files.size, 14)
    decode(files.get(clip), variant)
    assert.doesNotMatch(files.get(script).toString(), /@[A-Z]+@/)
  }
  const [u,h,a,m] = built
  const clock = await inputs(project, 'clock', 'U', kit)
  assert.deepEqual(filesChanged(clock,u), [script])
  assert.doesNotMatch(clock.get(script).toString(), /CreateUnit|Attach|Animator|Slider|GetPosition/)
  assert.match(u.get(script).toString(), /WaitTicks\(4\)/)
  for (const r of [0,2]) {
    const bp = u.get('mount/units/zbv900' + r + '/zbv900' + r + '_unit.bp')
    assert.match(bp.toString(), /VisionRadius = 2\b/)
  }
  const init = u.get('init.lua').toString()
  assert.deepEqual([...init.matchAll(/\/packages\/(\w+)\.nx2/g)].map(x => x[1]),
    ['effects','env','etc','loc','lua','meshes','projectiles','textures','units'])
  assert.equal(init.match(/mountpoint = "\/"/g).length, 11)
  assert.match(init, /"\/content", mountpoint = "\/" },\n    { dir = InitFileDir \.\. "\/mount"/)
  assert.match(u.get('match.lua').toString(), /\/maps\/binding_lab\.v0001\/binding_lab_scenario\.lua/)
  for (const r of [0,2]) model(u.get('mount/units/zbv900' + r + '/zbv900' + r + '_lod0.scm'),r)
  assert.deepEqual(filesChanged(u,h), [clip])
  assert.deepEqual(offsets(u.get(clip), h.get(clip)), [32,33,34])
  assert.deepEqual(filesChanged(h,a), [clip])
  assert.deepEqual(offsets(h.get(clip), a.get(clip)), [143])
  assert.deepEqual(filesChanged(a,m), [script])
  assert.equal(a.get(script).toString().replace('local masked = false', 'local masked = true'), m.get(script).toString())
  assert.throws(() => decode(a.get(clip).subarray(0,195),'A'))
  const missing = Buffer.from(h.get(clip))
  missing.writeFloatLE(NaN,140)
  assert.throws(() => decode(missing,'H'))
  const broken = Buffer.from(u.get('mount/units/zbv9002/zbv9002_lod0.scm'))
  broken.writeInt32LE(1,84+108+96)
  assert.throws(() => model(broken, 2))
})

test('controls occupy independent sites, attach requires H and reserve stays separate', async () => {
  await assert.rejects(inputs(project,'attach','A'), /Attachment requires H/)
  await assert.rejects(inputs(project,'clock','A'), /Clock requires U/)
  await assert.rejects(inputs(project,'first','X'), /Select U/)
  await assert.rejects(inputs(project,'unknown','U'), /Select first/)
  assert.deepEqual(phases.controls.map(c => c.z), [32,48,64,80,96,112])
  assert.deepEqual(Object.keys(phases).filter(p => phases[p].some(c => c.slide < 0)), ['reserve'])
  for (const phase of ['controls','attach']) {
    const files = await inputs(project, phase, 'H')
    const body = files.get(script).toString()
    assert.equal(files.size, 13)
    assert.ok(body.includes("local phase = '" + phase + "'"))
    assert.equal(body.includes('slide=-3'), false)
    assert.equal(body.match(/unit="zbv900[02]"/g).length, phase === 'controls' ? 6 : 1)
  }
})

// Synthetic rows only. Parallel workers may report in either order at the same tick.
const clockRows = [
  'start|5|5|5','start|5|5|4','begin|5|clock|0','start|5|5|2','start|5|5|3',
  'finish|6|5|2','pulse|6|clock|1','pulse|7|clock|2','finish|7|5|3',
  'finish|8|5|4','pulse|8|clock|3','pulse|9|clock|4','finish|9|5|5',
  'pulse|10|clock|5','pulse|11|clock|6','start|11|11|2','start|11|11|3',
  'start|11|11|4','start|11|11|5','start|11|11|7','finish|12|11|2','pulse|12|clock|7',
  'pulse|13|clock|8','finish|13|11|3','finish|14|11|4','pulse|14|clock|9',
  'pulse|15|clock|10','finish|15|11|5','pulse|16|clock|11','pulse|17|clock|12',
  'finish|17|11|7','pulse|18|clock|13','end|18|clock|13',
]
const clock = clockRows.map(row => 'info: D2V2|' + row).join('\r\n')

test('clock requires each same-tick group and unique elapsed intervals at both starts', () => {
  const result = checkLog(clock, 'clock','U')
  assert.equal(result.setupWait, 4)
  assert.equal(result.rows, 33)
  assert.equal(result.intervals.length, 9)
  assert.equal(result.qualifiedException, null)
  for (const [good,bad] of [
    ['finish|7|5|3', 'finish|8|5|3'],
    ['finish|14|11|4', 'finish|15|11|4'],
    ['finish|17|11|7','finish|18|11|7'],
    ['pulse|14|clock|9','pulse|13|clock|8'],
    ['start|5|5|5', 'start|6|5|5'],
    ['D2V2|end|18|clock|13', ''],
    ['D2V2|pulse|9|clock|4', ''],
    ['D2V2|begin|5', 'D2V1|begin|5'],
  ]) {
    assert.ok(clock.includes(good))
    assert.throws(() => checkLog(clock.replace(good, bad),'clock','U'))
  }
  assert.throws(() => checkLog(example('first','U'),'first','U'), /raw clock/)
  assert.throws(() => checkLog(example('first','U'),'first','U',{clock:clock + '\n' + clock}), /clock discrepancy/)
})

test('the exact signature and one contiguous traceback require a separate control', () => {
  const warning = 'warning: Fault in file /lua/SessionInit.lua : isolated test warning'
  const trace = '         stack traceback:'
  const control = warning + '\r\n' + trace + '\r\n'
  const examine = (raw,external) => diagnostics(raw,external,sha256(warning))
  const qualified = examine(control + clock, control)
  assert.equal(qualified.qualifiedException.count, 1)
  assert.equal(qualified.qualifiedException.control, sha256(control))
  assert.throws(() => diagnostics(control + clock,control), /Rejected diagnostic/)
  assert.throws(() => examine(control + clock), /separate matched control/)
  assert.equal(examine(clock).qualifiedException, null)
  assert.throws(() => examine(control + clock,'none'), /lacks/)
  assert.throws(() => examine(control + clock,control + clock), /own control/)
  for (const bad of [control + control, control + trace, control.replace('  stack',' stack'),
    control.replace('isolated','other'), control + 'error: callback', control + 'warning: VisionRadius too low']) {
    assert.throws(() => examine(control + clock,bad))
    assert.throws(() => examine(bad + '\r\n' + clock,control))
  }
  assert.throws(() => examine(clock + '\n' + control,control))
})

function example(phase, variant) {
  const rows = []
  const mark = (...fields) => rows.push('info: D2V2|' + fields.join('|'))
  const masked = variant === 'M'
  const cargo = phase === 'attach'
  const cases = phases[phase]
  const spawn = (label, id, x, z, serial) => {
    mark('spawn',5,label,id,x,z)
    mark('born',5,label,id,serial,1,x,16,z)
  }
  const pose = (c, age, tap, cue) => mark(age ? 'pose' : 'rest', 8+age, c.name, 64,16,c.z,0,0,0,1,
    64+tap,16,c.z,64+cue,16,c.z)
  mark('begin',5,phase,masked)
  cases.forEach((c,i) => spawn(c.name,c.unit,64,c.z,i+50))
  if (cargo) {
    spawn('follow','zbv9000',80,32,51)
    spawn('free','zbv9000',96,32,52)
  }
  for (const c of cases) {
    pose(c,0,Number(c.unit.at(-1)),0)
    mark('armed',8,c.name,c.slide,c.order,c.overwrite,c.disable,masked)
  }
  const last = cargo ? 6 : 4
  for (let age = 1; age <= last; age++) {
    const tick = 8 + age
    const time = Math.min(age/2,1)
    for (const c of cases) {
      if (age === 2) mark('wake',tick,c.name)
      mark('clock',tick,c.name,age,time,time,1)
      const off = c.disable && time === 1
      const skip = variant === 'U' || masked || off || age > 4
      const key = variant === 'A' ? 2*time : 0
      const tap = skip ? Number(c.unit.at(-1))+c.slide : key + (c.overwrite && c.order === 1 ? 0 : c.slide)
      pose(c,age,tap,off ? 0 : 8*time)
      if (cargo) {
        mark('child',tick,'follow','owner',age === 6 ? 70 : 64,16,32)
        mark('child',tick,'free',age > 4 ? 'self' : 'owner',64,16,32)
        if (age === 4) mark('release',tick,c.name,true)
      }
    }
  }
  mark('end',8+last,phase)
  return rows.join('\r\n')
}

test('controller predictions still require cue, time, completion and settled origins', () => {
  for (const phase of ['first','controls']) {
    for (const variant of 'UHAM') {
      const report = checkLog(example(phase, variant), phase, variant, {clock})
      assert.equal(report.samples.length, phase === 'controls' ? 24 : 4)
    }
  }
  const report = checkLog(example('attach','H'), 'attach','H', {clock})
  assert.equal(report.children.length, 12)
  assert.deepEqual(report.children.at(-1), [14,'free','self',64,16,32])
  assert.deepEqual(report.wakes, {cargo:10})
})

test('the first bad or missing event invalidates a trace, including a false release', () => {
  const raw = example('attach','H')
  const reject = (a,b) => {
    assert.ok(raw.includes(a), a)
    assert.throws(() => checkLog(raw.replace(a,b),'attach','H',{clock}), /First discrepancy/)
  }
  reject('born|5|free|zbv9000|52', 'born|5|free|zbv9000|51')
  reject('armed|8|cargo', 'armed|7|cargo')
  reject('pose|9|cargo|64', 'pose|9|cargo|63')
  reject('clock|9|cargo|1|0.5', 'clock|9|cargo|1|1')
  reject('clock|9|cargo', 'clock|10|cargo')
  reject('wake|10|cargo', 'wake|11|cargo')
  reject('info: D2V2|wake|10|cargo', '')
  reject('clock|10', 'wake|10|cargo\ninfo: D2V2|clock|10')
  reject('68|16|32', '64|16|32')
  reject('release|12|cargo|true', 'release|12|cargo|false')
  reject('child|14|free|self|64', 'child|14|free|self|70')
  reject('child|14|free|self', 'child|14|free|owner')
  reject('child|14|follow|owner|70', 'child|14|follow|owner|64')
  reject('child|12|free|owner|64', 'child|12|free|owner|NaN')
  reject('end|14', 'end|13')
  for (const bad of ['', raw + '\n' + raw, raw + '\nwarning: Fault running lua script']) {
    assert.throws(() => checkLog(bad,'attach','H',{clock}), /First discrepancy|Rejected diagnostic/)
  }
  assert.throws(() => checkLog(example('first','U'),'first','H',{clock}), /pose\|9\|basic/)
})
