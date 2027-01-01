import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import {
  lstatSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync,
  realpathSync, renameSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, parse, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'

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

function load(root, name) {
  return import(pathToFileURL(source(root, name + '.mjs')))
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
      let fields=keys
      if (Object.hasOwn(row,'propBasis')) {
        assert(!base && rows.has(path) && row.detail===0 &&
          /^\/units\/(ueb2108|ueb4302|urb1201|xsb1101|xsb1201|xsb1301)\/\1_lod0\.scm$/.test(path),
          'Unexpected wreckage model '+path)
        assert(Array.isArray(row.propBasis) && row.propBasis.length===row.joints.length,
          'Invalid wreckage controls '+path)
        fields=[...keys,'propBasis'].sort()
      }
      assert.deepEqual(Object.keys(row).sort(), fields, 'Invalid fields ' + path)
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
  assert.ok(max <= 32, 'Expected a model edition through sim-32')
  if (!options.length) return current
  assert.equal(options.length, 2)
  assert.equal(options[0], '--edition')
  assert.ok(number(options[1]) <= max || (current === 'sim-32' && d11Sizes.has(options[1])))
  return options[1]
}

const d11Sizes = new Map([
  ['sim-33', 2667240233],
  ['sim-34', 2667240325],
  ['sim-35', 2667240325],
  ['sim-36', 2667240325],
  ['sim-37', 2667240325],
  ['sim-38', 2667360273],
  ['sim-39', 2667565853],
  ['sim-40', 2667616009],
  ['sim-41', 2667616273],
  ['sim-42', 2667616293],
  ['sim-43', 2667622125],
  ['sim-44', 2667622257],
  ['sim-45', 2667628045],
  ['sim-46', 2667643373],
  ['sim-47', 2667652513],
  ['sim-48', 2667661941],
  ['sim-49', 2667657033],
  ['sim-50', 2667584493],
  ['sim-51', 2667743329],
  ['sim-52', 2668002629],
  ['sim-53', 2669063521],
  ['sim-54', 2668874181],
  ['sim-55', 2669000729],
  ['sim-56', 2669321121],
  ['sim-57', 2669363313],
  ['sim-58', 2669379601],
  ['sim-59', 2669395385],
  ['sim-60', 2669395385],
  ['sim-61', 2669349541],
  ['sim-62', 2669485765],
  ['sim-63', 2669485765],
  ['sim-64', 2669485765],
  ['sim-65', 2669485765],
  ['sim-66', 2669485765],
  ['sim-67', 2669485765],
  ['sim-68', 2669485765],
  ['sim-69', 2669381029],
  ['sim-70', 2669220201],
  ['sim-71', 2669225537],
  ['sim-72', 2669225537],
  ['sim-73', 2669253065],
  ['sim-74', 2669267161],
  ['sim-75', 2669188501],
  ['sim-76', 2669232577],
  ['sim-77', 2670147357],
  ['sim-78', 2670147357],
  ['sim-79', 2670147357],
  ['sim-80', 2670159893],
  ['sim-81', 2670351493],
  ['sim-82', 2670351493],
  ['sim-83', 2670462509],
  ['sim-84', 2670485977],
  ['sim-85', 2670599533],
  ['sim-86', 2670601049],
  ['sim-87', 2670693517],
  ['sim-88', 2671510333],
  ['sim-89', 2673926757],
  ['sim-90', 2675696513],
  ['sim-91', 2677949669],
  ['sim-92', 2678028493],
  ['sim-93', 2686437289],
  ['sim-94', 2687772993],
  ['sim-95', 2689691849],
  ['sim-96', 2690188365],
  ['sim-97', 2690287217],
  ['sim-98', 2690358565],
  ['sim-99', 2690528189],
  ['sim-100', 2690528241],
  ['sim-101', 2690533837],
  ['sim-102', 2690566225],
  ['sim-103', 2690731057],
  ['sim-104', 2690736797],
  ['sim-105', 2691085985],
  ['sim-106', 2691127329],
  ['sim-107', 2691157649],
  ['sim-108', 2692023545],
  ['sim-109', 2692027537],
  ['sim-110', 2692047181],
  ['sim-111', 2692135093],
  ['sim-112', 2692175197],
  ['sim-113', 2692270809],
  ['sim-114', 2692270809],
  ['sim-115', 2692277889],
  ['sim-116', 2692280161],
  ['sim-117', 2692289769],
  ['sim-118', 2692297133],
  ['sim-119', 2692320905],
  ['sim-120', 2692584901],
  ['sim-121', 2692733737],
  ['sim-122', 2692774753],
  ['sim-123', 2692850905],
  ['sim-124', 2692863745],
  ['sim-125', 2692914717],
  ['sim-126', 2692916709],
  ['sim-127', 2692950837],
  ['sim-128', 2693539665],
  ['sim-129', 2693542417],
  ['sim-130', 2693543849],
  ['sim-131', 2693552169],
  ['sim-132', 2693562017],
])

export function expectedProviderBytes(edition) {
  return d11Sizes.get(edition)
}

const d11Source = 'fixtures/D11/textures-extra.tsv'
const d11Promotions = 'fixtures/D11/textures-promotions.tsv'
const d11 = new Map()
function design(stem, w, h, levels, format, bytes) {
  d11.set(stem + '.dds', { w, h, levels, format, bytes })
}
const ui = '/textures/ui/common/'
const menu = ui + 'scx_menu/'
const unit = '/units/urb5101/urb5101_'
design('/env/common/splats/scorch_010_albedo', 128, 128, 8, 'DXT5', 22000)
design(ui + 'faction_icon-lg/cybran_ico', 60, 60, 1, 'DXT5', 3728)
for (const n of ['02', '04', '05']) {
  design(ui + 'menus02/background-paint' + n + '_bmp', 1024, 768,
    n === '02' ? 11 : 1, 'DXT5', n === '02' ? 1048752 : 786560)
}
design(menu + 'gameselect/map-panel-glow_bmp', 260, 260, 1, 'DXT5', 67728)
for (const glow of ['glow-', '']) {
  for (const corner of ['ll', 'lr', 'ul', 'ur']) {
    design(menu + 'panel-brackets/bracket-' + glow + corner + '_bmp', 120, 180, 1, 'DXT5', 21728)
  }
}
design(unit + 'lod1_albedo', 64, 64, 7, 'DXT1', 2872)
design(unit + 'lod1_specteam', 64, 64, 7, 'DXT3', 5616)
for (const id of ['urc1101', 'urc1301', 'urc1401']) {
  design('/units/' + id + '/' + id + '_lod1_specteam', 256, 256, 9, 'DXT3', 87536)
}

export function extendImages(images, extra, promotions) {
  const rows = new Map(images.map(row => [row.path, row]))
  assert.equal(rows.size, images.length, 'Duplicate parent image')
  const changes = [
    [unit + 'albedo.dds', 256, 9, 'DXT1'],
    [unit + 'normalsts.dds', 512, 10, 'DXT5'],
  ]
  assert.equal(promotions, ['vpath\tprevious_role\trole\tseats',
    ...changes.map(([path]) => path + '\tstat\tload\t1,2')].join('\n'), 'Invalid D11 promotions')
  for (const [path, side, levels, format] of changes) {
    const row = rows.get(path)
    assert(row && row.role === 'stat' && row.source === 'texture-dimensions.tsv' &&
      row.w === side && row.h === side && row.levels === levels && row.format === format,
      'Invalid D11 parent ' + path)
    rows.set(path, { ...row, role: 'load' })
  }

  const lines = extra.split('\n')
  assert.equal(lines[0], 'vpath\trole\twidth\theight\tmip_count\tformat')
  assert.equal(lines.length, 20, 'Expected 19 D11 additions')
  let index = 1
  for (const [path, { w, h, levels, format }] of d11) {
    assert.equal(lines[index++], [path, 'load', w, h, levels, format].join('\t'),
      'Invalid D11 row for ' + path)
    assert(!rows.has(path), 'D11 overwrites ' + path)
    const name = path.slice(path.lastIndexOf('/') + 1, -4)
    rows.set(path, { path, name, role: 'load', w, h, levels, format, source: d11Source })
  }
  assert.equal(rows.size, images.length + 19)
  return [...rows.keys()].sort().map(path => rows.get(path))
}

export async function imageJobs(root, edition) {
  const { parseInventory, Raster, encodeDDS } = await load(root, 'paint/reproduction/reproduce')
  const { draw } = await load(root, 'paint/art/illustrations')
  let images = parseInventory(read(root, 'paint/images.tsv'))
  assert.equal(images.length, 3535)
  let tidewatch
  if (d11Sizes.has(edition)) {
    images = extendImages(images, read(root, d11Source), read(root, d11Promotions))
    tidewatch = await load(root, 'paint/d11/tidewatch')
  }
  return images.map(row => {
    assert(/^\/(effects|env|meshes|projectiles|textures|units)\//.test(row.path), 'Invalid picture path')
    checkName(row.source)
    const addition = tidewatch && d11.get(row.path)
    const render = addition ? tidewatch.draw : draw
    return ['content' + row.path, () => {
      const bytes = encodeDDS(row, render(row, Raster))
      if (addition) assert.equal(bytes.length, addition.bytes, row.path)
      return bytes
    }]
  })
}

export function readFormChanges(root, models) {
  const name = 'forms/' + models + '/changes.jsonl'
  if (Number(models.slice(4)) < 93) return read(root, name)
  const bytes = readFileSync(source(root, name + '.gz'))
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(gunzipSync(bytes))
  assert(text.endsWith('\n') && !text.includes('\r'), 'Expected LF-terminated records')
  return text.slice(0, -1)
}

async function plan(root, options) {
  for (const name of ['atlas/catalog.tsv', 'atlas/palettes.tsv', 'atlas/desktop/relay.tsv',
    'atlas/desktop/terrain.json', 'reference/scenario-duel.json']) source(root, name)
  for (const name of ['atlas/reproduction/common.mjs', 'paint/art/illustrations.mjs']) {
    const dir = dirname(source(root, name))
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.mjs')) requirePlain(join(dir, file), false)
    }
  }
  const atlas = name => load(root, 'atlas/reproduction/' + name)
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

  const { encodeMesh, encodeClip } = await load(root, 'forms/reproduction/reproduce')
  const edition = selectEdition(read(root, 'forms/current.txt'), options)
  const models = edition === 'sim-33' ? 'sim-32' : edition
  const [meshes, clips] = overlay(read(root, 'forms/meshes.jsonl'), read(root, 'forms/clips.jsonl'),
    readFormChanges(root, models))
  const artillery = Number(edition.slice(4)) >= 70
  const ferry = Number(edition.slice(4)) >= 99
  const land = Number(edition.slice(4)) >= 103
  const landModels = ['/units/uac1902/uac1902_lod0.scm','/units/uxb0000/uxb0000_lod0.scm']
  const addedModels = Number(artillery) + Number(ferry) + (land ? landModels.length : 0)
  assert.equal(meshes.length, 1436 + addedModels)
  for (const path of landModels)
    assert.equal(meshes.some(line => JSON.parse(line).path === path), land, path)
  assert.equal(meshes.some(line => JSON.parse(line).path === '/meshes/game/ferry_lod0.scm'), ferry)
  const torpedo = '/projectiles/cankriltorpedo01/cankriltorpedo01_lod0.scm'
  assert.equal(meshes.some(line => JSON.parse(line).path === torpedo), artillery)
  const extra = [
    '/units/xss0304/xss0304_aopen.sca',
    '/units/xel0306/xel0306_aload.sca',
    '/units/xel0306/xel0306_aopen.sca',
    '/units/xsl0304/xsl0304_attack01.sca',
    '/units/xrl0302/xrl0302_afold01.sca',
    '/units/ual0303/ual0303_afold01.sca',
    '/units/url0107/url0107_afold01.sca',
    '/units/url0301/url0301_afold01.sca',
    '/units/url0303/url0303_afold01.sca',
    '/units/xal0305/xal0305_afold01.sca',
    '/units/xel0305/xel0305_afold01.sca',
    '/units/xsl0104/xsl0104_afold01.sca',
    '/units/xsl0202/xsl0202_afold.sca',
    '/units/drl0204/drl0204_afold.sca',
    '/units/drl0204/drl0204_aunfold.sca',
    '/units/ual0001/ual0001_afold.sca',
    '/units/ual0001/ual0001_aunfold.sca',
    '/units/ual0301/ual0301_afold.sca',
    '/units/ual0301/ual0301_aunfold.sca',
    '/units/uel0001/uel0001_afold.sca',
    '/units/uel0001/uel0001_aunfold.sca',
    '/units/uel0301/uel0301_afold.sca',
    '/units/uel0303/uel0303_afold.sca',
    '/units/url0001/url0001_afold.sca',
    '/units/url0001/url0001_aunfold.sca',
    '/units/xsl0001/xsl0001_afold.sca',
    '/units/xsl0001/xsl0001_aunfold.sca',
    '/units/xsl0301/xsl0301_afold.sca',
    '/units/xsl0301/xsl0301_aunfold.sca',
    '/units/xsl0304/xsl0304_afold.sca',
    '/units/ueb2401/ueb2401_aopen.sca',
    '/units/uab2305/uab2305_alaunchsequence.sca',
    '/units/ual0401/ual0401_aactivate.sca',
    '/units/ueb2305/ueb2305_aopen.sca',
    '/units/urb2305/urb2305_aactivate.sca',
    '/units/url0402/url0402_aactivate.sca',
    '/units/xrl0403/xrl0403_awake.sca',
    '/units/xsb2305/xsb2305_aopen.sca',
    '/units/urb4202/urb4202_aopen.sca',
    '/units/urb4204/urb4204_aopen.sca',
    '/units/urb4205/urb4205_aopen.sca',
    '/units/urb4206/urb4206_aopen.sca',
    '/units/xeb0104/xeb0104_aupgrade.sca',
    '/units/uab2108/uab2108_aopen.sca',
    '/units/xsb2108/xsb2108_aopen.sca',
    '/units/uab4201/uab4201_aopen.sca',
    '/units/ura0401/ura0401_aland.sca',
    '/units/uel0111/uel0111_aopen01.sca',
    '/units/uel0304/uel0304_aactivate.sca',
    '/units/xsl0111/xsl0111_areload.sca',
    '/units/url0401/url0401_aopen.sca',
    '/units/xel0209/xel0209_afold.sca',
    '/units/uab3202/uab3202_aopen.sca',
    '/units/ura0401/ura0401_afoldup.sca',
    '/units/urb3102/urb3102_aupgrade.sca',
    '/units/urb3201/urb3201_aupgrade.sca',
    '/units/urs0201/urs0201_awalk.sca',
    '/units/xsb3102/xsb3102_aupgrade.sca',
    '/units/uab3102/uab3102_aopen.sca',
    '/units/urb3202/urb3202_aupgrade.sca',
    '/units/xea0002/xea0002_aopen02.sca',
    '/units/url0101/url0101_aagro.sca',
    '/units/xrc1101/xrc1101_afloat.sca',
  ]
  const count = land ? 71 : Number(edition.slice(4)) >= 95 ? 69 : Number(edition.slice(4)) >= 94 ? 68 : Number(edition.slice(4)) >= 93 ? 66 : Number(edition.slice(4)) >= 92 ? 60 : Number(edition.slice(4)) >= 87 ? 59 : Number(edition.slice(4)) >= 85 ? 51 : Number(edition.slice(4)) >= 84 ? 50 : Number(edition.slice(4)) >= 83 ? 47 : Number(edition.slice(4)) >= 81 ? 45 : Number(edition.slice(4)) >= 80 ? 43 : Number(edition.slice(4)) >= 77 ? 38 : artillery ? 31 : ['sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'].includes(edition) ? 30 : edition === 'sim-55' ? 13 : edition === 'sim-54' ? 5 : ['sim-50','sim-51','sim-52','sim-53'].includes(edition) ? 4 : ['sim-45','sim-46','sim-47','sim-48','sim-49'].includes(edition) ? 3 : Number(edition === 'sim-43' || edition === 'sim-44')
  assert.equal(clips.length, 266 + count)
  const paths = new Set(clips.map(line => JSON.parse(line).path))
  for (const [index, path] of extra.entries()) assert.equal(paths.has(path), index < count, path)
  for (const [lines, encode, type] of [[meshes, encodeMesh, 'meshes'], [clips, encodeClip, 'clips']]) {
    console.log(edition, type, lines.length, hash('sha256', lines.join('\n') + '\n'))
    for (const line of lines) {
      const row = JSON.parse(line)
      jobs.push(['content' + row.path, () => encode(row)])
    }
  }

  jobs.push(...await imageJobs(root, edition))
  const init = mount(read(root, 'reference/runtime-inputs.tsv'))
  jobs.push(['content/props/defaultwreckage/defaultwreckage_prop.bp', () => wreckage])
  jobs.push(['init.lua', () => init])
  assert.equal(jobs.length, (d11Sizes.has(edition) ? 6295 : 6276) + count + addedModels)
  return { jobs, expectedBytes: expectedProviderBytes(edition) }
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

export function publish(jobs, output, ledger, expectedBytes) {
  const dirs = validate(jobs)
  using stage = mkdtempDisposableSync(join(dirname(output), '.provider-'))
  for (const dir of dirs) mkdirSync(join(stage.path, dir))
  const records = new Map()
  let total = 0
  jobs.reverse()
  while (jobs.length) {
    const [name, render] = jobs.pop()
    const bytes = render()
    total += Buffer.byteLength(bytes)
    records.set(name, record(bytes))
    writeFileSync(join(stage.path, name), bytes, { flag: 'wx' })
  }
  if (expectedBytes !== undefined) assert.equal(total, expectedBytes, 'Unexpected provider size')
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
    'Usage node assemble.mjs <brief> <new folder> <new external TSV> [--edition sim-N]')
  const [root, output, ledger] = destinations(...process.argv.slice(2, 5))
  const { jobs, expectedBytes } = await plan(root, process.argv.slice(5))
  publish(jobs, output, ledger, expectedBytes)
}
