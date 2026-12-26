import assert from 'node:assert/strict'
import { linkSync, mkdirSync, mkdtempDisposableSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkGenerated } from './check-generated.mjs'
import { checkDds } from './generated-dds.mjs'
import { checkSca, checkScm } from './generated-models.mjs'
import { checkProp } from './generated-prop.mjs'

function words(bytes, offset, ...values) {
  for (const value of values) {
    bytes.writeUInt32LE(value, offset)
    offset += 4
  }
}

function floats(bytes, offset, ...values) {
  for (const value of values) {
    bytes.writeFloatLE(value, offset)
    offset += 4
  }
}

function mutations(check, valid, changes) {
  check(valid)
  for (const [description, edit] of Object.entries(changes)) {
    const copy = Buffer.from(valid)
    edit(copy)
    assert.throws(() => check(copy), new RegExp(description, 'i'), description)
  }
}

const mesh = {
  version: 5, bone_count: 2,
  names: [{ index: 1, name: 'tip' }], numeric: [0, 1], misses: ['x'], children: [],
}

function model() {
  const b = Buffer.alloc(498)
  b.write('MODL')
  words(b, 4, 5, 72, 2, 288, 0, 3, 492, 3, 0, 0, 2)
  b.write('r\0tip\0', 64)
  for (const start of [72, 180]) {
    for (const i of [0, 20, 40, 60, 76]) floats(b, start + i, 1)
    words(b, start + 92, start === 72 ? 64 : 66, start === 72 ? 0xffffffff : 0)
  }
  floats(b, 180 + 52, -2)
  floats(b, 180 + 68, 2)
  for (const [i, pos] of [[0, 2, 0], [1, 2, 0], [0, 3, 0]].entries()) {
    floats(b, 288 + 68 * i, ...pos)
    b[288 + 68 * i + 64] = 1
  }
  b.writeUInt16LE(1, 494)
  b.writeUInt16LE(2, 496)
  return b
}

test('SCM checks the independent rigid vector and each damaged section', () => {
  const check = b => checkScm(mesh, b)
  mutations(check, model(), {
    signature: b => b.write('ANIM'),
    version: b => words(b, 4, 4),
    'bone count': b => words(b, 44, 1),
    'skin count': b => words(b, 12, 3),
    'vertex count': b => words(b, 24, 2),
    'index count': b => words(b, 32, 4),
    'section': b => words(b, 16, 284),
    'offset': b => words(b, 28, 491),
    'optional': b => words(b, 36, 1),
    'reserved': b => words(b, 60, 1),
    'duplicate': b => b.write('r\0', 66),
    'ASCII': b => { b[64] = 0xff },
    'empty': b => { b[64] = 0 },
    'terminator': b => b.fill(65, 69, 72),
    'name offset': b => words(b, 180 + 92, 64),
    'parent': b => words(b, 180 + 96, 1),
    'rotation': b => floats(b, 180 + 76, 0.9),
    'rest': b => floats(b, 180 + 52, 2),
    'basis': b => floats(b, 72, -1),
    'finite': b => floats(b, 424 + 60, NaN),
    'skin index': b => { b[288 + 64] = 2 },
    'triangle': b => b.writeUInt16LE(3, 496),
    'slot 1': b => b.write('Tip', 66),
    'absent': b => b.write('x', 64),
  })
  assert.throws(() => check(model().subarray(0, 497)), /section/)
})

test('SCM permits unmeasured names, rotations, and nonskin slots', () => {
  const b = model()
  b.write('X', 64)
  floats(b, 72, 0, -1, 0, 0, 1, 0)
  floats(b, 72 + 20, 0)
  floats(b, 72 + 76, Math.SQRT1_2, 0, 0, Math.SQRT1_2)
  b.copy(b, 180, 72, 72 + 48)
  words(b, 12, 1)
  for (const i of [0, 1, 2]) b[288 + 68 * i + 64] = 0
  checkScm(mesh, b)
})

test('SCM tests split labels separately and bounds every numeric index', () => {
  const expected = { ...mesh, names: [], children: [{ index: 1, label: 'u_1' }] }
  const b = model()
  assert.throws(() => checkScm(expected, b), /split/)
  b.write('u_1', 66)
  checkScm(expected, b)
  for (const i of [-1, 2]) {
    assert.throws(() => checkScm({ ...expected, numeric: [0, i] }, b), /numeric/)
  }
})

function clip(tracks = 1) {
  const a = tracks === 1 ? 36 : 40
  const b = Buffer.alloc(a + 28 + 2 * (8 + 28 * tracks))
  b.write('ANIM')
  words(b, 4, 5, 2)
  floats(b, 12, 1)
  words(b, 16, tracks, 32, 0, a)
  b.write(tracks === 1 ? 'tip\0' : 'tip\0r\0', 32)
  floats(b, a + 12, 1)
  for (let f = 0; f < 2; f++) {
    for (let t = 0; t < tracks; t++) {
      const k = a + 28 + f * (8 + 28 * tracks) + 8 + t * 28
      floats(b, k, 0, f ? 4 : 2, 0, t ? -1 : 1)
    }
  }
  return b
}

test('SCA checks the independent two-frame clip, exact duration and all tracks', () => {
  const entry = { version: 5, frame_count: 2, duration_seconds: '1' }
  const check = b => checkSca(entry, b)
  mutations(check, clip(), {
    signature: b => b.write('MODL'),
    version: b => words(b, 4, 6),
    'frame count': b => words(b, 8, 1),
    'duration': b => words(b, 12, 0x3f800001),
    'track count': b => words(b, 16, 0),
    'section': b => words(b, 16, 0xffffffff),
    'offset': b => words(b, 20, 31),
    'reserved': b => words(b, 24, 1),
    'terminator': b => { b[35] = 97 },
    'initial': b => floats(b, 36, 1),
    'prefix': b => floats(b, 100, 2),
    'finite': b => floats(b, 112, Infinity),
    'rotation': b => floats(b, 120, 0),
    'sign': b => floats(b, 120, -1),
  })
  assert.throws(() => check(clip().subarray(0, 135)), /section/)
  mutations(check, clip(2), {
    duplicate: b => b.write('tip\0', 36),
    'finite': b => floats(b, b.length - 4, NaN),
  })
  const rounded = clip()
  floats(rounded, 12, 2.8)
  checkSca({ ...entry, duration_seconds: '2.7999999523162841796875' }, rounded)
})

const image = { vpath: '/textures/t.dds', width: 7, height: 5, mip_count: 3, format: 'DXT1' }

function dds() {
  const b = Buffer.alloc(128 + 32 + 8 + 8)
  b.write('DDS ')
  words(b, 4, 124, 0xa1007, 5, 7, 32, 0, 3)
  words(b, 76, 32, 4)
  b.write('DXT1', 84)
  words(b, 108, 0x401008)
  return b
}

test('DDS validates headers and the last partial block at each mip', () => {
  const check = b => checkDds(image, b)
  mutations(check, dds(), {
    signature: b => b.write('DDS!'),
    'header size': b => words(b, 4, 128),
    'pixel format size': b => words(b, 76, 28),
    'flags': b => words(b, 8, 0),
    'width': b => words(b, 16, 8),
    'height': b => words(b, 12, 6),
    'mip': b => words(b, 28, 2),
    'encoding': b => b.write('DXT5', 84),
    'linear size': b => words(b, 20, 8),
    'cube': b => words(b, 112, 0xfe00),
    'depth': b => words(b, 112, 0x200000),
  })
  assert.throws(() => check(dds().subarray(0, -1)), /payload/)
  for (const format of ['DXT3', 'DXT5']) {
    const bytes = Buffer.concat([dds(), Buffer.alloc(48)])
    bytes.write(format, 84)
    words(bytes, 20, 64)
    checkDds({ ...image, format }, bytes)
    assert.throws(() => checkDds({ ...image, format }, bytes.subarray(0, -1)), /payload/)
  }
})

test('DDS validates cursor masks, A8 and three-byte BGR', () => {
  const cursor = { vpath: '/textures/ui/common/game/cursors/test.dds', width: 32, height: 32, mip_count: 1, format: 'B8G8R8A8' }
  const b = Buffer.alloc(128 + 4096)
  b.write('DDS ')
  words(b, 4, 124, 0x100f, 32, 32, 128)
  words(b, 76, 32, 0x41, 0, 32, 0xff0000, 0xff00, 0xff, 0xff000000, 0x1000)
  mutations(bytes => checkDds(cursor, bytes), b, {
    'pitch': c => words(c, 20, 96),
    'encoding': c => words(c, 80, 0x40),
    'masks': c => words(c, 92, 0xff),
    'alpha': c => words(c, 104, 0),
    'cursor': c => words(c, 112, 0xfe00),
  })
  words(b, 20, 96)
  words(b, 80, 0x40, 0, 24, 0xff0000, 0xff00, 0xff, 0)
  checkDds({ ...cursor, vpath: '/textures/rgb.dds', format: 'B8G8R8' }, b.subarray(0, 128 + 3072))
  words(b, 20, 32)
  words(b, 80, 2, 0, 8, 0, 0, 0, 0xff)
  checkDds({ ...cursor, vpath: '/textures/a.dds', format: 'A8' }, b.subarray(0, 128 + 1024))
})

test('DDS counts declared faces, arrays and volume slices without inferring topology', () => {
  const entry = { ...image, height: 7 }
  const cube = Buffer.concat([dds(), Buffer.alloc(5 * 48)])
  words(cube, 12, 7)
  words(cube, 112, 0xfe00)
  checkDds(entry, cube)
  assert.throws(() => checkDds(entry, cube.subarray(0, -1)), /payload/)
  const array = Buffer.concat([dds(), Buffer.alloc(20 + 48)])
  array.write('DX10', 84)
  words(array, 128, 71, 3, 0, 2, 0)
  checkDds(image, array)
  assert.throws(() => checkDds(image, array.subarray(0, -1)), /payload/)
  const volume = Buffer.concat([dds(), Buffer.alloc(32)])
  words(volume, 8, 0x8a1007)
  words(volume, 24, 2)
  words(volume, 112, 0x200000)
  checkDds(image, volume)
  assert.throws(() => checkDds(image, volume.subarray(0, -1)), /payload/)
})

const prop = { vpath: '/props/defaultwreckage/defaultwreckage_prop.bp', authored: ['RECLAIMABLE'] }
const source = `-- A literal registration
PropBlueprint {
  ScriptClass = "Wreckage", ScriptModule = '/lua/wreckage.lua',
  Categories = { 'RECLAIMABLE', },
  SizeX = .3, SizeY = 1e-1, SizeZ = 0.50, CollisionShape = 'COLSHAPE_Box',
  Defense = { Health=50, MaxHealth=50 }, Economy = { ReclaimMassMax=1 },
  Display = { MeshBlueprint='defaultwreckage_mesh' }, LifeBarRender=false,
}
`

test('wreckage accepts one literal registration and checks values at the right level', () => {
  const check = text => checkProp(prop, Buffer.from(text))
  check(source)
  check(source.replace('PropBlueprint {', 'PropBlueprint ({').replace("'RECLAIMABLE'", "[1]='RECLAIMABLE'") + ');')
  for (const [from, to, reason] of [
    ['PropBlueprint', 'UnitBlueprint', /PropBlueprint/],
    ["'RECLAIMABLE'", "'RECLAIMABLE','OBSTRUCTSBUILDING'", /Categories/],
    ["'RECLAIMABLE'", "'reclaimable'", /Categories/],
    ["'RECLAIMABLE'", "['1']='RECLAIMABLE'", /key/],
    ['Categories =', 'Other =', /Categories/],
    ['SizeX = .3', 'SizeX=.2, SizeX=.3', /duplicate/],
    ['SizeX = .3', 'SizeX=.2', /SizeX/],
    ['COLSHAPE_Box', 'COLSHAPE_Sphere', /CollisionShape/],
    ['Health=50', 'Health=0', /Health/],
    ['ReclaimMassMax=1', 'ReclaimMassMax=0', /ReclaimMassMax/],
    ['false', '0', /LifeBarRender/],
    ['Wreckage', 'wreckage', /ScriptClass/],
    ['wreckage.lua', 'other.lua', /ScriptModule/],
    ['defaultwreckage_mesh', 'other', /MeshBlueprint/],
    ['.3', 'dofile("ignored")', /literal/],
  ]) assert.throws(() => check(source.replace(from, to)), reason)
  assert.throws(() => check(source + source), /one PropBlueprint/)
  assert.throws(() => check('-- ' + source.replaceAll('\n', ' ')), /PropBlueprint/)
  assert.throws(() => check('\ufeff' + source), /UTF-8/)
  assert.throws(() => checkProp(prop, Buffer.from([255])), /utf-8/i)
})

function fixture(t) {
  const tmp = mkdtempDisposableSync(join(process.cwd(), '.inventory-test-'))
  t.after(() => tmp.remove())
  const path = rel => join(tmp.path, rel)
  const root = path('content')
  const files = [
    image, { ...mesh, vpath: '/meshes/t one.scm' },
    { version: 5, frame_count: 2, duration_seconds: '1', vpath: '/meshes/t.sca' }, prop,
  ].map(f => ({ ...f, role: 'stat', family: f.vpath.split('.').at(-1) }))
  const retained = [{ vpath: '/units/t.scm' }]
  const write = (rel, data) => writeFileSync(join(root, rel), data)
  mkdirSync(join(root, 'meshes'), { recursive: true })
  mkdirSync(join(root, 'props/defaultwreckage'), { recursive: true })
  write('meshes/t one.scm', model())
  write('meshes/t.sca', clip())
  write(prop.vpath, source)
  return { root, path, write, run: (...exclude) => checkGenerated(root, { files, retained }, exclude) }
}

test('filesystem matches full paths and checks all families, including presence-only files', t => {
  const { root, run, write } = fixture(t)
  mkdirSync(join(root, 'textures'))
  assert.match(run().issues.join(), /missing.*textures\/t\.dds/)
  write('textures/t.dds', dds())
  assert.deepEqual(run(), { checked: { dds: 1, scm: 1, sca: 1, bp: 1 }, excluded: [], issues: [] })
  write('textures/t.dds', dds().subarray(0, -1))
  write('meshes/t.sca', model())
  write('meshes/t one.scm', clip())
  write(prop.vpath, ' ')
  const { issues } = run()
  assert.equal(issues.length, 4)
  for (const reason of [/t\.dds.*payload/, /t\.sca.*signature/, /t one\.scm.*signature/, /prop\.bp.*PropBlueprint/]) {
    assert.match(issues.join(), reason)
  }
})

test('unlisted roots require explicit exclusion and retained roots cannot be excluded', t => {
  const { root, run, write } = fixture(t)
  mkdirSync(join(root, 'textures'))
  write('textures/t.dds', dds())
  mkdirSync(join(root, 'unrelated'))
  write('unrelated/ignored.txt', 'outside scope')
  assert.match(run().issues.join(), /unexpected.*unrelated/)
  assert.deepEqual(run('unrelated').excluded, ['unrelated'])
  assert.deepEqual(run('unrelated').issues, [])
  for (const key of ['units', 'textures', '..', 'textures/t.dds']) assert.throws(() => run(key), /exclude/)
  mkdirSync(join(root, 'units'))
  write('units/t.scm', model())
  write('textures/alias.dds', dds())
  const { issues } = run('unrelated')
  assert.match(issues.join(), /unexpected.*units/)
  assert.match(issues.join(), /unexpected.*alias/)
})

test('the enumerated directory name must match even on case-insensitive hosts', t => {
  const { root, run } = fixture(t)
  mkdirSync(join(root, 'Textures'))
  assert.match(run().issues.join(), /unexpected.*Textures/)
})

test('junctions and directory symlinks cannot satisfy expected directories', t => {
  const { root, run, path } = fixture(t)
  mkdirSync(path('other'))
  symlinkSync(path('other'), join(root, 'textures'), process.platform === 'win32' ? 'junction' : 'dir')
  assert.match(run().issues.join(), /link.*textures/)
})

test('files cannot be directories or aliases', t => {
  const { root, run, path } = fixture(t)
  mkdirSync(join(root, 'textures/t.dds'), { recursive: true })
  linkSync(join(root, 'meshes/t.sca'), path('alias'))
  const { issues } = run()
  assert.match(issues.join(), /regular file.*t\.dds/)
  assert.match(issues.join(), /alias.*t\.sca/)
})
