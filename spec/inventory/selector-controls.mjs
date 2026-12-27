import { requireFact, sameSet, uint, unique } from './tables.mjs'

export const fields = [
  { series: 'T63', trial: 'A30', groups: 3, errors: 6, misses: 1187, added: 3, cited: 0 },
  { series: 'T59', trial: 'A29', groups: 25, errors: 1100, misses: 3240, added: 16, cited: 672 },
  { series: 'T59', trial: 'A52', groups: 4, errors: 91, misses: 1410, added: 0, cited: 91 },
  { series: 'T59', trial: 'A07', groups: 1, errors: 2, misses: 784, added: 0, cited: 2 },
  { series: 'T59', trial: 'A28', groups: 1, errors: 2, misses: 1120, added: 1, cited: 0 },
]

const callers = new Map([
  ['cfunc_CreateTrailL', 'CreateTrail'],
  ['cfunc_CreateAttachedEmitterL', 'CreateAttachedEmitter'],
  ['cfunc_CreateLightParticleL', 'CreateLightParticle'],
  ['cfunc_AttachBeamEntityToEntityL', '-'],
  ['cfunc_UnitHideBoneL', 'HideBone'],
])

function compare(rows, columns, expected, at) {
  const keys = columns.split(' ')
  const values = rows.map(row => JSON.stringify(keys.map(key => row[key])))
  sameSet(values, new Set(expected.map(row => JSON.stringify(row.map(String)))), at)
}

function reconcileFailures(read, expect, field, failed) {
  const { series, trial, errors, misses } = field
  const tally = failed.map(() => 0)
  for (const [i, row] of read('error-order', 'ordinal group', errors).entries()) {
    requireFact(+row.ordinal === i + 1, `${row.at} error ordinal`)
    tally[uint(row.group, row.at, 1, failed.length) - 1]++
  }
  const logged = new Map()
  const stack = []
  for (const [i, r] of failed.entries()) {
    const name = callers.get(r.api)
    const rule = name === 'HideBone' ? 'strict' : 'extended'
    const logApi = name === 'HideBone' || name === '-' ? '-' : r.api
    requireFact(name && r.arg === '2' && r.rule === rule &&
      r.case === trial && r.reported === r.unit && r.log_api === logApi &&
      (r.log_actor === '-' || r.log_actor === r.unit) && r.kind === 'string' && r.status === 'error' &&
      uint(r.calls, r.at, 1) === tally[i], `${r.at} incorrect failed call`)
    const key = [r.api, r.selector, r.log_actor, r.log_api].join('/')
    logged.set(key, (logged.get(key) ?? 0) + tally[i])
    stack.push([trial, i + 1, name, r.api, r.calls])
  }
  if (series === 'T59') expect('stack', 'case group log_name native_binding calls', stack)
  expect('logged', 'api selector reported log_api calls', [...logged].map(([key, count]) => [...key.split('/'), count]))
  const statuses = new Map()
  for (const r of read('statuses', 'status count', 8)) unique(statuses, r.status, uint(r.count, r.at), r.at)
  sameSet([...statuses.keys()], new Set(['hit', 'special', 'count', 'miss', 'callback', 'present', 'absent', 'error']), series)
  requireFact(statuses.get('error') === errors && statuses.get('miss') === misses, series + ' status split')
  const total = [...statuses.values()].reduce((sum, n) => sum + n, 0)
  expect('observed', 'case rows errors invalid ordinary_misses unresolved', [[trial, total, errors, 0, misses, 0]])
}

function checkArms(expect, targets, recordings, provider) {
  const controls = [], lookups = [], reads = [], runs = [], coverage = []
  for (const [test, group] of Map.groupBy(targets, t => t.test)) {
    const models = new Map(group.map(t => [t.unit, t.model]))
    const reports = test === 'final3' ? 1 : 2
    runs.push([test, models.size, group.length, 61, 2, 5, 50])
    coverage.push([test, reports, reports === 1 ? '50' : '-', reports === 1 ? '-' : 64])
    for (const source of ['reference', provider]) {
      const hit = source === 'reference'
      const mismatch = Number(!hit && reports === 2)
      for (const observer of [true, false]) {
        controls.push([test, source, observer, recordings.get(test), 5334, 61, 2, reports,
          models.size, 8 + mismatch, mismatch, 'False', mismatch, observer ? hit : '-'])
        for (const [unit, model] of models) reads.push([test, source, observer, unit, model, 1])
      }
      for (const t of group) lookups.push([test, source, t.unit, t.model, 'cfunc_EntityIsValidBoneL',
        2, 'test', 'string', t.selector, hit ? t.index : '-', hit ? 'hit' : 'miss', hit, 1])
    }
  }
  expect('controls', 'test provider observer recording_sha256 registry states checks reports model_reads warnings mismatches ended exit validity', controls)
  expect('lookups', 'test provider unit model api arg rule kind selector index status logged calls', lookups)
  expect('runs', 'test units slots states checks first_state_difference first_check_difference', runs)
  expect('coverage', 'test reports first_missing beat_50_prior_advances', coverage)
  if (provider === 'sim-29') expect('control-reads', 'test provider observer unit model reads', reads)
}

function recordingsFor(table) {
  return new Map(table('fixtures/T06/runs.tsv',
    'test last_beat live_checks server_warnings reader_beats reader_checks reader_warnings selector_calls no_model replay_sha256')
    .map(r => [r.test, r.replay_sha256]))
}

export function qualify(table, prefix, field, catalog, actors, established, targets) {
  const { series, trial, groups, added, cited } = field
  const provider = series === 'T63' ? 'sim-29' : 'sim-26'
  const file = name => 'fixtures/' + prefix + name + '.tsv'
  const read = (name, columns, n) => table(file(name), columns, n)
  function expect(name, columns, rows) {
    const data = read(name, columns, rows.length)
    compare(data, columns, rows, file(name))
  }

  const recordings = recordingsFor(table)
  const failed = read('requests', 'case unit reported model api arg rule kind selector status calls control log_actor log_api', groups)
  reconcileFailures(read, expect, field, failed)
  const sources = new Map()
  const prior = []
  const fresh = []
  const units = new Map()
  const counts = new Map()
  let credited = 0
  for (const r of failed) {
    const { unit, model, selector, control, at } = r
    const entry = catalog.get(model)
    requireFact(actors.get(unit)?.test === control && actors.get(unit).model === model &&
      model === `/units/${unit}/${unit}_lod0.scm` && entry?.provider === 'units.scd' &&
      entry.bone_count && recordings.has(control), `${at} unsupported actor`)
    units.set(unit, [unit, model, control, entry.bone_count, recordings.get(control)])
    const key = [model, selector, control].join('/')
    unique(sources, key, r, at)
    const old = established.get(key)
    if (old) {
      const origin = /^fixtures\/(T\d+)\/([a-z]\d+)-targets\.tsv#L\d+$/.exec(old.at)
      requireFact(origin && old.unit === unit && old.index !== '-' && entry.bindings.get(selector) === +old.index,
        `${at} invalid existing control`)
      prior.push([trial, unit, model, selector, control,
        origin[1] + '/' + origin[2] + '-model-queries.tsv', origin[2].toUpperCase(), old.index, 'hit'])
      credited += +r.calls
    } else {
      const order = (counts.get(unit) ?? 0) + 1
      counts.set(unit, order)
      fresh.push([control, unit, model, order, selector])
    }
  }
  requireFact(credited === cited && fresh.length === added, prefix + ' unsupported control split')
  expect('prior', 'case unit model selector control source source_case index status', prior)
  expect('actors', 'unit model test bound recording_sha256', [...units.values()])
  const reads = read('reads', 'role model source reads', units.size * 3)
  const expectedReads = []
  for (const [,model] of units.values()) {
    const count = reads.find(r => r.model === model)?.reads
    uint(count, file('reads'), 1)
    for (const role of ['reader', 'observer', 't16-plain']) expectedReads.push([role, model, provider, count])
  }
  compare(reads, 'role model source reads', expectedReads, file('reads'))
  expect('counts', 'test unit model count', [...counts].map(([unit, n]) => [actors.get(unit).test, unit, actors.get(unit).model, n]))
  compare(targets, 'test unit model order selector', fresh, file('targets'))
  checkArms(expect, targets, recordings, provider)
  return failed
}

export function qualifyT79(table, actors, catalog, evidence, queries) {
  const file = name => 'fixtures/T79/' + name + '.tsv'
  function expect(name, columns, rows) {
    compare(table(file(name), columns, rows.length), columns, rows, file(name))
  }
  const recordings = recordingsFor(table)
  const requests = [], units = [], reads = [], lookups = []
  // T06 creation order, with the A29 error group and its multiplicity.
  const approved = [
    ['ues0202', 'Back_Turret02_Projectile03', 24, 3, 2],
    ['uaa0203', 'Turret_Muzzle04', 10, 1, 32],
    ['ura0104', 'Char02', 4, 4, 3],
    ['urs0201', 'AA_Barrel_L01', 39, 2, 1],
    ['xsl0303', 'Exhaust_Center', 10, 5, 22],
  ]
  for (const [i, [unit, selector, index, group, count]] of approved.entries()) {
    const q = queries[i]
    const actor = actors.get(unit)
    const model = `/units/${unit}/${unit}_lod0.scm`
    const entry = catalog.get(model)
    const read = evidence.get(model)?.events.get('T06')
    requireFact(actor?.model === model && actor.test === q.tests && recordings.has(q.tests) &&
      read?.data && read.cases === q.tests && entry?.provider === 'units.scd' &&
      q.model === model && q.selector === selector && q.index === String(index) &&
      q.kind === 'string' && q.rule === 'test' && entry.bindings.get(selector) === index,
      `${q.at} unapproved T79 measurement`)
    const api = unit === 'ura0104' ? 'cfunc_CreateLightParticleL' : 'cfunc_CreateAttachedEmitterL'
    requests.push([group, unit, unit, model, api, 2, 'extended', 'string', selector, 'error', count,
      q.tests, unit === 'xsl0303' ? unit : '-', 'new'])
    units.push([unit, model, q.tests, entry.bone_count, recordings.get(q.tests)])
    for (const role of ['reader', 'plain', 'observer']) reads.push([role, model, 'sim-30', unit === 'xsl0303' ? 2 : 1])
    lookups.push([q.tests, unit, model, selector, index, 'hit', '-', 'miss', 'measured'])
  }
  expect('requests', 'group unit reported model api arg rule kind selector status calls control log_actor measurement', requests)
  expect('actors', 'unit model test bound recording_sha256', units)
  expect('reads', 'role model source reads', reads)
  expect('short-lookups', 'test unit model selector reference_index reference generated_index generated classification', lookups)

  const arms = []
  for (const [test, group] of Map.groupBy(queries, q => q.tests)) {
    const sparse = test === 'final3'
    for (const provider of ['reference', 'sim-30']) {
      const mismatch = Number(!sparse && provider === 'sim-30')
      for (const role of ['plain', 'observed']) arms.push([test, provider, role, 61, sparse ? 3 : 12,
        2, sparse ? 1 : 2, mismatch, mismatch, 8 + mismatch, role === 'observed' ? group.length * 2 : 0])
    }
  }
  const keys = 'test provider role live later checks reports mismatches exit warnings'
  const full = keys + ' operations events calls registry_sha256 states_sha256 digests_sha256 notice_order_sha256'
  compare(table(file('short-readers'), full, 16), keys + ' events', arms, file('short-readers'))
}
