import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import {
  lstatSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync,
  realpathSync, renameSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, parse, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const reserved = /^(con|prn|aux|nul|conin\$|conout\$|com[0-9]|lpt[0-9]) *(?:\.|$)/i

function checkPart(part) {
  assert(part && !/[. ]$|[\x00-\x1f<>:"/\\|?*]/.test(part) && !reserved.test(part),
    'Unsafe path component ' + JSON.stringify(part))
}

export function checkName(name) {
  assert(typeof name === 'string' && !/[^\x20-\x7e]/.test(name), 'Expected ASCII path')
  for (const part of name.split('/')) checkPart(part)
}

function requirePlain(path, directory) {
  const stat = lstatSync(path)
  assert(directory ? stat.isDirectory() : stat.isFile() && stat.nlink === 1,
    'Expected plain ' + (directory ? 'directory ' : 'file ') + path)
}

function physical(path, destination) {
  assert(path, 'Expected a path')
  const { root } = parse(path)
  if (sep === '\\') assert(!root || /^[a-z]:[\\/]$/i.test(root), 'Expected local path')
  const parts = path.slice(root.length).split(sep === '\\' ? /[\\/]+/ : /\/+/).filter(Boolean)
  const leaf = destination && parts.pop()
  let dir = root || process.cwd()
  for (const part of parts) {
    if (part !== '.' && part !== '..') checkPart(part)
    dir = resolve(dir, part)
    requirePlain(dir, true)
  }
  dir = realpathSync.native(dir)
  if (!destination) return dir
  checkPart(leaf)
  return join(dir, leaf)
}

function absent(path) {
  assert(!lstatSync(path, { throwIfNoEntry: false }), 'Destination exists ' + path)
}

export function destinations(input, output, ledger) {
  const paths = [physical(input, false), physical(output, true), physical(ledger, true)]
  const folded = paths.map(p => p.toLowerCase() + sep)
  for (const [i, path] of folded.entries()) {
    assert(!folded.some((other, j) => i !== j && path.startsWith(other)), 'Overlapping paths')
  }
  absent(paths[1])
  absent(paths[2])
  return paths
}

function source(root, name) {
  checkName(name)
  const parts = name.split('/')
  const file = parts.pop()
  for (const part of parts) {
    root = join(root, part)
    requirePlain(root, true)
  }
  const path = join(root, file)
  requirePlain(path, false)
  return path
}

function read(root, name) {
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
    .decode(readFileSync(source(root, name))).replaceAll('\r\n', '\n')
  assert(text.endsWith('\n') && !text.includes('\r'), 'Expected final LF in ' + name)
  return text.slice(0, -1)
}

export function overlay(meshes, clips, changes) {
  const families = {
    scm: { keys: ['detail', 'joints', 'parts', 'path', 'scale'], rows: new Map() },
    sca: { keys: ['duration', 'frames', 'path', 'tracks'], rows: new Map() },
  }
  function apply(text, base) {
    let previous = ''
    for (const line of text.split('\n')) {
      const row = JSON.parse(line)
      const { path } = row
      assert(/^\/(effects|env|meshes|projectiles|units)\/.+\.(scm|sca)$/.test(path)
        && path === path.toLowerCase(), 'Invalid form path ' + path)
      checkName(path.slice(1))
      assert(path > previous, 'Duplicate or unordered path ' + path)
      previous = path
      const kind = path.slice(-3)
      if (base) assert.equal(kind, base, 'Wrong form family ' + path)
      const { rows, keys } = families[kind]
      assert.deepEqual(Object.keys(row).sort(), keys, 'Invalid fields ' + path)
      assert(rows.get(path) !== line, 'Unchanged edition row ' + path)
      rows.set(path, line)
    }
  }
  apply(meshes, 'scm')
  apply(clips, 'sca')
  apply(changes)
  return Object.values(families).map(({ rows }) => [...rows.keys()].sort().map(p => rows.get(p)))
}

export function mount(table) {
  const [header, ...rows] = table.split('\n')
  assert.equal(header, 'source\trelative\tbytes\tsha256')
  const entries = []
  const seen = new Set()
  for (const row of rows) {
    const cells = row.split('\t')
    const [origin, name, bytes, digest] = cells
    assert(cells.length === 4 && ['engine', 'faf'].includes(origin) &&
      /^[1-9]\d*$/.test(bytes) && /^[0-9a-f]{64}$/.test(digest), 'Invalid runtime row')
    checkName(name)
    const key = origin + '/' + name.toLowerCase()
    assert(!seen.has(key), 'Duplicate runtime entry ' + name)
    seen.add(key)
    if (origin === 'faf') entries.push('packages/' + name)
  }
  assert.equal(entries.length, 9, 'Expected nine package mounts')
  entries.push('content')
  return [
    'path = {',
    ...entries.map(p => '    { dir = InitFileDir .. "/' + p + '", mountpoint = "/" },'),
    '}', 'hook = { "/schook" }', 'protocols = {}', '',
  ].join('\n')
}

const wreckage = [
  'PropBlueprint {',
  '    ScriptModule = "/lua/wreckage.lua",',
  '    ScriptClass = "Wreckage",',
  '    Categories = { "RECLAIMABLE" },',
  '    CollisionShape = "COLSHAPE_Box",',
  '    SizeX = 0.3,',
  '    SizeY = 0.1,',
  '    SizeZ = 0.5,',
  '    AverageDensity = 0.49,',
  '    Defense = {',
  '        Health = 50,',
  '        MaxHealth = 50,',
  '    },',
  '    Economy = {',
  '        ReclaimMassMax = 1,',
  '        ReclaimEnergyMax = 0,',
  '    },',
  '    Display = {',
  '        MeshBlueprint = "/props/defaultwreckage/defaultwreckage_mesh",',
  '        UniformScale = 1,',
  '    },',
  '    LifeBarRender = false,',
  '}',
  '',
].join('\n')

export function selectEdition(current, options) {
  const number = name => {
    assert.match(name, /^sim-[1-9]\d*$/)
    const n = Number(name.slice(4))
    assert.ok(Number.isSafeInteger(n) && n >= 24)
    return n
  }
  const max = number(current)
  if (!options.length) return current
  assert.equal(options.length, 2)
  assert.equal(options[0], '--edition')
  assert.ok(number(options[1]) <= max)
  return options[1]
}

async function plan(root, options) {
  const load = name => import(pathToFileURL(source(root, name + '.mjs')))
  for (const name of ['atlas/catalog.tsv', 'atlas/palettes.tsv', 'atlas/desktop/relay.tsv',
    'atlas/desktop/terrain.json', 'reference/scenario-duel.json']) source(root, name)
  for (const name of ['atlas/reproduction/common.mjs', 'paint/art/illustrations.mjs']) {
    const dir = dirname(source(root, name))
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.mjs')) requirePlain(join(dir, file), false)
    }
  }
  const atlas = name => load('atlas/reproduction/' + name)
  const { fields, constants, duelLayout } = await atlas('common')
  const { relayLayout } = await atlas('relay')
  const { atlasLayout } = await atlas('atlas')
  const { terrain } = await atlas('format')
  const { material, paint } = await atlas('painting')
  const { scenario, script, save } = await atlas('lua')
  const textures = Object.keys(constants.textures)
  assert.equal(textures.length, 13)
  assert.equal(fields.length, 61)
  assert.equal(fields[0].id, 'relay_plain')
  const jobs = []
  for (const [i, template] of fields.entries()) {
    assert.equal(template.relay, i < 7)
    const f = structuredClone(template)
    const layout = f.id === 'relay_plain' ? duelLayout : f.relay ? relayLayout : atlasLayout
    let art
    jobs.push(['content' + f.P + '.scmap', () => {
      layout(f)
      assert(f.height instanceof Uint16Array && f.height.length === (f.N + 1) ** 2)
      art = paint(f)
      return Buffer.concat(terrain(f, art))
    }])
    jobs.push(['content' + f.P + '_scenario.lua', () => scenario(f)])
    jobs.push(['content' + f.P + '_save.lua', () => save(f)])
    jobs.push(['content' + f.P + '_script.lua', () => script])
    for (const name of textures) {
      assert(/^[a-z0-9_]+$/.test(name), 'Invalid material ' + name)
      jobs.push(['content' + f.F + name + '.dds', () => Buffer.concat(material(name, f, art))])
    }
  }
  assert.equal(jobs.length, 1037)

  const { encodeMesh, encodeClip } = await load('forms/reproduction/reproduce')
  const edition = selectEdition(read(root, 'forms/current.txt'), options)
  const [meshes, clips] = overlay(read(root, 'forms/meshes.jsonl'), read(root, 'forms/clips.jsonl'),
    read(root, 'forms/' + edition + '/changes.jsonl'))
  assert.equal(meshes.length, 1436)
  assert.equal(clips.length, 266)
  for (const [lines, encode, type] of [[meshes, encodeMesh, 'meshes'], [clips, encodeClip, 'clips']]) {
    console.log(edition, type, lines.length, hash('sha256', lines.join('\n') + '\n'))
    for (const line of lines) {
      const row = JSON.parse(line)
      jobs.push(['content' + row.path, () => encode(row)])
    }
  }

  const { parseInventory, Raster, encodeDDS } = await load('paint/reproduction/reproduce')
  const { draw } = await load('paint/art/illustrations')
  const images = parseInventory(read(root, 'paint/images.tsv'))
  assert.equal(images.length, 3535)
  for (const row of images) {
    assert(/^\/(effects|env|meshes|projectiles|textures|units)\//.test(row.path), 'Invalid picture path')
    checkName(row.source)
    jobs.push(['content' + row.path, () => encodeDDS(row, draw(row, Raster))])
  }
  const init = mount(read(root, 'reference/runtime-inputs.tsv'))
  jobs.push(['content/props/defaultwreckage/defaultwreckage_prop.bp', () => wreckage])
  jobs.push(['init.lua', () => init])
  assert.equal(jobs.length, 6276)
  return jobs
}

export function validate(jobs) {
  const files = new Set()
  const directories = new Map()
  for (const [name] of jobs) {
    checkName(name)
    assert(name === 'init.lua' || name.startsWith('content/'), 'Outside provider ' + name)
    const folded = name.toLowerCase()
    assert(!files.has(folded) && !directories.has(folded), 'Duplicate or conflicting path ' + name)
    files.add(folded)
    for (let i = name.indexOf('/'); i >= 0; i = name.indexOf('/', i + 1)) {
      const dir = name.slice(0, i)
      const key = dir.toLowerCase()
      assert(!files.has(key) && (!directories.has(key) || directories.get(key) === dir),
        'Conflicting directory ' + dir)
      directories.set(key, dir)
    }
  }
  return directories.values()
}

function record(bytes) {
  assert(bytes.length > 0, 'Empty file')
  return bytes.length + '\t' + hash('sha256', bytes)
}

function ledgerText(records) {
  return ['path\tbytes\tsha256', ...[...records.keys()].sort().map(name => name + '\t' + records.get(name)), ''].join('\n')
}

export function inspect(root) {
  const records = new Map()
  function walk(dir, prefix) {
    requirePlain(dir, true)
    const files = readdirSync(dir, { withFileTypes: true })
    assert(files.length, 'Empty directory ' + prefix)
    for (const entry of files) {
      const path = join(dir, entry.name)
      const name = prefix + entry.name
      if (entry.isDirectory()) walk(path, name + '/')
      else {
        requirePlain(path, false)
        records.set(name, record(readFileSync(path)))
      }
    }
  }
  walk(root, '')
  validate(records)
  return ledgerText(records)
}

export function publish(jobs, output, ledger) {
  const dirs = validate(jobs)
  using stage = mkdtempDisposableSync(join(dirname(output), '.provider-'))
  for (const dir of dirs) mkdirSync(join(stage.path, dir))
  const records = new Map()
  jobs.reverse()
  while (jobs.length) {
    const [name, render] = jobs.pop()
    const bytes = render()
    records.set(name, record(bytes))
    writeFileSync(join(stage.path, name), bytes, { flag: 'wx' })
  }
  const text = ledgerText(records)
  assert(inspect(stage.path) === text, 'Staged files differ from generated bytes')
  absent(ledger)
  mkdirSync(output)
  for (const name of ['content', 'init.lua']) renameSync(join(stage.path, name), join(output, name))
  writeFileSync(ledger, text, { flag: 'wx' })
  console.log('Published', records.size, 'files')
}

if (import.meta.main) {
  assert([5, 7].includes(process.argv.length),
    'Usage node assemble.mjs <brief> <new folder> <new external TSV> [--edition sim-24]')
  const [root, output, ledger] = destinations(...process.argv.slice(2, 5))
  publish(await plan(root, process.argv.slice(5)), output, ledger)
}
