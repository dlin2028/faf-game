import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { addImages, catalog } from './desktop.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const additions = 'reproduction/sim-33-additions.tsv'
const bindings = 'reproduction/sim-34-changes.tsv'
const shoals = 'reproduction/sim-40-changes.tsv'
const flight = 'reproduction/sim-41-changes.tsv'
const commander = 'reproduction/sim-42-changes.tsv'
const tide = 'reproduction/sim-43-changes.tsv'
const screen = 'reproduction/sim-44-changes.tsv'
const salvo = 'reproduction/sim-45-changes.tsv'
const stride = 'reproduction/sim-46-changes.tsv'
const infantry = 'reproduction/sim-47-changes.tsv'
const support = 'reproduction/sim-48-changes.tsv'
const heavy = 'reproduction/sim-49-changes.tsv'
const line = 'reproduction/sim-50-changes.tsv'
const cybran = 'reproduction/sim-51-changes.tsv'
const movement = 'reproduction/sim-52-changes.tsv'
const walkers = 'reproduction/sim-53-changes.tsv'
const passengers = 'reproduction/sim-54-changes.tsv'
const folds = 'reproduction/sim-55-changes.tsv'
const moving = 'reproduction/sim-56-changes.tsv'
const carriers = 'reproduction/sim-57-changes.tsv'
const bays = 'reproduction/sim-58-changes.tsv'
const engineers = 'reproduction/sim-59-changes.tsv'
const balanced = 'reproduction/sim-60-changes.tsv'
const diagonal = 'reproduction/sim-61-changes.tsv'
const tandem = 'reproduction/sim-62-changes.tsv'
const pivot = 'reproduction/sim-63-changes.tsv'
const axle = 'reproduction/sim-64-changes.tsv'
const elbows = 'reproduction/sim-65-changes.tsv'
const seated = 'reproduction/sim-66-changes.tsv'
const cargo = 'reproduction/sim-67-changes.tsv'
const skid = 'reproduction/sim-68-changes.tsv'
const flak = 'reproduction/sim-69-changes.tsv'
const barrage = 'reproduction/sim-70-changes.tsv'
const shore = 'reproduction/sim-71-changes.tsv'
const poses = 'reproduction/sim-72-changes.tsv'
const recon = 'reproduction/sim-73-changes.tsv'
const arcs = 'reproduction/sim-74-changes.tsv'
const sights = 'reproduction/sim-75-changes.tsv'
const vessel = 'reproduction/sim-76-changes.tsv'
const silos = 'reproduction/sim-77-changes.tsv'
const grove = 'reproduction/sim-78-changes.tsv'
const forest = 'reproduction/sim-79-changes.tsv'
const upgrades = 'reproduction/sim-80-changes.tsv'
const volley = 'reproduction/sim-81-changes.tsv'
const airborne = 'reproduction/sim-82-changes.tsv'
const origins = 'reproduction/sim-83-changes.tsv'
const sorties = 'reproduction/sim-84-changes.tsv'
const emplacements = 'reproduction/sim-85-changes.tsv'
const impacts = 'reproduction/sim-86-changes.tsv'
const contacts = 'reproduction/sim-87-changes.tsv'
const rides = 'reproduction/sim-88-changes.tsv'
const depth = 'reproduction/sim-89-changes.tsv'
const detachments = 'reproduction/sim-90-changes.tsv'
const heldActions = 'reproduction/sim-91-changes.tsv'
const shorelines = 'reproduction/sim-92-changes.tsv'
const fleetControls = 'reproduction/sim-93-changes.tsv'
const productionControls = 'reproduction/sim-94-changes.tsv'
const eventControls = 'reproduction/sim-95-changes.tsv'
const waterImpactControls = 'reproduction/sim-96-changes.tsv'
const transferControls = 'reproduction/sim-97-changes.tsv'
const consumerControls = 'reproduction/sim-98-changes.tsv'
const flightControls = 'reproduction/sim-99-changes.tsv'
const sharedTakeoff = 'reproduction/sim-100-changes.tsv'
const emitterControls = 'reproduction/sim-101-changes.tsv'
const deathActionControls = 'reproduction/sim-102-changes.tsv'
const landRootControls = 'reproduction/sim-103-changes.tsv'
const yardControls = 'reproduction/sim-104-changes.tsv'
const upgradeControls = 'reproduction/sim-105-changes.tsv'
const resourceControls = 'reproduction/sim-106-changes.tsv'
const sinkingControls = 'reproduction/sim-107-changes.tsv'
const waterEffects = 'reproduction/sim-108-changes.tsv'
const naturalTargets = 'reproduction/sim-109-changes.tsv'
const cargoLossControls = 'reproduction/sim-110-changes.tsv'
const alternateRiderControls = 'reproduction/sim-111-changes.tsv'
const walkerLossControls = 'reproduction/sim-112-changes.tsv'
const extraRiderControls = 'reproduction/sim-113-changes.tsv'
const staticRiderControls = 'reproduction/sim-114-changes.tsv'
const powerControls = 'reproduction/sim-115-changes.tsv'
const damageEmitters = 'reproduction/sim-116-changes.tsv'
const carrierTimers = 'reproduction/sim-117-changes.tsv'
const activationTargets = 'reproduction/sim-118-changes.tsv'
const carrierTakeoff = 'reproduction/sim-119-changes.tsv'
const boardingEffects = 'reproduction/sim-120-changes.tsv'
const damagePoints = 'reproduction/sim-121-changes.tsv'
const openerPoints = 'reproduction/sim-122-changes.tsv'
const launchParents = 'reproduction/sim-123-changes.tsv'
const deploymentControls = 'reproduction/sim-124-changes.tsv'
const stormControls = 'reproduction/sim-125-changes.tsv'
const rearControls = 'reproduction/sim-126-changes.tsv'
const launcherControls = 'reproduction/sim-127-changes.tsv'
const passengerTargets = 'reproduction/sim-128-changes.tsv'
const releaseTargets = 'reproduction/sim-129-changes.tsv'
const supportFold = 'reproduction/sim-130-changes.tsv'
const releaseBuild = 'reproduction/sim-131-changes.tsv'
const seraphimRelease = 'reproduction/sim-132-changes.tsv'
const firing = 'reproduction/sim-39-changes.tsv'
const linked = 'reproduction/sim-38-changes.tsv'
const steady = 'reproduction/sim-37-changes.tsv'
const crossbar = 'reproduction/sim-36-changes.tsv'
const beams = 'reproduction/sim-35-changes.tsv'

test('sim-33 preserves every sim-32 record and adds precisely the D11 images in path order', () => {
  const parent = catalog('sim-32')
  const candidate = catalog('sim-33')
  const revision = 'reproduction-sim-33'
  const expected = new Map(parent.files.map(f =>
    [f.path, f.source === 'reproduction' ? { ...f, revision } : f]))
  const images = read('../paint/d11/images.tsv').trimEnd().split('\n').slice(1)
  assert.equal(images.length, 19)
  for (const line of images) {
    const [vpath, bytes, sha256] = line.split('\t')
    const path = 'content' + vpath
    assert(!expected.has(path), path)
    expected.set(path, { path, bytes: Number(bytes), sha256, source: 'reproduction', reference: 'spec/' + additions, revision })
  }
  assert.deepEqual({ ...candidate, files: [] }, { ...parent, revision, files: [] })
  assert.equal(candidate.files.length, 6486)
  assert.equal(candidate.files.reduce((n, f) => n + f.bytes, 0), 3467030566)
  const paths = [...expected.keys()].sort()
  for (const [i, f] of candidate.files.entries()) assert.deepEqual(f, expected.get(paths[i]))
  const pins = JSON.parse(read('../paint/d11/edition.json'))
  assert.equal(hash('sha256', JSON.stringify(candidate, null, 2) + '\n'), pins.independent_manifest_sha256)
})

test('an image merge rejects overwrites, aliases, disorder and invalid DDS identities', () => {
  const row = path => ({ path, bytes: '4', sha256: 'a'.repeat(64) })
  const a = row('content/env/a.dds'), b = row('content/env/b.dds'), c = row('content/env/c.dds')
  assert.deepEqual(addImages([b], [a, c]), [a, b, c])
  assert.throws(() => addImages([row(b.path.toUpperCase())], [b]))
  for (const invalid of [[b], [a, a], [c, a], [{ ...a, bytes: '04' }], [{ ...a, sha256: 'F'.repeat(64) }]])
    assert.throws(() => addImages([b], invalid))
  for (const path of ['maps/a.dds', 'units/a.scm', 'env/../b.dds', 'env//b.dds', 'env/B.dds',
    'env/con.dds', 'env/b.dds:stream.dds', 'env\\b.dds'])
    assert.throws(() => addImages([b], [row('content/' + path)]), path)
})

test('an image cannot replace a directory or descend through a parent file', () => {
  const image = { path: 'content/env/brick.dds', bytes: '4', sha256: 'a'.repeat(64) }
  for (const path of ['content/ENV', 'content/env/BRICK.dds/layer.scm'])
    assert.throws(() => addImages([{ ...image, path }], [image]), path)
  const sibling = { ...image, path: 'content/env/brick' }
  assert.deepEqual(addImages([sibling], [image]), [sibling, image])
})

test('an addition size must be exactly representable as a safe integer', () => {
  const image = { path: 'content/env/a.dds', bytes: '9007199254740993', sha256: 'a'.repeat(64) }
  assert.throws(() => addImages([], [image]))
})

test('sim-34 replaces just the three bound model identities in the complete sim-33 ledger', () => {
  const parent = catalog('sim-33')
  const candidate = catalog('sim-34')
  const revision = 'reproduction-sim-34'
  assert.deepEqual({ ...candidate, files: [] }, { ...parent, revision, files: [] })
  assert.equal(candidate.files.length, parent.files.length)
  const updates = []
  const differences = []
  for (const [i, old] of parent.files.entries()) {
    const next = candidate.files[i]
    if (old.source !== 'reproduction') assert.deepEqual(next, old)
    else if (old.sha256 === next.sha256) assert.deepEqual(next, { ...old, revision })
    else {
      assert.deepEqual(next, { ...old, revision, reference: 'spec/' + bindings,
        sha256: next.sha256, bytes: next.bytes })
      updates.push([old.path, next.bytes, next.sha256].join('\t'))
      differences.push([old.path, next.bytes - old.bytes])
    }
  }
  assert.deepEqual(differences, [
    ['content/units/ura0104/ura0104_lod0.scm', 16],
    ['content/units/urs0201/urs0201_lod0.scm', 20],
    ['content/units/xea0306/xea0306_lod0.scm', 56],
  ])
  const models = read('../forms/sim-34/results.tsv').trimEnd().split('\n').slice(1)
  for (const update of updates) assert(models.includes(update.slice('content'.length)))
  assert.equal(read('sim-34-changes.tsv'), ['path\tbytes\tsha256', ...updates, ''].join('\n'))
  assert.equal(candidate.files.reduce((n, f) => n + f.bytes, 0), 3467030658)
})

test('a relocated catalog authenticates every input in the edition chain', async () => {
  using temp = mkdtempDisposableSync(resolve('private additions test-'))
  const local = file => join(temp.path, file)
  const parent = 'reproduction/sim-32-changes.tsv'
  for (const dir of ['reproduction', 'reference', 'atlas']) mkdirSync(local(dir))
  for (const file of ['reproduction/desktop.mjs', 'reproduction/sim-24.tsv', parent, additions, bindings, beams, crossbar, steady, linked, firing, shoals, flight, commander, tide, screen, salvo, stride, infantry, support, heavy, line, cybran, movement, walkers, passengers, folds, moving, carriers, bays, engineers, balanced, diagonal, tandem, pivot, axle, elbows, seated, cargo, skid, flak, barrage, shore, poses, recon, arcs, sights, vessel, silos, grove, forest, upgrades, volley, airborne, origins, sorties, emplacements, impacts, contacts, rides, depth, detachments, heldActions, shorelines, fleetControls, productionControls, eventControls, waterImpactControls, transferControls, consumerControls, flightControls, sharedTakeoff, emitterControls, deathActionControls, landRootControls, yardControls, upgradeControls, resourceControls, sinkingControls, waterEffects, naturalTargets, cargoLossControls, alternateRiderControls, walkerLossControls, extraRiderControls, staticRiderControls, powerControls, damageEmitters, carrierTimers, activationTargets, carrierTakeoff, boardingEffects, damagePoints, openerPoints, launchParents, deploymentControls, stormControls, rearControls, launcherControls, passengerTargets, releaseTargets, supportFold, releaseBuild, seraphimRelease,
    'reference/runtime-inputs.tsv', 'atlas/fields.tsv'])
    copyFileSync(new URL('../' + file, import.meta.url), local(file))
  const staged = await import(pathToFileURL(local('reproduction/desktop.mjs')))
  const required = ['reproduction/sim-24.tsv', parent, additions, bindings, beams, crossbar, steady, linked, firing, shoals, flight, commander, tide, screen, salvo, stride, infantry, support, heavy, line, cybran, movement, walkers, passengers, folds, moving, carriers, bays, engineers, balanced, diagonal, tandem, pivot, axle, elbows, seated, cargo, skid, flak, barrage, shore, poses, recon, arcs, sights, vessel, silos, grove, forest, upgrades, volley, airborne, origins, sorties, emplacements, impacts, contacts, rides, depth, detachments, heldActions, shorelines, fleetControls, productionControls, eventControls, waterImpactControls, transferControls, consumerControls, flightControls, sharedTakeoff, emitterControls, deathActionControls, landRootControls, yardControls, upgradeControls, resourceControls, sinkingControls, waterEffects, naturalTargets, cargoLossControls, alternateRiderControls, walkerLossControls, extraRiderControls, staticRiderControls, powerControls, damageEmitters, carrierTimers, activationTargets, carrierTakeoff, boardingEffects, damagePoints, openerPoints, launchParents, deploymentControls, stormControls, rearControls, launcherControls, passengerTargets, releaseTargets, supportFold, releaseBuild, seraphimRelease]
  const builds = ['sim-33', 'sim-34', 'sim-35', 'sim-36', 'sim-37', 'sim-38', 'sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132']
  for (const [index, file] of required.entries()) {
    const original = read('../' + file)
    renameSync(local(file), local(file + '.saved'))
    const affected = builds.filter((_, i) => index <= i + 2)
    for (const name of affected)
      assert.throws(() => staged.catalog(name), { code: 'ENOENT', path: local(file) })
    writeFileSync(local(file), original.replace(/[a-f0-9](?=\n$)/, digit => digit === '0' ? '1' : '0'))
    for (const name of builds) {
      if (affected.includes(name)) assert.throws(() => staged.catalog(name), /Changed handoff input/)
      else assert.equal(staged.catalog(name).files.length, Number(name.slice(4)) >= 103 ? 6561 : Number(name.slice(4)) >= 99 ? 6557 : Number(name.slice(4)) >= 95 ? 6556 : Number(name.slice(4)) >= 94 ? 6555 : Number(name.slice(4)) >= 93 ? 6553 : Number(name.slice(4)) >= 92 ? 6547 : Number(name.slice(4)) >= 87 ? 6546 : Number(name.slice(4)) >= 85 ? 6538 : Number(name.slice(4)) >= 84 ? 6537 : Number(name.slice(4)) >= 83 ? 6534 : Number(name.slice(4)) >= 81 ? 6532 : Number(name.slice(4)) >= 80 ? 6530 : Number(name.slice(4)) >= 77 ? 6525 : Number(name.slice(4)) >= 70 ? 6518 : ['sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'].includes(name) ? 6516 : name === 'sim-55' ? 6499 : name === 'sim-54' ? 6491 : ['sim-50','sim-51','sim-52','sim-53'].includes(name) ? 6490 : ['sim-45','sim-46','sim-47','sim-48','sim-49'].includes(name) ? 6489 : name === 'sim-43' || name === 'sim-44' ? 6487 : 6486)
    }
    writeFileSync(local(file), original.replaceAll('\n', '\r\n'))
  }
  for (const name of builds) assert.equal(staged.catalog(name).files.length, Number(name.slice(4)) >= 103 ? 6561 : Number(name.slice(4)) >= 99 ? 6557 : Number(name.slice(4)) >= 95 ? 6556 : Number(name.slice(4)) >= 94 ? 6555 : Number(name.slice(4)) >= 93 ? 6553 : Number(name.slice(4)) >= 92 ? 6547 : Number(name.slice(4)) >= 87 ? 6546 : Number(name.slice(4)) >= 85 ? 6538 : Number(name.slice(4)) >= 84 ? 6537 : Number(name.slice(4)) >= 83 ? 6534 : Number(name.slice(4)) >= 81 ? 6532 : Number(name.slice(4)) >= 80 ? 6530 : Number(name.slice(4)) >= 77 ? 6525 : Number(name.slice(4)) >= 70 ? 6518 : ['sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'].includes(name) ? 6516 : name === 'sim-55' ? 6499 : name === 'sim-54' ? 6491 : ['sim-50','sim-51','sim-52','sim-53'].includes(name) ? 6490 : ['sim-45','sim-46','sim-47','sim-48','sim-49'].includes(name) ? 6489 : name === 'sim-43' || name === 'sim-44' ? 6487 : 6486)
  const newest = builds.at(-1)
  const returned = staged.catalog(newest)
  const digest = hash('sha256', JSON.stringify(returned))
  returned.files[0].bytes++
  returned.scenarios[0].id = 'changed'
  for (const name of ['atlas/fields.tsv','reference/runtime-inputs.tsv']) {
    const content = read('../' + name)
    writeFileSync(local(name),content.replace(/\w/,c => c === 'X' ? 'Y' : 'X'))
    assert.throws(() => staged.catalog(newest), /Changed handoff input/)
    writeFileSync(local(name),content)
  }
  assert.equal(hash('sha256', JSON.stringify(staged.catalog(newest))),digest)
  const malformed = 'path\tbytes\tsha256\ncontent/env/a.dds\t4\n'
  writeFileSync(local(additions), malformed)
  assert.throws(() => staged.table(additions, hash('sha256', malformed)), /Malformed row/)
})
