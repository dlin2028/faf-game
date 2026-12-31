// T534. Extend the Independent sim-108 installation using only the T525
// field output and the specification's drawing programs and DDS encoder.
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import {
  constants, copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync,
  readdirSync, renameSync, writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { neroxisSurfaces } from '../paint/neroxis/index.mjs'
import { guestScorch, playerSurfaces } from '../paint/neroxis/player.mjs'
import { encodeDDS, Raster } from '../paint/reproduction/reproduce.mjs'
import { catalog as desktop, physical, pinned, separate, verify } from './desktop.mjs'

const spec = dirname(import.meta.dirname)
const revision = 'reproduction-sim-108-syrtis'
const mapFile = 'reference/fixtures/T525/map.json'
const manifestHash = '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4'
const serialize = value => JSON.stringify(value, null, 2) + '\n'
const digest = data => hash('sha256', data)

function field() {
  return JSON.parse(pinned(mapFile, '5c7e11de9c2f80cd5436e832df281aca1fb1418ca001f30a425e7086a8034fc9'))
}

// Validate exact directory listings as well as file identities. Opening a
// known path alone would accept case aliases on Windows and miss extra data.
export function readField(directory) {
  const root = physical(directory)
  const { mapName, files } = field()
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

function paint() {
  const rows = [
    ...neroxisSurfaces(encodeDDS),
    ...playerSurfaces(encodeDDS, Raster),
    ...guestScorch(encodeDDS, Raster),
  ]
  const images = new Map(rows.map(([path, bytes]) => ['content' + path, bytes]))
  assert.equal(rows.length, 41)
  assert.equal(images.size, 41)
  assert.equal(rows.reduce((sum, [, bytes]) => sum + bytes.length, 0), 21741940)
  return images
}

function extend(base, images) {
  const { mapName: id, parameters, files: map } = field()
  const folder = '/maps/' + id + '/'
  const files = base.files.slice()
  function add(path, bytes, sha256, reference) {
    files.push({ path, bytes, sha256, source: 'reproduction', reference, revision })
  }
  for (const { path, bytes, sha256 } of map) add('content' + folder + path, bytes, sha256, 'spec/' + mapFile)
  for (const [path, data] of images) add(path, data.length, digest(data), 'spec/paint/neroxis')
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  assert.equal(files.length, 6609)
  assert.equal(new Set(files.map(f => f.path.toLowerCase())).size, files.length)
  const scenario = {
    id, title: 'Syrtis Plateau', scenarioFile: folder + id + '_scenario.lua', slots: parameters.spawnCount,
  }
  const manifest = { ...base, revision, scenarios: [...base.scenarios, scenario], files }
  assert.equal(digest(serialize(manifest)), manifestHash, 'Wrong Syrtis installation manifest')
  return manifest
}

export function catalog() {
  return extend(desktop('sim-108'), paint())
}

export function check(directory) {
  const root = physical(directory)
  const bytes = readFileSync(physical(join(root, 'manifest.json'), 'file'))
  assert.equal(digest(bytes), manifestHash, 'Wrong Syrtis installation manifest')
  return verify(JSON.parse(bytes), root, false)
}

export function install(independent, fields, output) {
  const source = physical(independent)
  const maps = physical(fields)
  const target = physical(output, 'new')
  separate(spec, source, maps, target)
  const base = desktop('sim-108')
  verify(base, source, false)
  const data = readField(maps)
  const images = paint()
  const manifest = extend(base, images)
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
  const result = check(tree)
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
    assert((mode === 'install' && args.length === 3) || (mode === 'check' && args.length === 1),
      'Usage: node syrtis.mjs install INDEPENDENT FIELDS NEW_FOLDER | check FOLDER')
    process.stdout.write(serialize(mode === 'install' ? install(...args) : check(...args)))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
