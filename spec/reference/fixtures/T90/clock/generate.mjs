import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path'
import {pathToFileURL} from 'node:url'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const source = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
export const clip = 'mount/units/zbv9002/binding.sca'
const scenario = {id:'binding_lab', title:'Binding Lab', slots:2,
  scenarioFile:'/maps/binding_lab.v0001/binding_lab_scenario.lua'}
export const script = 'mount' + scenario.scenarioFile.replace('_scenario.lua', '_script.lua')

const trial = (name, rest, slide, z, overwrite = false, order = 1, disable = false) =>
  ({name, unit:'zbv900' + rest, z, slide, overwrite, order, disable})
export const phases = {
  clock: [],
  first: [trial('basic', 2, 4, 32)],
  controls: [
    trial('overwrite', 2, 4, 32, true),
    trial('slider', 0, 4, 48),
    trial('rest', 2, 0, 64),
    trial('neutral', 0, 0, 80),
    trial('late', 2, 4, 96, true, 3),
    trial('disable', 2, 4, 112, true, 1, true),
  ],
  attach: [trial('cargo', 2, 4, 32, true)],
  reserve: [trial('reserve', 2, -3, 32)],
}

function observer(phase, variant) {
  if (phase === 'clock') return source('clock.lua')
  const rows = phases[phase].map(row => '    {' + Object.entries(row)
    .map(([k,v]) => k + '=' + JSON.stringify(v)).join(', ') + '},')
  return source('observer.lua').replace('@PHASE@', phase)
    .replace('@MASK@', String(variant === 'M')).replace('@CASES@', '{\n' + rows.join('\n') + '\n}')
}

function cube(rest) {
  const joint = (name, parent, x) => [name, parent, [x,0,0], 0, [x,0,0], [1,0,0,0]]
  return {
    joints: [joint('root', -1, 0), joint('tap', 0, rest), joint('aux', 0, 0), joint('cue', 0, 0)],
    parts: [['block', [0,.25,0], [.5,.5,.5], 0, 0, 1, 0, [0,0], 0]],
    scale:[1,1,1], detail:0,
  }
}

function animation(variant) {
  const key = x => [x,0,0,1,0,0,0]
  const name = variant === 'U' ? 'aux' : 'tap'
  const end = variant === 'A' || variant === 'M' ? 2 : 0
  return {frames:2, duration:1, tracks:[[name, [key(0),key(end)]], ['cue', [key(0),key(8)]]]}
}

function init(mountFile, kit) {
  assert.ok(typeof kit === 'string' && isAbsolute(kit) && !/["\x00-\x1f]/.test(kit), 'Use an absolute kit path')
  const standard = mountFile().toString('utf8')
  assert.equal(standard.match(/InitFileDir/g)?.length, 10)
  const root = JSON.stringify(resolve(kit).replaceAll('\\', '/'))
  return standard.replaceAll('InitFileDir', () => root).replace('\n}\n',
    '\n    { dir = InitFileDir .. "/mount", mountpoint = "/" },\n}\n')
}

export async function inputs(project, phase, variant, kit = null) {
  assert.ok(Object.hasOwn(phases, phase), 'Select first, controls, attach, reserve or clock')
  assert.ok(phase !== 'clock' || variant === 'U', 'Clock requires U')
  assert.ok(['U','H','A','M'].includes(variant) && (phase !== 'attach' || variant === 'H'),
    'Select U, H, A or M. Attachment requires H')
  const design = sha256(source('DESIGN.md'))
  const base = sha256(source('BASE.md'))
  assert.equal(source('DESIGN.sha256'), base + '  BASE.md\n' + design + '  DESIGN.md\n', 'Design digest changed')
  const load = name => import(pathToFileURL(resolve(project, name)).href)
  const edition = JSON.parse(readFileSync(join(project, 'spec/forms/sim-32/edition.json')))
  assert.equal(edition.name, 'sim-32')
  assert.equal(edition.manifest_sha256, 'fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e')
  const {maps, relayScenarios} = await load('generators/maps.mjs')
  const {encodeClip, encodeMesh} = await load('spec/forms/reproduction/reproduce.mjs')
  const {matchPlan} = await load('tools/match.mjs')
  const {mountFile, reference, engineCommit, gameRevision} = await load('tools/runtime.mjs')
  assert.equal(engineCommit, '3478e1617c8d20e97d5ec1789c58b70ebf759406')
  assert.equal(gameRevision, 3840)
  const files = new Map()
  function add(path, data) {
    assert.match(path, /^(?:[a-z0-9_]+(?:\.v0001)?\/)*[a-z0-9_]+\.[a-z]+$/)
    assert.ok(!files.has(path))
    files.set(path, Buffer.from(data))
  }
  // T11 uses the independent terrain and save intact under a new scenario.
  const duel = relayScenarios[0]
  assert.equal(duel.id, 'relay_plain')
  for (const [path, bytes] of maps(reference, [duel])) {
    const name = 'mount' + path.replaceAll(duel.id, scenario.id)
    if (path.endsWith('_scenario.lua')) {
      add(name, bytes.toString().replaceAll(duel.id, scenario.id).replace(duel.title, scenario.title))
    } else if (path.endsWith('_script.lua')) {
      add(name, observer(phase, variant))
    } else {
      add(name, bytes)
    }
    if (path.endsWith('.scmap')) break
  }
  assert.equal(files.size, 4)
  for (const rest of [0,2]) {
    const id = 'zbv900' + rest
    const base = '/units/' + id + '/' + id
    add('mount' + base + '_unit.bp', source('unit.bp').replaceAll('@ID@', id))
    add('mount' + base + '_mesh.bp', 'MeshBlueprint {\n' +
      "    BlueprintId = '" + base + "_mesh',\n" +
      "    LODs = { { MeshName = '" + base + "_lod0.scm', LODCutoff = 100, ShaderName = 'Unit' } },\n}\n")
    add('mount' + base + '_lod0.scm', encodeMesh(cube(rest)))
  }
  add(clip, encodeClip(animation(variant)))
  const players = [1,3].map((faction, i) => ({faction, team:i + 2, personality:'easy'}))
  const [{match, request}] = matchPlan([{scenario:scenario.id, players, seed:9821, limit:32}], [duel, scenario])
  add('match.lua', match)
  if (kit !== null) add('init.lua', init(mountFile, kit))
  const receipt = {
    format:'D2V2', phase, variant, kit, design, base, engineCommit, gameRevision,
    requiredEdition:edition.name, requiredManifest:edition.manifest_sha256,
    scenario:request.scenarioFile, seed:request.seed, limit:request.limit, speed:10, focus:-1,
    files:[...files].map(([path, data]) => ({path, bytes:data.length, sha256:sha256(data)})),
  }
  add('receipt.json', JSON.stringify(receipt, null, 2) + '\n')
  return files
}

export async function generate(project, phase, variant, output, kit = null) {
  const root = resolve(output)
  for (const dir of [project, kit].filter(Boolean)) {
    const rel = relative(resolve(dir), root)
    assert.ok(isAbsolute(rel) || rel.startsWith('..' + sep), 'Use a fresh path outside the project and kit')
  }
  const files = await inputs(project, phase, variant, kit)
  mkdirSync(root)
  for (const [path, data] of files) {
    const file = join(root, path)
    mkdirSync(dirname(file), {recursive:true})
    writeFileSync(file, data, {flag:'wx'})
  }
  return {phase, variant, files:files.size, init:kit !== null, receipt:sha256(files.get('receipt.json'))}
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  assert.ok([4,5].includes(args.length),
    'node generate.mjs <project> <phase> <variant> <new-directory> [<absolute-kit-path>]')
  console.log(JSON.stringify(await generate(...args)))
}
