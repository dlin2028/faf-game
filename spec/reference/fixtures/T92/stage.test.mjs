import assert from 'node:assert/strict'
import {createHash, randomBytes} from 'node:crypto'
import {tmpdir} from 'node:os'
import {mkdtempSync, lstatSync, readFileSync, readdirSync, rmdirSync, unlinkSync} from 'node:fs'
import {join, resolve} from 'node:path'
import test from 'node:test'
import {build, stage} from './stage.mjs'

const dir = 'mount/maps/t92_probe.v0001'
const virtual = '/maps/t92_probe.v0001/t92_probe'
const map = 'mount' + virtual
const terrain = map + '.scmap'
const save = map + '_save.lua'
const scenario = map + '_scenario.lua'
const script = map + '_script.lua'
const names = ['match.lua', terrain, save, scenario, script]
const base = build('B')
const bytes = base.get(terrain)
const catalog = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url)))

test('the baseline carries the authored launch and all 16 markers', () => {
  assert.deepEqual([...base.keys()], names)
  const match = base.get('match.lua').toString()
  assert.match(match, /^MatchSeed=9821\nMatchConfig=\{GameMods=\{\},Observers=\{\},/)
  const body = match.match(/GameOptions=\{([^{}]+)\},PlayerOptions=/)[1].split(',')
  const options = catalog('fixtures/T01/settings.json').options
  assert.equal(body.length, 34)
  for (const [i, o] of options.entries()) {
    assert.equal(body[i], o.key + '=' + JSON.stringify(o.values[o.index - 1]))
  }
  assert.equal(body[33], 'ScenarioFile="' + virtual + '_scenario.lua"')
  assert.match(match, /PlayerName="Test1",Human=false,Civilian=false,AIPersonality="easy",Faction=1,Team=2,StartSpot=1/)
  assert.match(match, /PlayerName="Test2",Human=false,Civilian=false,AIPersonality="adaptive",Faction=2,Team=3,StartSpot=2/)
  const info = base.get(scenario).toString()
  assert.match(info, /teams=\{\{name="FFA",armies=\{"ARMY_1","ARMY_2"\}\}\}/)
  assert.deepEqual(info.match(/\/maps\/[^"]+/g), [terrain, save, script].map(s => s.slice(5)))
  assert.match(base.get(script).toString(), /function OnPopulate\(\)\s+setup\.InitializeArmies\(\)\s+end\s+function OnStart\(self\)\s+end\s*$/)
  const duel = catalog('scenario-duel.json')
  const text = base.get(save).toString()
  const rows = [...text.matchAll(/\["([^"]+)"\]=\{type=STRING\("([^"]+)"\),position=VECTOR3\(([^)]+)\),orientation=VECTOR3\(0,0,0\)([^}]*)\}/g)]
  assert.equal(rows.length, 16)
  assert.deepEqual(rows.map(([, id, , xyz]) => [id, ...xyz.split(',').map(Number)]),
    [...duel.starts, ...duel.mass, ...duel.hydrocarbon])
  for (const [i, row] of rows.entries()) {
    assert.equal(row[2], i < 2 ? 'Blank Marker' : i < 14 ? 'Mass' : 'Hydrocarbon')
    assert.equal(row[4], i < 2 ? '' : ',resource=BOOLEAN(true),size=FLOAT(' + (i < 14 ? 1 : 3) + '),amount=FLOAT(100)')
  }
})

test('format 60 has a bounded preview, a level grid, stored plane and empty tail', () => {
  const ints = at => bytes.readUInt32LE(at)
  const floats = at => bytes.readFloatLE(at)
  const zero = (lo, hi) => assert.ok(bytes.subarray(lo, hi).every(b => b === 0))
  assert.equal(bytes.length, 509704)
  assert.deepEqual([0, 4, 8, 12].map(ints), [0x1a70614d, 2, 0xbeeffeed, 2])
  assert.deepEqual([16, 20].map(floats), [256, 256])
  zero(24, 30)
  assert.equal(ints(30), 262272)
  assert.deepEqual([34, 38, 46, 50, 62].map(ints), [0x20534444, 124, 256, 256, 1])
  assert.ok(bytes.subarray(162, 262306).equals(Buffer.alloc(262144, Buffer.of(32, 64, 96, 255))))
  assert.deepEqual([262306, 262310, 262314].map(ints), [60, 256, 256])
  assert.equal(floats(262318), 1 / 128)
  for (let i = 0; i < 257 ** 2; i++) assert.equal(bytes.readUInt16LE(262322 + i * 2), 2048)
  zero(394420, 394521)
  assert.deepEqual([394521, 394525, 394529].map(floats), [15, 8, 5])
  zero(394533, 443986)
  assert.ok(bytes.subarray(443986, 509522).every(b => b === 1))
  zero(509522, bytes.length)
})

test('all isolated changes and combinations match their exact byte ranges', () => {
  const markers = base.get(save).toString()
  const shifted = markers.replace('48,16,128', '52,16,128')
  const lowered = markers.replace('48,16,128', '48,14,128')
  const resource = markers.replace('38.5,16,122.5', '42.5,16,122.5')
  const preview = Buffer.from(bytes)
  preview[162] = 33
  function patch(cx, cz) {
    const expected = Buffer.from(bytes)
    for (const [r, height] of [[6, 1984], [5, 1920], [4, 1856], [3, 1792]]) {
      for (let z = cz - r; z <= cz + r; z++) {
        for (let x = cx - r; x <= cx + r; x++) {
          expected.writeUInt16LE(height, 262322 + z * 514 + x * 2)
        }
      }
    }
    return expected
  }
  function water(data) {
    const enabled = Buffer.from(data)
    enabled[394520] = 1
    return enabled
  }
  const local = patch(48, 128)
  const remote = patch(128, 32)
  const variants = {
    B: [bytes, markers], T: [bytes, markers], P: [preview, markers], X: [bytes, shifted],
    D: [remote, markers], G: [local, markers], Y: [bytes, lowered], GY: [local, lowered],
    W: [water(bytes), markers], DW: [water(remote), markers], R: [bytes, resource],
    XDW: [water(remote), shifted],
  }
  for (const [arm, [grid, text]] of Object.entries(variants)) {
    const result = build(arm)
    assert.deepEqual([...result.keys()], names)
    for (const name of names) {
      const expected = name === terrain ? grid : name === save ? Buffer.from(text) : base.get(name)
      assert.ok(result.get(name).equals(expected), arm + ' ' + name)
    }
    assert.ok(!/scmp_|x1mp_/i.test(text))
  }
})

test('fresh private staging rejects unsafe names, unlisted arms and attempt reuse', () => {
  for (const tag of ['..', 'a/../b', 'XxX', 'a:b', 'app.', 'con', 'lpt2', 'z'.repeat(33)]) {
    assert.throws(() => stage('B', tag), /Invalid attempt tag/)
  }
  for (const id of ['BG', 'x', 'constructor', '']) assert.throws(() => build(id), /Unknown T92 arm/)
  const tag = 'selftest' + randomBytes(6).toString('hex')
  const home = mkdtempSync(join(tmpdir(), 'T92-'))
  const root = stage('T', tag, home)
  assert.equal(root, resolve(home, 'staged', tag))
  try {
    assert.throws(() => stage('G', tag, home), {code: 'EEXIST'})
    assert.deepEqual(readdirSync(root).sort(), ['manifest.json', 'match.lua', 'mount'])
    assert.deepEqual(readdirSync(join(root, 'mount')), ['maps'])
    assert.deepEqual(readdirSync(join(root, 'mount/maps')), ['t92_probe.v0001'])
    assert.deepEqual(readdirSync(join(root, dir)).sort(), names.slice(1).map(f => f.slice(dir.length + 1)))
    const receipt = JSON.parse(readFileSync(join(root, 'manifest.json')))
    assert.equal(receipt.arm, 'T')
    assert.equal(receipt.scenario, virtual + '_scenario.lua')
    assert.deepEqual(receipt.files.map(row => row.file), names)
    for (const row of receipt.files) {
      const path = join(root, row.file)
      assert.ok(lstatSync(path).isFile())
      const data = readFileSync(path)
      assert.equal(row.size, data.length)
      assert.equal(row.sha256, createHash('sha256').update(data).digest('hex'))
      assert.ok(data.equals(base.get(row.file)))
    }
  } finally {
    for (const file of [...names, 'manifest.json']) unlinkSync(join(root, file))
    for (const subdir of [dir, 'mount/maps', 'mount', '.']) rmdirSync(join(root, subdir))
    rmdirSync(join(home, 'staged'))
    rmdirSync(home)
  }
})
