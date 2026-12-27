// Read the screened tables and independent designs without starting a game.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { edition as forms } from '../forms/editions.mjs'
import { compile, readReference } from './catalog.mjs'
import { selection } from './edition.mjs'
import { requireFact, tables } from './tables.mjs'

const flag = value => value === '-' ? null : JSON.parse(value)
const rows = text => text.trimEnd().split('\n').map(JSON.parse)
const byPath = text => new Map(rows(text).map(r => [r.path, r]))

function declarations(units) {
  const text = readFileSync(new URL('./attachments.jsonl', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const hash = createHash('sha256').update(text).digest('hex')
  requireFact(hash === '74c86e5c82f1e799738bb4b095590bdbe45d76f8fcabf2436ace3e2e17c5a85e',
    'Attachment table differs from the reviewed capture')
  const records = rows(text)
  requireFact(records.map(r => r.id).join('\n') === [...units].join('\n'), 'Unit registration order changed')
  return new Map(records.map(({ id, ...record }) => [id, record]))
}

// Preserve array order and repeated uses. Each key identifies a declaration, not a firing event.
function* selectors({ weapons, targetBones, build, display }) {
  for (const [i, { Label, RackBones, ...turret }] of weapons.entries()) {
    const owner = 'weapon[' + (i + 1) + '] ' + Label
    for (const [field, name] of Object.entries(turret)) yield [owner + '.' + field, name]
    for (const [j, rack] of RackBones.entries()) {
      const key = owner + '.rack[' + (j + 1) + ']'
      yield [key, rack.RackBone]
      for (const [k, name] of rack.MuzzleBones.entries()) yield [key + '.muzzle[' + (k + 1) + ']', name]
    }
  }
  for (const [i, name] of targetBones.entries()) yield ['target[' + (i + 1) + ']', name]
  for (const [field, name] of Object.entries(build)) yield ['build.' + field, name]
  for (const [field, name] of Object.entries(display)) yield ['display.' + field, name]
}

function unresolved(record, model, mesh) {
  const resolved = new Set(model.names.map(n => n.name))
  const pending = []
  for (const [use, selector] of selectors(record)) {
    if (typeof selector === 'number') {
      if (model.numeric.includes(selector) || (selector >= 0 && selector < model.bone_count)) continue
    } else if (resolved.has(selector)) continue
    let status = 'unverified retained model'
    if (model.misses.includes(selector)) status = 'observed miss'
    else if (mesh) status = mesh.joints.some(j => j[0] === selector) ? 'authored only' : 'absent from design'
    pending.push({ use, selector, status })
  }
  return pending
}

export function unitLookup(edition = 'sim-32') {
  const table = tables(readReference())
  const registry = table('fixtures/T02/registry.tsv', 'ordinal class identifier')
  const units = new Set(registry.filter(r => r.class === 'unit').map(r => r.identifier))
  const declared = declarations(units)
  const bounds = table('fixtures/T05/scale.tsv', 'id mesh_reference bound_x bound_y bound_z motion_index')
  const actors = table('fixtures/T06/actors.tsv', 'test seq predecessor depth unit x z ' +
    'layer_5 hp_5 rate_5 choices_5 layer_9 hp_9 rate_9 choices_9 order_9 displaced_53 model_evidence model')
  const { files, retained } = compile(undefined, edition)
  const models = new Map([...files, ...retained].filter(f => f.family === 'scm').map(f => [f.vpath, f]))
  const design = forms(edition === 'sim-33' ? 'sim-32' : edition)
  const meshes = byPath(design.meshes)
  const clips = byPath(design.clips)
  const timings = new Map([...files, ...retained].filter(f => f.family === 'sca').map(f => [f.vpath, f]))

  return (id, detail = false) => {
    requireFact(units.has(id), 'Unknown unit ID (use exact registry case): ' + id)
    const requirements = declared.get(id)
    const paths = new Set(Object.values(requirements.animations).map(p => p.toLowerCase()))
    const info = {
      edition, id, requirements,
      declaredClips: [...paths].map(path => {
        const observed = timings.get(path)
        const clip = clips.get(path)
        return { path, evidence: observed?.role ?? 'unknown', source: observed?.source,
          frames: observed?.frame_count, seconds: observed?.duration_seconds,
          authoredTracks: clip?.tracks.map(([label]) => label) }
      }),
    }
    const row = actors.find(a => a.unit === id)
    if (!row) return { ...info, coverage: 'Outside T06. Model association unknown.' }
    const scale = bounds.find(b => b.id === id)
    const evidence = {
      ...info, source: row.at, scenario: row.test, drawingBoundsSource: scale?.at,
      referenceMovement: {
        layerAt5: row.layer_5, moveOrderReturnedAt9: flag(row.order_9),
        displacedBy53: flag(row.displaced_53),
      },
    }
    if (row.model_evidence !== 'query') {
      return { ...evidence, candidatePath: row.model, coverage: 'Filename only. Association unconfirmed.' }
    }

    const model = models.get(row.model)
    requireFact(model, 'Missing catalog entry for ' + row.model)
    const mesh = meshes.get(row.model)
    requireFact(Boolean(mesh) === !model.provider.endsWith('.nx2'), 'Unexpected model source for ' + row.model)
    if (mesh) {
      requireFact(mesh.joints.length === model.bone_count &&
        model.names.every(n => mesh.joints[n.index][0] === n.name) &&
        model.misses.every(name => !mesh.joints.some(j => j[0] === name)), 'Binding conflict on ' + row.model)
    }
    const shared = actors.filter(a => a.model_evidence === 'query' && a.model === row.model)
    return {
      ...evidence, model: row.model,
      modelSource: model.provider.endsWith('.nx2') ? 'Retain ' + model.provider : 'Generated',
      observedUnitIds: shared.map(a => a.unit),
      boneCount: model.bone_count ?? null,
      namedSlots: Object.fromEntries(model.names.map(n => [n.name, n.index])),
      numericSlots: model.numeric,
      observedMisses: model.misses,
      unresolvedUses: unresolved(requirements, model, mesh),
      lookupSources: [...new Set(model.queries.map(q => q.source))],
      authoredJoints: detail ? mesh?.joints : undefined,
      calls: detail ? model.queries : undefined,
      // Directory membership alone cannot establish which clip a script plays.
      generatedClipsInUnitDirectory: files
        .filter(f => f.family === 'sca' && f.vpath.startsWith('/units/' + id + '/'))
        .map(f => ({ path: f.vpath, evidence: f.role, timingSource: f.source,
          frames: f.frame_count, seconds: f.duration_seconds, authoredTracks: clips.get(f.vpath).tracks.map(([name]) => name) })),
    }
  }
}

function referenceSlots() {
  const text = readFileSync(new URL('./attachment-reference.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const digest = createHash('sha256').update(text).digest('hex')
  requireFact(digest === 'b66a4a1f00c39b2dbd4204d7deb449f99817e79058a30564cdeecf1c0dfcd062',
    'Attachment slot table differs from the reviewed capture')
  const positions = new Map()
  for (const line of text.trimEnd().split('\n').slice(1)) {
    const [model, selector, provider, slot] = line.split('\t')
    const key = JSON.stringify([model, selector])
    requireFact(!positions.has(key), 'Duplicate model and selector')
    positions.set(key, { provider, referenceSlot: slot === '-' ? null : Number(slot) })
  }
  return positions
}

export function designGaps(lookup) {
  const positions = referenceSlots()
  const groups = new Map()
  for (const row of tables(readReference())('fixtures/T02/registry.tsv', 'ordinal class identifier')) {
    if (row.class !== 'unit') continue
    const entry = lookup(row.identifier)
    for (const gap of entry.unresolvedUses ?? []) {
      if (gap.status !== 'absent from design') continue
      const key = JSON.stringify([entry.model, gap.selector])
      if (!groups.has(key)) groups.set(key, { model: entry.model, selector: gap.selector, uses: [], ...positions.get(key) })
      groups.get(key).uses.push({ id: entry.id, use: gap.use })
    }
  }
  return [...groups.values()].sort((a, b) => b.uses.length - a.uses.length)
}

if (import.meta.main) {
  try {
    const { edition, args } = selection(process.argv.slice(2))
    const lookup = unitLookup(edition)
    if (args.length === 1 && args[0] === '--gaps') {
      console.log('edition\tmodel\tselector\tcount\tunit and use\tprovider\treference_slot')
      for (const { model, selector, uses, provider, referenceSlot } of designGaps(lookup)) {
        const owners = uses.map(({ id, use }) => id + ' ' + use).join(' | ')
        const slot = referenceSlot === null ? '-' : referenceSlot ?? '?'
        console.log([edition, model, selector, uses.length, owners, provider ?? '?', slot].join('\t'))
      }
    } else {
      const detail = args[0] === '--detail'
      requireFact(args.length === (detail ? 2 : 1), 'Usage: node spec/inventory/unit.mjs [--edition sim-36] [--detail] UNIT_ID | --gaps')
      const signed = (_, value) => Object.is(value, -0) ? JSON.rawJSON('-0') : value
      console.log(JSON.stringify(lookup(args.at(-1), detail), signed, 2))
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
