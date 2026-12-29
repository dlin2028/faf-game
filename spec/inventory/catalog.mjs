import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { profile, selection } from './edition.mjs'
import { resources } from './resources.mjs'
import { reviewedTrails } from './trails.mjs'
import { selectors } from './selectors.mjs'
import { byPath, requireFact, tables } from './tables.mjs'

const referenceDir = fileURLToPath(new URL('../reference/', import.meta.url))

function summarize(files, retained) {
  const models = files.filter(f => f.queries?.length)
  const peers = retained.filter(f => f.queries?.length)
  const queries = models.flatMap(m => m.queries)
  const checks = queries.filter(q => q.source === 'fixtures/T07/model-queries.tsv')
  const children = files.flatMap(m => m.children ?? [])
  const totals = { files: files.length, retained: retained.length }
  for (const family of ['dds', 'scm', 'sca', 'bp']) {
    const rows = files.filter(f => f.family === family)
    const load = rows.filter(f => f.role === 'load').length
    totals[family] = { load, stat: rows.length - load }
  }
  return {
    ...totals,
    generatedQueries: queries.length - checks.length,
    retainedQueries: peers.flatMap(m => m.queries).length,
    corroboratingQueries: checks.length,
    generatedModelsQueried: models.length,
    retainedModelsQueried: peers.length,
    names: models.flatMap(m => m.names).length,
    misses: models.flatMap(m => m.misses).length,
    childSlots: children.length,
    childModels: files.filter(f => f.children?.length).length,
    childTargets: new Set(children.map(c => c.spawned_blueprint)).size,
  }
}

export function fromTables(read, edition) {
  const { desktop, name } = profile(edition)
  const table = tables(reviewedTrails(read, name))
  const inputs = resources(table, desktop, name)
  selectors(table, inputs, name)
  const files = []
  const retained = []
  for (const entry of [...inputs.catalog.values()].sort(byPath)) {
    if (entry.provider.endsWith('.nx2')) retained.push(entry)
    else files.push(entry)
  }
  return { version: 1, files, retained, summary: summarize(files, retained) }
}

export function readReference(root = referenceDir) {
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  return source => {
    let path = root
    for (const part of source.split('/')) {
      requireFact(/^[a-zA-Z0-9-]+(?:\.tsv)?$/.test(part), 'invalid source token')
      path = join(path, part)
      requireFact(!lstatSync(path).isSymbolicLink(), `${source} link in source`)
    }
    return decoder.decode(readFileSync(path))
  }
}

export const canonical = catalog => JSON.stringify(catalog) + '\n'
export const digest = catalog => createHash('sha256').update(canonical(catalog)).digest('hex')

export function validate(catalog, edition) {
  const { expected, sha256 } = profile(edition)
  requireFact(isDeepStrictEqual(catalog.summary, expected), 'catalog totals differ from edition')
  requireFact(digest(catalog) === sha256, 'catalog differs from edition')
  return catalog
}

export function compile(reference = referenceDir, edition) {
  return validate(fromTables(readReference(reference), edition), edition)
}

function main(input) {
  const { edition, args } = selection(input)
  const reference = args[0] === '--reference' ? args.splice(0, 2)[1] : referenceDir
  const mode = args.shift() ?? '--summary'
  requireFact(reference && !args.length && ['--summary', '--json', '--check', '--propose'].includes(mode),
    'Usage: node catalog.mjs [--edition sim-32|sim-33|sim-34|sim-35|sim-36|sim-37|sim-38|sim-39|sim-40|sim-41|sim-42|sim-43|sim-44|sim-45|sim-46|sim-47|sim-48|sim-49|sim-50|sim-51|sim-52|sim-53|sim-54|sim-55|sim-56|sim-57|sim-58|sim-59|sim-60|sim-61|sim-62|sim-63|sim-64|sim-65|sim-66|sim-67|sim-68|sim-69|sim-70|sim-71|sim-72|sim-73|sim-74|sim-75|sim-76|sim-77|sim-78|sim-79|sim-80|sim-81|sim-82|sim-83|sim-84|sim-85|sim-86|sim-87|sim-88|sim-89|sim-90|sim-91|sim-92|sim-93|sim-94] [--reference DIR] [--summary|--json|--check|--propose]')
  const catalog = fromTables(readReference(resolve(reference)), edition)
  if (mode !== '--propose') validate(catalog, edition)
  if (mode === '--check') {
    requireFact(Buffer.from(canonical(catalog)).equals(readFileSync(0)), 'input differs from canonical catalog')
  }
  if (mode === '--json') process.stdout.write(canonical(catalog))
  else console.log(JSON.stringify({ ...catalog.summary, sha256: digest(catalog) }, null, 2))
}

if (import.meta.main) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.code ? `inventory read failed (${error.code})` : error.message)
    process.exitCode = 1
  }
}
