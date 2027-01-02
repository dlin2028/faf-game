import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, distinct, normalized, publish, sha256 } from './files.mjs'
import { playScript, recheck } from './package.mjs'
import { playerLauncher } from './local-launcher.mjs'
import { fieldName, fieldRecipe, verifyField } from './neroxis.mjs'
import { pickerWithField, playWithField } from './neroxis-launcher.mjs'
import { dds } from '../generators/texture/dds.mjs'
import { Raster } from '../generators/texture/paint.mjs'
import { neroxisSurfaces } from '../spec/paint/neroxis/index.mjs'
import { hostSurfaces } from '../spec/paint/neroxis/host.mjs'
import { playerSurfaces, guestScorch } from '../spec/paint/neroxis/player.mjs'

const player = '5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854'
const generatedPlayer = 'fab74f6f9e4456a63fe70a68a5036e7138501f7ee3f9a0dbe5e7d76849c93bb4'
const desktopPlayer = '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84'
const hostPlayer = '1a8bdb90eff79c46720794c6491de7bd649ed0bdf2dd76eec65ca8f5315f1e34'
const base112 = '9119213b7e00b4e11be017fa13db9e051b96e73e14894b2455162d29798ea8b4'
export const base113 = '29b79698d2d565193b94a16660ed9e12917510c3340651e8be74150e8cf7b1a6'
export const base114 = '63c8109f91e9b61eec0f06379ff4eaa72f8c203d948d3d27a6ff9974e260e054'
export const base118 = '3db9e18c1b8f92696b9694c5be192e975873e28c4c59c620ee7e82af59bc84e5'
export const base120 = 'f46ac5d1773334407309608ec45d776cb9396ee65d351214f8e2653a4556d3d2'
export const base124 = '04e38cc55f80db16eac4316e6ebc465514ae78f7d83fb737f407a54749274974'
export const base129 = 'a241156f92e2f94866c7c0f4ad9cb16b8e929101568d7c14ed05cf140f6c503a'
export const base132 = 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14'
export const base116 = '7e03e191340df7cc191c9c76701fced4b405fb60fc0af17da1161300c49969ee'
export const neroxis112 = 'bc4e8fc9fb2480a20e3c0bb8f2b718324efa7574b2ae5983db5a0d95862168af'
const measured = new URL('../spec/reference/fixtures/T525/markers.tsv', import.meta.url)
const { version, files } = fieldRecipe(fieldName)
const prefix = '/maps/' + fieldName + '/'
const scenario = { id: fieldName, title: 'Syrtis Plateau',
  scenarioFile: prefix + fieldName + '_scenario.lua', slots: 4 }
const source = 'tools/neroxis-player.mjs'

export function mapEntry() {
  const text = readFileSync(measured, 'utf8').replaceAll('\r\n', '\n')
  assert.equal(sha256(text), '441839316956cd77bc3f7290e6cde4d4db40f20a29af7b2e7bb2dc60f2f5ef4c')
  const markers = text.trimEnd().split('\n').slice(1).map(line => line.split('\t'))
  const points = kind => markers.filter(row => row[1] === kind).map(row => [+row[4], +row[6]])
  const starts = points('spawn').map(([x,z], i) => [i + 1, x, z])
  const mass = points('mass')
  const hydro = points('hydro')
  assert.deepEqual([starts.length, mass.length, hydro.length], [4,64,4])
  return { id: fieldName, title: scenario.title,
    description: 'A 704-unit plateau for two teams on a 1,024-unit field. Four starts face the center.',
    side: 1024, wet: true, slots: 4, series: 'Neroxis', starts, mass, hydro }
}

export function addSessionField(bytes) {
  const text = bytes.toString('utf8')
  const next = '\n}\nlocal personalities = '
  const parts = text.split(next)
  assert.equal(parts.length, 2)
  assert.equal(parts[0].split('\n').length, 62)
  const line = '    {"' + scenario.scenarioFile + '","' + prefix + fieldName +
    '.scmap",{"ARMY_1","ARMY_2","ARMY_3","ARMY_4"}},'
  return Buffer.from(parts[0] + '\n' + line + next + parts[1])
}

function addPickerField(bytes) {
  const directory = JSON.parse(bytes)
  assert.equal(directory.fields.length, 61)
  directory.fields.push(mapEntry())
  return Buffer.from(JSON.stringify(directory) + '\n')
}

function fieldPlan(base, basePin) {
  const read = name => readFileSync(checkedFile(base, name))
  const original = read('manifest.json')
  assert.equal(sha256(original), basePin, 'Unexpected Player input manifest')
  const manifest = JSON.parse(original)
  assert.equal(manifest.scenarios.length, 61)
  const updates = new Map()
  const launch = basePin === player ? [['Play.ps1', playWithField]] : [
    ['Play.ps1', historical => {
      const native = readFileSync(new URL('../runtime/Play.ps1', import.meta.url))
      assert(playScript(native, false).equals(historical), 'Unexpected base launcher')
      return playWithField(playerLauncher('Play.ps1',native))
    }],
    ['Play.cmd', input => playerLauncher('Play.cmd',input)],
  ]
  for (const [path, transform] of [
    ...launch, ['Maps.ps1', pickerWithField],
    ['fields.json', addPickerField], ['content/field/session.lua', addSessionField]
  ]) {
    const row = manifest.files.find(r => r.path === path)
    const input = read(path)
    assert.equal(sha256(input), row.sha256)
    const output = transform(input)
    updates.set(path, output)
    Object.assign(row, { bytes: output.length, sha256: sha256(output) })
    if (path !== 'Play.cmd') row.reference = source
  }
  manifest.scenarios.push(scenario)
  for (const file of files) {
    manifest.files.push({ path: 'content' + prefix + file.path, bytes: file.bytes, sha256: file.sha256,
      source: 'neroxis', reference: 'spec/reference/fixtures/T525/map.json', revision: version })
  }
  distinct(manifest.files, 'path')
  manifest.files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  return { manifest, bytes, identity: sha256(bytes), updates }
}

export function playerPlan(base) {
  return fieldPlan(base, player)
}

export function desktopPlan(base) {
  const plan = playerPlan(base)
  assert.equal(plan.identity, generatedPlayer, 'Unexpected generated map profile')
  return addDesktop(plan)
}

function addDesktop({ manifest, updates }) {
  for (const [name, expected, images] of [
    ['index', 38, neroxisSurfaces(dds)], ['player', 2, playerSurfaces(dds, Raster)],
    ['player', 1, guestScorch(dds, Raster)]
  ]) {
    let count = 0
    for (const [key, buffer] of images) {
      assert.match(key, /^\/(env|textures)\/.+\.dds$/)
      assert.equal(normalized(key.slice(1)), key.slice(1))
      const path = 'content' + key
      assert(!manifest.files.some(row => row.path.toLowerCase() === path), 'Duplicate Player image ' + key)
      updates.set(path, buffer)
      manifest.files.push({ path, bytes: buffer.length, sha256: sha256(buffer), source: 'local',
        reference: 'spec/paint/neroxis/' + name + '.mjs', revision: '2.0.0' })
      count++
    }
    assert.equal(count, expected, name)
  }
  manifest.files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  return { manifest, bytes, identity: sha256(bytes), updates }
}

export function verifyPlayer(output, expected = desktopPlayer) {
  assert([generatedPlayer, desktopPlayer, hostPlayer, neroxis112].includes(expected))
  const manifest = recheck(resolve(output), expected)
  const field = verifyField(join(output, 'content', 'maps', fieldName), fieldName)
  assert.deepEqual(manifest.scenarios.at(-1), scenario)
  return { manifest: expected, files: manifest.files.length,
    bytes: manifest.files.reduce((sum, row) => sum + row.bytes, 0), field }
}

export function hostPlan(bytes) {
  assert.equal(sha256(bytes), desktopPlayer, 'Expected the checked T529 Player profile')
  return addHost(JSON.parse(bytes), hostPlayer)
}

function hostImage(manifest) {
  const [[key, image], ...more] = hostSurfaces(dds, Raster)
  assert.equal(more.length, 0)
  assert.equal(key, '/textures/ui/common/menus02/background-paint01_bmp.dds')
  const path = 'content' + key
  assert(!manifest.files.some(row => row.path.toLowerCase().endsWith('/background-paint01_bmp.dds')))
  manifest.files.push({ path, bytes: image.length, sha256: sha256(image), source: 'local',
    reference: 'spec/paint/neroxis/host.mjs', revision: '2.0.0' })
  return { path, image }
}

function addHost(manifest, pin) {
  const { path, image } = hostImage(manifest)
  manifest.files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const output = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  assert.equal(sha256(output), pin, 'Unexpected lobby image or catalog')
  return { bytes:output, path, image }
}

export function installHost(output, base) {
  const prior = recheck(resolve(base), desktopPlayer)
  const plan = hostPlan(readFileSync(checkedFile(base, 'manifest.json')))
  return publish(output, [base], ({ draft, write, copy }) => {
    for (const row of prior.files) copy(checkedFile(base, row.path), row.path, row)
    write(plan.path, plan.image)
    write('manifest.json', plan.bytes)
    return verifyPlayer(draft, hostPlayer)
  })
}

export function installPlayer(output, base, fields, controls = false) {
  recheck(resolve(base), player)
  const plan = controls ? playerPlan(base) : desktopPlan(base)
  assert.equal(plan.identity, controls ? generatedPlayer : desktopPlayer, 'Player profile differs from the recipe')
  return writePlayer(output,base,fields,plan)
}

export function install112(output, base, fields) {
  recheck(resolve(base), base112)
  const { manifest, updates } = addDesktop(fieldPlan(base, base112))
  const { path, image, bytes } = addHost(manifest, neroxis112)
  updates.set(path,image)
  writePlayer(output,base,fields,{ manifest, updates, bytes, identity:neroxis112 })
  return verifyPlayer(output,neroxis112)
}

// The multi-field installer extends this plan before pinning the final catalog.
export function plateauPlan(base, pin) {
  assert([base113, base114, base116, base118, base120, base124, base129, base132].includes(pin), 'Unsupported three-field base or seven-field base')
  const { manifest, updates } = addDesktop(fieldPlan(base, pin))
  const { path, image } = hostImage(manifest)
  updates.set(path,image)
  return { manifest, updates }
}

export const plateau113Plan = base => plateauPlan(base, base113)

function writePlayer(output,base,fields,plan) {
  const folder = join(fields, fieldName)
  verifyField(folder, fieldName)
  return publish(output, [base, fields], ({ draft, write, copy }) => {
    for (const row of plan.manifest.files) {
      const { path } = row
      if (plan.updates.has(path)) write(path, plan.updates.get(path))
      else if (row.source === 'neroxis') copy(checkedFile(folder, path.slice(('content' + prefix).length)), path, row)
      else copy(checkedFile(base, path), path, row)
    }
    write('manifest.json', plan.bytes)
    return verifyPlayer(draft, plan.identity)
  })
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const controls = args[0] === '--t527'
  if (controls) args.shift()
  const [command, output, base, fields] = args
  const actions = {
    install: () => installPlayer(output, base, fields, controls),
    verify: () => verifyPlayer(output, controls ? generatedPlayer : desktopPlayer),
    'install-host': () => installHost(output, base),
    'verify-host': () => verifyPlayer(output, hostPlayer),
    'install-112': () => install112(output, base, fields),
    'verify-112': () => verifyPlayer(output, neroxis112),
  }
  const lengths = { install:4, verify:2, 'install-host':3, 'verify-host':2, 'install-112':4, 'verify-112':2 }
  assert(Object.hasOwn(actions,command) && args.length === lengths[command] && args.every(Boolean) &&
    (!controls || command === 'install' || command === 'verify'),
    'Use [--t527] install <new-directory> <player> <fields>, install-host <new-directory> <T529>, install-112 <new-directory> <sim-112> <fields> or verify[-host|-112] <installation>')
  console.log(JSON.stringify(actions[command]()))
}
