import { isDeepStrictEqual } from 'node:util'
import { distinct, requireFact, sha256 } from './files.mjs'
import { arsenicProfile } from './evidence.mjs'
import { loadReconstruction } from './reconstruction.mjs'
import { inputList, prop, readTable } from './runtime.mjs'
import { isGenerated, syrtisPins, syrtis114Pins } from './neroxis-field.mjs'

const pins = inputList().filter(row => row.source === 'faf')
const requiredPackages = ['effects', 'env', 'loc', 'lua', 'meshes', 'projectiles', 'units']

function rows(text) {
  return text.replace(/\r?\n$/, '').split(/\r?\n/)
}

function components(path) {
  for (const part of path.split('/')) {
    requireFact(part && !/[<>:"\\|?*\x00-\x1f]|[. ]$/.test(part) &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:[ .]|$)/i.test(part), 'Invalid path component in ' + path)
  }
}

function physical(path) {
  requireFact(/^[a-z]:\\/i.test(path), 'Expected an absolute Windows path ' + path)
  const name = path.replaceAll('\\', '/')
  components(name.slice(3))
  return name.toLowerCase()
}

function virtual(operation, path) {
  if (operation === 'listed') {
    requireFact(path.startsWith('/'), 'Invalid virtual result ' + path)
    components(path.slice(1))
    return
  }
  const search = /^(\/(?:.*\/)?) ([^\s/]+)(?: recursive)?$/.exec(path)
  requireFact(search, 'Invalid virtual search ' + path)
  if (search[1] !== '/') components(search[1].slice(1, -1))
  components(search[2].replace(/[?*]/g, 'x'))
}

function installedFiles(manifest, map) {
  distinct(manifest.files, 'path')
  const files = new Map(manifest.files.map(row => [row.path.toLowerCase(), row]))
  const packages = [...files.keys()].filter(name => name.startsWith('packages/'))
  requireFact(packages.length === pins.length, 'Unexpected or missing package')
  for (const pin of pins) {
    const file = files.get(pin.path)
    requireFact(file?.source === 'faf' && file.sha256 === pin.sha256 && file.bytes === pin.bytes,
      'Package pin differs for ' + pin.path)
  }
  requireFact(files.has('init.lua'), 'Missing installed init.lua')
  requireFact(/^\/maps\/[\w.-]+\/[\w-]+\.scmap$/i.test(map) || isGenerated(map), 'Invalid scenario map')
  const scenario = map.slice(0, -6).toLowerCase() + '_scenario.lua'
  requireFact(files.has('content' + scenario) && manifest.scenarios.some(s => s.scenarioFile.toLowerCase() === scenario),
    'Missing installed scenario ' + scenario)
  return files
}

export function auditAccess(text, { root, replay, toolDir, local, manifest, map }) {
  const files = installedFiles(manifest, map)
  const installation = physical(root) + '/'
  const recording = physical(replay)
  requireFact(!(recording + '/').startsWith(installation), 'Recording must be outside installation')
  const toolManifest = physical(toolDir) + '/scfa-lua.nx2/manifest.txt'
  const resources = physical(local) + '/scfa-re/'
  const operations = { read: 0, map: 0, open: 0, stat: 0, list: 0, listed: 0 }
  const data = new Set()
  const packages = new Set()
  let generation
  for (const [i, line] of rows(text).entries()) {
    const split = line.indexOf(' ')
    const op = line.slice(0, split)
    const path = line.slice(split + 1)
    requireFact(split > 0 && Object.hasOwn(operations, op), 'Invalid access operation at line ' + (i + 1))
    operations[op]++
    if (op === 'list' || op === 'listed') {
      virtual(op, path)
      continue
    }
    const name = physical(path)
    let target
    if (name === recording) target = 'recording'
    else if (name === toolManifest) target = 'tool manifest'
    else if (name.startsWith(resources)) {
      const id = /^scfa-([a-f0-9]{16})[/\\]scfa\.nx2[/\\]lua[/\\]/i.exec(path.slice(resources.length))?.[1]
      requireFact(id && id === id.toLowerCase() && (!generation || generation === id),
        'Unexpected simulation resource ' + path)
      generation ??= Buffer.from(id, 'ascii').toString('ascii')
      target = 'simulation resource'
    } else if (name.startsWith(installation)) {
      const relative = name.slice(installation.length)
      if (relative === 'init.lua' || (relative.startsWith('content/') && files.has(relative))) target = relative
      else {
        const member = /^(packages\/([a-z]+)\.nx2)\//.exec(relative)
        if (member && files.has(member[1])) {
          if (op !== 'stat') packages.add(member[2])
          continue
        }
      }
    }
    requireFact(target, 'Unexpected access at line ' + (i + 1) + ' ' + path)
    if (op !== 'stat') data.add(target)
  }
  const base = 'content' + map.slice(0, -6).toLowerCase()
  for (const name of ['init.lua', 'recording', 'tool manifest', 'simulation resource', 'content/' + prop,
    base + '.scmap', base + '_save.lua', base + '_script.lua']) {
    requireFact(data.has(name), 'Missing data operation for ' + name)
  }
  for (const name of requiredPackages) requireFact(packages.has(name), 'Missing package data for ' + name)
  const content = [...data].filter(name => name.startsWith('content/'))
  let source='models'
  if (manifest.revision === 'reproduction-sim-24') {
    requireFact(isDeepStrictEqual(manifest,loadReconstruction().manifest), 'Invalid reproduction manifest')
    source='reproduction'
  } else if (['reproduction-sim-108-syrtis','reproduction-sim-114-syrtis'].includes(manifest.revision)) {
    const provider = manifest.revision === 'reproduction-sim-114-syrtis' ? syrtis114Pins : syrtisPins
    requireFact(sha256(JSON.stringify(manifest,null,2)+'\n') === provider.independent,
      'Invalid independent Syrtis manifest')
    source = 'reproduction'
  } else if (['reproduction-sim-103','reproduction-sim-106','reproduction-sim-107','reproduction-sim-108'].includes(manifest.revision)) {
    const {pins}=arsenicProfile(manifest.revision.slice('reproduction-'.length))
    requireFact(sha256(JSON.stringify(manifest,null,2)+'\n')===pins.independent,'Invalid reproduction manifest')
    source='reproduction'
  }
  const models = content.filter(name => name.endsWith('.scm') && files.get(name).source === source)
  requireFact(models.length, 'Missing generated SCM data')
  return { operations, packages: [...packages].sort(), generation, content: content.length, models: models.length }
}

const desktopDigests = new Set([
  '064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806',
  '262c9b7fbdc0508fc542ed97cbdaebf22d78debb5f0211155b9712d9f17f7bcf',
])

export function auditDesktopAccess(text, { root, replay, manifest, map }) {
  const identity = sha256(JSON.stringify(manifest, null, 2) + '\n')
  requireFact(desktopDigests.has(identity), 'Unexpected independent desktop edition')
  const files = installedFiles(manifest, map)
  const installation = physical(root) + '/'
  const recording = physical(replay)
  requireFact(!recording.startsWith(installation), 'Expected an external recording')
  const operations = { read: 0, map: 0, open: 0, stat: 0, list: 0, listed: 0 }
  const data = new Set()
  const packages = new Set()
  const scripts = new Set()
  const probes = new Set()
  const archive = 'bin/scfa-lua.nx2/manifest.txt'
  for (const [i, line] of rows(text).entries()) {
    const split = line.indexOf(' ')
    const op = line.slice(0, split)
    const path = line.slice(split + 1)
    requireFact(split > 0 && Object.hasOwn(operations, op), 'Invalid operation at line ' + (i + 1))
    operations[op]++
    if (op === 'list' || op === 'listed') {
      virtual(op, path)
      continue
    }
    const name = physical(path)
    if (name === recording) {
      if (op !== 'stat') data.add('recording')
      continue
    }
    requireFact(name.startsWith(installation), 'Unexpected external access at line ' + (i + 1))
    const rel = name.slice(installation.length)
    const member = /^(packages\/([a-z]+)\.nx2)\/.+/.exec(rel)
    if (member && files.get(member[1])?.source === 'faf') {
      if (op !== 'stat') packages.add(member[2])
    } else if (op === 'stat' && /^bin\/scfa-lua\.nx2\/files\/[a-f0-9]{12}\/lua\/.+\.lua$/.test(rel)) {
      requireFact(path.replaceAll('\\', '/').includes('/' + rel), 'Noncanonical probe spelling')
      probes.add(rel)
    } else if (rel === archive || (files.has(rel) && (rel === 'init.lua' || rel.startsWith('content/')))) {
      if (op !== 'stat') data.add(rel)
    } else if (/^bin\/scfa\/(?:modules\/)?lua\/.+\.lua$/.test(rel) && files.get(rel)?.source === 'engine') {
      if (op !== 'stat') scripts.add(rel)
    } else requireFact(false, 'Unexpected desktop access at line ' + (i + 1))
  }
  const base = 'content' + map.slice(0, -6).toLowerCase()
  for (const target of ['init.lua', 'recording', archive, 'content/' + prop,
    base + '.scmap', base + '_save.lua', base + '_script.lua']) {
    requireFact(data.has(target), 'Missing data operation for ' + target)
  }
  for (const name of requiredPackages) requireFact(packages.has(name), 'Missing package data for ' + name)
  const content = [...data].filter(target => target.startsWith('content/'))
  const models = content.filter(target => target.endsWith('.scm'))
  requireFact(models.length && scripts.size, 'Missing generated model or installed Lua')
  return { operations, packages: [...packages].sort(), scripts: scripts.size, probes: probes.size,
    content: content.length, models: models.length }
}

export function auditRegistry(text) {
  const expected = readTable('fixtures/T02/registry')
  requireFact(expected.length === 5334, 'Incomplete T02 registry')
  const actual = rows(text)
  for (const [i, row] of expected.entries()) {
    requireFact(row.ordinal === String(i) && actual[i] === row.ordinal + ' ' + row.identifier,
      'Registry mismatch at ordinal ' + i + ', expected ' + row.identifier + ', found ' + (actual[i] ?? 'end of file'))
  }
  requireFact(actual.length === expected.length, 'Extra registration at ordinal ' + expected.length)
  return { registrations: actual.length }
}
