import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import {
  constants, copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync,
  readdirSync, renameSync, writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { neroxisSurfaces } from '../paint/neroxis/index.mjs'
import { hostSurfaces } from '../paint/neroxis/host.mjs'
import { guestScorch, playerSurfaces } from '../paint/neroxis/player.mjs'
import { encodeDDS, Raster } from '../paint/reproduction/reproduce.mjs'
import { catalog as desktop, physical, pinned, separate, verify } from './desktop.mjs'

const spec = dirname(import.meta.dirname)
const serialize = value => JSON.stringify(value, null, 2) + '\n'
const digest = data => hash('sha256', data)
const plateau = {
  file: 'reference/fixtures/T525/map.json', title: 'Syrtis Plateau',
  pin: '5c7e11de9c2f80cd5436e832df281aca1fb1418ca001f30a425e7086a8034fc9',
}
const six = {
  file: 'reference/fixtures/T538/map.json', title: 'Syrtis Six',
  pin: 'ddb34657f51bd7d1cdf2fc9fa4ba4fb675a74fe16476c3ea30bcd5ba1e449b57',
}
const eight = {
  file: 'reference/fixtures/T547/map.json', title: 'Syrtis Eight',
  pin: '2e519297e447382d6667375f2e24c8fd2beca244795d36eb593c37040f636c50',
}
const original = {
  edition: 'sim-108', fields: [plateau], images: 41, imageBytes: 21741940,
  manifestHash: '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4',
}
const library = {
  edition: 'sim-114', fields: [plateau, six, eight], images: 42, imageBytes: 22528500,
  manifestHash: 'afd5536e0fb91d785558325f51f9e94c66833fcca16c576f6ca20c1a1b953766',
}

const library116 = {
  ...library,
  edition: 'sim-116',
  manifestHash: '7c264e4e2c4be32578e4005b926e5b4b582734b993f29a1329ad658b60d4cfb7',
}

const library118 = {
  ...library,
  edition: 'sim-118',
  fields: [...library.fields,
    { file: 'reference/fixtures/T599/10/map.json', title: 'Syrtis Ten',
      pin: 'be4d3a52ad74b8eefabd9a29af400e80a3c0f6b47c903fab9136303a72add424' },
    { file: 'reference/fixtures/T599/12/map.json', title: 'Syrtis Twelve',
      pin: '52c5b9d1cf796a77c9af8ac4ce19c481e7a6dc4c9b4b8083bde218310d87657d' },
    { file: 'reference/fixtures/T599/14/map.json', title: 'Syrtis Fourteen',
      pin: 'fe7e46b00210f2ddeee03832ff59d5db09545cbb018ad2ffd3d588cff21990ae' },
    { file: 'reference/fixtures/T599/16/map.json', title: 'Syrtis Sixteen',
      pin: '5d1e725da4c5a675e8b9d499d27fec83b6ff1429ad4183bbc9497349b0d4cf13' },
  ],
  manifestHash: 'ec32011295a557afad488ed56ad129f01c36b99212d58fe2d18c95b9b9f99c6a',
}

const library120 = {
  ...library118,
  edition: 'sim-120',
  manifestHash: 'f1e50e9ae3606af83435640f207cd6e31e1b037ad706467e0342a727f1a5fa09',
}

const library124 = {
  ...library120,
  edition: 'sim-124',
  manifestHash: '195ec8a84ea02eff83cce16ccff8001fb1c1c91b97969272a335649f7bfcdcf3',
}

const library129 = {
  ...library124,
  edition: 'sim-129',
  manifestHash: 'c156c75981d081817db8c9e2fd20c41c3b5795a7f913e3e5ff10369cf711acdd',
}

const library132 = {
  ...library129,
  edition: 'sim-132',
  manifestHash: '7dc6290424615d2f939d0839a8c56575e32d85a7f36063d0cdfa0b748c6395ed',
}

function field({file, pin}) {
  return JSON.parse(pinned(file, pin))
}

// Validate exact directory listings as well as file identities. Opening a
// known path alone would accept case aliases on Windows and miss extra data.
export const readField = directory => readMap(directory, plateau)

function readMap(directory, descriptor) {
  const root = physical(directory)
  const { mapName, files } = field(descriptor)
  const expected = new Map(files.map(file => [mapName + '/' + file.path, file]))
  const directories = new Set([mapName, mapName + '/env', mapName + '/env/decals'])
  const data = new Map()
  function visit(folder, prefix) {
    for (const name of readdirSync(folder)) {
      const path = prefix + name
      const location = join(folder, name)
      if (directories.has(path)) {
        visit(physical(location), path + '/')
      } else {
        const file = expected.get(path)
        assert(file, 'Unexpected map entry ' + path)
        const buffer = readFileSync(physical(location, 'file'))
        assert(file.bytes === buffer.length && file.sha256 === digest(buffer), 'Changed map file ' + path)
        data.set('content/maps/' + path, buffer)
        expected.delete(path)
      }
    }
  }
  visit(root, '')
  assert(!expected.size, 'Missing map file ' + expected.keys().next().value)
  return data
}

function paint(profile) {
  const rows = [
    ...neroxisSurfaces(encodeDDS),
    ...playerSurfaces(encodeDDS, Raster),
    ...guestScorch(encodeDDS, Raster),
  ]
  if ([library,library116,library118,library120,library124,library129,library132].includes(profile)) rows.push(...hostSurfaces(encodeDDS, Raster))
  const images = new Map(rows.map(([path, bytes]) => ['content' + path, bytes]))
  assert.equal(rows.length, profile.images)
  assert.equal(images.size, profile.images)
  assert.equal(rows.reduce((sum, [, bytes]) => sum + bytes.length, 0), profile.imageBytes)
  return images
}

function extend(profile, base, images) {
  const revision = 'reproduction-' + profile.edition + '-syrtis'
  const files = base.files.slice()
  const scenarios = base.scenarios.slice()
  function add(path, bytes, sha256, reference) {
    files.push({ path, bytes, sha256, source: 'reproduction', reference, revision })
  }
  for (const row of profile.fields) {
    const { mapName: id, parameters, files: map } = field(row)
    const folder = '/maps/' + id + '/'
    for (const { path, bytes, sha256 } of map) add('content' + folder + path, bytes, sha256, 'spec/' + row.file)
    scenarios.push({
      id, title: row.title, scenarioFile: folder + id + '_scenario.lua', slots: parameters.spawnCount,
    })
  }
  for (const [path, data] of images) add(path, data.length, digest(data), 'spec/paint/neroxis')
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  assert.equal(files.length, 6561 + profile.fields.length * 7 + profile.images)
  assert.equal(new Set(files.map(f => f.path.toLowerCase())).size, files.length)
  const manifest = { ...base, revision, scenarios, files }
  assert.equal(digest(serialize(manifest)), profile.manifestHash, 'Wrong Syrtis installation manifest')
  return manifest
}

export function catalog() {
  return extend(original, desktop(original.edition), paint(original))
}

export function libraryCatalog() {
  return extend(library, desktop(library.edition), paint(library))
}

export function catalog116() {
  return extend(library116, desktop(library116.edition), paint(library116))
}

export function catalog118() {
  return extend(library118, desktop(library118.edition), paint(library118))
}

export function catalog120() {
  return extend(library120, desktop(library120.edition), paint(library120))
}

export function catalog124() {
  return extend(library124, desktop(library124.edition), paint(library124))
}

export function catalog129() {
  return extend(library129, desktop(library129.edition), paint(library129))
}

export function catalog132() {
  return extend(library132, desktop(library132.edition), paint(library132))
}

function checkProfile(profile, directory) {
  const root = physical(directory)
  const bytes = readFileSync(physical(join(root, 'manifest.json'), 'file'))
  assert.equal(digest(bytes), profile.manifestHash, 'Wrong Syrtis installation manifest')
  return verify(JSON.parse(bytes), root, false)
}

export const check = directory => checkProfile(original, directory)
export const checkThree = directory => checkProfile(library, directory)
export const check116 = directory => checkProfile(library116, directory)
export const check118 = directory => checkProfile(library118, directory)
export const check120 = directory => checkProfile(library120, directory)
export const check124 = directory => checkProfile(library124, directory)
export const check129 = directory => checkProfile(library129, directory)
export const check132 = directory => checkProfile(library132, directory)

export function install(independent, fields, output) {
  return build(original, independent, [fields], output)
}

export function installThree(independent, first, second, third, output) {
  return build(library, independent, [first, second, third], output)
}

export function install116(independent, first, second, third, output) {
  return build(library116, independent, [first, second, third], output)
}

export function install118(independent, first, second, third, fourth, fifth, sixth, seventh, output) {
  return build(library118, independent, [first, second, third, fourth, fifth, sixth, seventh], output)
}

export function install120(independent, first, second, third, fourth, fifth, sixth, seventh, output) {
  return build(library120, independent, [first, second, third, fourth, fifth, sixth, seventh], output)
}

export function install124(independent, first, second, third, fourth, fifth, sixth, seventh, output) {
  return build(library124, independent, [first, second, third, fourth, fifth, sixth, seventh], output)
}

export function install129(independent, first, second, third, fourth, fifth, sixth, seventh, output) {
  return build(library129, independent, [first, second, third, fourth, fifth, sixth, seventh], output)
}

export function install132(independent, first, second, third, fourth, fifth, sixth, seventh, output) {
  return build(library132, independent, [first, second, third, fourth, fifth, sixth, seventh], output)
}

function build(profile, independent, roots, output) {
  const source = physical(independent)
  const maps = roots.map(path => physical(path))
  const target = physical(output, 'new')
  separate(spec, source, ...maps, target)
  const base = desktop(profile.edition)
  verify(base, source, false)
  const data = new Map()
  for (const [i, root] of maps.entries()) {
    for (const [path, bytes] of readMap(root, profile.fields[i])) data.set(path, bytes)
  }
  const images = paint(profile)
  const manifest = extend(profile, base, images)
  using stage = mkdtempDisposableSync(join(dirname(target), '.syrtis-'))
  const tree = join(stage.path, 'tree')
  mkdirSync(tree)
  const dirs = new Set()
  for (const { path } of manifest.files) {
    const file = join(tree, path)
    const dir = dirname(file)
    if (!dirs.has(dir)) {
      mkdirSync(dir, { recursive: true })
      dirs.add(dir)
    }
    const addition = data.get(path) ?? images.get(path)
    if (addition) writeFileSync(file, addition, { flag: 'wx' })
    else copyFileSync(join(source, path), file, constants.COPYFILE_EXCL)
  }
  writeFileSync(join(tree, 'manifest.json'), serialize(manifest), { flag: 'wx' })
  const result = checkProfile(profile, tree)
  for (let attempt = 0; ; ++attempt) {
    physical(target, 'new')
    try {
      renameSync(tree, target)
      return result
    } catch (error) {
      // On Windows a just-verified file can briefly keep its parent busy.
      if (process.platform !== 'win32' || !['EBUSY', 'EPERM'].includes(error.code) || attempt === 6) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(40 * 2 ** attempt, 640))
    }
  }
}

if (import.meta.main) {
  try {
    const [mode, ...args] = process.argv.slice(2)
    const commands = new Map([
      ['install', install], ['install-three', installThree],
      ['check', check], ['check-three', checkThree],
      ['install-116', install116], ['check-116', check116],
      ['install-118', install118], ['check-118', check118],
      ['install-120', install120], ['check-120', check120],
      ['install-124', install124], ['check-124', check124],
      ['install-129', install129], ['check-129', check129],
      ['install-132', install132], ['check-132', check132],
    ])
    const run = commands.get(mode)
    assert(run && run.length === args.length,
      'Expected install INDEPENDENT PLATEAU OUTPUT, install-three or install-116 INDEPENDENT PLATEAU SIX EIGHT OUTPUT, install-118, install-120, install-124, install-129 or install-132 INDEPENDENT PLATEAU SIX EIGHT TEN TWELVE FOURTEEN SIXTEEN OUTPUT or check[-three|-116|-118|-120|-124|-129|-132] FOLDER')
    process.stdout.write(serialize(run(...args)))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
