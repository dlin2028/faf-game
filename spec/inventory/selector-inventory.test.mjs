import assert from 'node:assert/strict'
import { test } from 'node:test'
import { digest, fromTables, readReference, validate } from './catalog.mjs'
import { selection } from './edition.mjs'
import { resources } from './resources.mjs'
import { selectors } from './selectors.mjs'
import { tables } from './tables.mjs'
import { reviewedTrails } from './trails.mjs'

const read = readReference(process.env.INVENTORY_REFERENCE)
const pairs = [
  ['T63/a30', 'uea0305', 4, 'Turret_Down_02', 'final1'],
  ['T63/a30', 'ura0104', 6, 'Char01', 'final3'],
  ['T63/a30', 'url0309', 3, 'Buildpoint_Right', 'final3'],
  ['T59/a29', 'uaa0203', 9, 'Turret_Muzzle03', 'final2'],
  ['T59/a29', 'uaa0303', 5, 'Contrail_Right', 'final2'],
  ['T59/a29', 'uaa0304', 1, 'Muzzle', 'final2'],
  ['T59/a29', 'uea0104', 67, 'Back_Up_Muzzle02', 'final1'],
  ['T59/a29', 'uea0104', 72, 'Front_Up_Muzzle02', 'final1'],
  ['T59/a29', 'ura0104', 5, 'Char03', 'final3'],
  ['T59/a29', 'ura0302', 3, 'Contrail_Right', 'final3'],
  ['T59/a29', 'url0208', 6, 'Front_Left_Wake', 'final3'],
  ['T59/a29', 'url0309', 7, 'Front_Left_Wake', 'final3'],
  ['T59/a29', 'urs0201', 37, 'AA_Barrel_R02', 'final3'],
  ['T59/a29', 'xaa0306', 3, 'Contrail02', 'final2'],
  ['T59/a29', 'xea0002', 6, 'Shell01', 'final1'],
  ['T59/a29', 'xra0305', 8, 'Exhaust02', 'final3'],
  ['T59/a29', 'xra0305', 10, 'Turret_Up_Muzzle_02', 'final3'],
  ['T59/a29', 'xsa0303', 2, 'Contrail_Right', 'final4'],
  ['T59/a29', 'xsl0303', 11, 'Torpedo_Muzzle', 'final4'],
  ['T59/a28', 'xsb2101', 4, 'Turret_Muzzle_02', 'final4'],
]

const a29 = [
  ['T79/a29', 'ues0202', 24, 'Back_Turret02_Projectile03', 'final1'],
  ['T79/a29', 'uaa0203', 10, 'Turret_Muzzle04', 'final2'],
  ['T79/a29', 'ura0104', 4, 'Char02', 'final3'],
  ['T79/a29', 'urs0201', 39, 'AA_Barrel_L01', 'final3'],
  ['T79/a29', 'xsl0303', 10, 'Exhaust_Center', 'final4'],
]

function removeMeasuredPairs(catalog, pairs) {
  const models = new Map(catalog.files.map(m => [m.vpath, m]))
  for (const [prefix, unit, slot, selector, profile] of pairs) {
    const model = models.get(`/units/${unit}/${unit}_lod0.scm`)
    assert.equal(model.names.filter(n => n.name === selector && n.index === slot).length, 1)
    assert.deepEqual(model.queries.filter(q => q.selector === selector), [{
      source: 'fixtures/' + prefix + '-model-queries.tsv',
      api: 'cfunc_EntityIsValidBoneL', arg: 2, rule: 'test', kind: 'string',
      selector, index: String(slot), status: 'hit', tests: [profile],
    }])
    model.queries = model.queries.filter(q => q.selector !== selector)
    model.names = model.names.filter(n => n.name !== selector)
  }
  catalog.summary.names -= pairs.length
  catalog.summary.generatedQueries -= pairs.length
}

test('only the five T79 pairs and twenty earlier additions separate the three catalog editions', () => {
  const catalog = fromTables(read)
  assert.equal(catalog.summary.names, 1501)
  assert.equal(catalog.summary.generatedQueries, 5502)
  assert.equal(digest(catalog), '52e35fa015990be068870171e4da94f1d7d67d07afcc87a22b121891759f4f62')
  removeMeasuredPairs(catalog, a29)
  assert.equal(digest(catalog), 'ed6d323130fd06cc1204db8c23fa92725ecac76d913d35f9f349766e5a8a0031')
  assert.equal(catalog.summary.names, 1496)
  assert.equal(catalog.summary.generatedQueries, 5497)
  assert.equal(new Set(pairs.map(p => p[1])).size, 16)
  removeMeasuredPairs(catalog, pairs)
  assert.equal(digest(catalog), '5e2172357edac306554596a2991525fdedc6428fdcc7b1b371c06d3769422802')
})

test('each of the 166 additional tables is pinned, normalized and read once', () => {
  const inputs = new Map()
  const checked = reviewedTrails(source => {
    assert.ok(!inputs.has(source))
    const value = read(source).replace(/\r?\n/g, '\r\n')
    inputs.set(source, value)
    return value
  })
  for (const [prefix, count] of [['T59/', 112], ['T63/', 33], ['T79/', 21]]) {
    const files = [...inputs.keys()].filter(path => path.startsWith('fixtures/' + prefix))
    assert.equal(files.length, count)
    for (const file of files) {
      assert.equal(checked(file), inputs.get(file).replaceAll('\r\n', '\n'))
      assert.throws(() => reviewedTrails(source => inputs.get(source) + (file === source ? '\n' : '')),
        /unreviewed T(59|63|79) evidence/, file)
    }
  }
})

const cache = new Map()
function original(source) {
  if (!cache.has(source)) cache.set(source, read(source).replaceAll('\r\n', '\n'))
  return cache.get(source)
}
const inputs = resources(tables(original))

function qualifyWith(reader, edition) {
  const catalog = new Map([...inputs.catalog].map(([path, m]) => [path, { ...m }]))
  selectors(tables(reader), { ...inputs, catalog }, edition)
}

test('the selector checks also accept the unmodified tables without the digest gate', () => {
  qualifyWith(original)
})

test('only the seven T104 pairs separate sim-34 from the D11 catalog', () => {
  assert.deepEqual(selection(['--edition', 'sim-34', '--summary']), { edition: 'sim-34', args: ['--summary'] })
  for (const name of ['sim-112', 'SIM-34', '', null, ['sim-34']]) {
    assert.throws(() => selection(['--edition', name]))
  }
  const catalog = validate(fromTables(read, 'sim-34'), 'sim-34')
  assert.throws(() => validate(catalog, 'sim-33'))
  assert.deepEqual([catalog.summary.generatedQueries, catalog.summary.names, catalog.summary.misses],
    [5509, 1508, 155])
  removeMeasuredPairs(catalog, [
    ['T104/a29', 'ura0104', 26, 'Front_Right_Leg03_B02', 'final3'],
    ['T104/a29', 'urs0201', 32, 'CannonBarrel_L', 'final3'],
    ['T104/a29', 'urs0201', 38, 'AA_Barrel_L02', 'final3'],
    ['T104/a29', 'xea0306', 111, 'AA_Turret03_Muzzle01', 'final1'],
    ['T104/a29', 'xea0306', 112, 'AA_Turret04_Muzzle01', 'final1'],
    ['T104/a29', 'xea0306', 104, 'AA_Turret01_Muzzle01', 'final1'],
    ['T104/a29', 'xea0306', 94, 'AA_Turret02_Muzzle01', 'final1'],
  ])
  assert.equal(digest(catalog), 'd826d542a7cb5e27ef61b9fd8f87664dd33e60eb63ca5d8979366eeef96d9534')
  validate(catalog, 'sim-33')
  assert.throws(() => validate(catalog, 'sim-34'))
})

test('sim-34 pins T05 scales, all eight T104 tables and the D11 evidence', () => {
  const changed = file => source => original(source) + (file === source ? '\n' : '')
  const names = ['a29-model-queries', 'controls', 'observed-controls', 'passes', 'plan', 'readers', 'reads', 'results']
  for (const name of names) {
    const reader = changed('fixtures/T104/' + name + '.tsv')
    assert.throws(() => reviewedTrails(reader, 'sim-34'), /unreviewed T104/)
    reviewedTrails(reader, 'sim-33')
  }
  assert.throws(() => reviewedTrails(changed('fixtures/D11/captures.tsv'), 'sim-34'), /unreviewed D11/)
  assert.throws(() => reviewedTrails(changed('fixtures/T05/scale.tsv'), 'sim-34'), /unreviewed T05/)
})

test('T104 enforces exact observations, paired outcomes and previously free slots before pinning', () => {
  qualifyWith(original, 'sim-34')
  const prior = 'ura0104_lod0.scm\tcfunc_CreateAimControllerL\t3\tactor\tstring\tBack_Up_Turret\t17\thit'
  const probe = 'ura0104_lod0.scm\tcfunc_EntityIsValidBoneL\t2\ttest\tstring\tFront_Right_Leg03_B02\t'
  for (const [name, before, after] of [
    ['T06/model-queries', prior, probe + '-\tmiss'],
    ['T06/model-queries', prior, probe + '26\thit'],
    ['T104/results', 'hit\t26\tmiss\t-', 'hit\t26\thit\t26'],
    ['T104/results', 'hit\t26\tmiss\t-', 'hit\t25\tmiss\t-'],
    ['T104/a29-model-queries', 'Leg03_B02', 'Leg03_b02'],
    ['T104/a29-model-queries', 'CannonBarrel_L\t32', 'CannonBarrel_R\t32'],
    ['T104/a29-model-queries', 'AA_Barrel_L02\t38', 'CannonBarrel_L\t32'],
    ['T104/a29-model-queries', 'AA_Barrel_L02\t38', 'AA_Barrel_L02\t37'],
    ['T104/a29-model-queries', 'Leg03_B02\t26', 'Leg03_B02\t25'],
    ['T104/a29-model-queries', 'Leg03_B02\t26', 'Leg03_B02\t26.5'],
    ['T104/a29-model-queries', 'Leg03_B02\t26', 'Leg03_B02\t59'],
    ['T104/a29-model-queries', '26\thit\tfinal3', '26\thit\tfinal1'],
    ['T104/a29-model-queries', 'EntityIsValidBoneL\t2', 'EntityIsValidBoneL\t3'],
    ['T104/a29-model-queries', 'EntityIsValidBoneL\t2\ttest', 'CreateAttachedEmitterL\t2\textended'],
  ]) {
    const file = 'fixtures/' + name + '.tsv'
    const altered = original(file).replace(before, after)
    assert.notEqual(altered, original(file))
    assert.throws(() => qualifyWith(source => source === file ? altered : original(source), 'sim-34'), /T104/, after)
  }
})

for (const [issue, path, before, after] of [
  ['wrong reported actor', 'T63/a30-requests', 'url0309\turl0309', 'url0309\tura0104'],
  ['beam endpoint argument', 'T63/a30-requests', 'EntityToEntityL\t2', 'EntityToEntityL\t4'],
  ['valid strict caller used instead of HideBone', 'T59/a29-requests', 'UnitHideBoneL', 'UnitShowBoneL'],
  ['wrong HideBone log stack', 'T59/a29-stack', '\tHideBone\t', '\tShowBone\t'],
  ['wrong caller in the log', 'T59/a29-logged', 'cfunc_UnitHideBoneL', 'cfunc_UnitShowBoneL'],
  ['unaccounted ordered call', 'T59/a29-error-order', '1\t1\n', '1\t2\n'],
  ['double counted call', 'T59/a52-requests', 'error\t85', 'error\t86'],
  ['ordinary misses treated as errors', 'T59/a29-observed', '\t1100\t0\t3240', '\t1101\t0\t3239'],
  ['unresolved error', 'T59/a07-observed', '\t784\t0', '\t784\t1'],
  ['wrong T53 origin', 'T59/a07-prior', 'T53/d09', 'T56/e09'],
  ['wrong T57 origin', 'T59/a52-prior', 'T57/a30', 'T57/a14'],
  ['wrong T63 origin', 'T59/a29-prior', 'T63/a30', 'T57/a30'],
  ['wrong T59 slot', 'T59/a52-prior', 'A29\t72', 'A29\t71'],
  ['misstated actor bound', 'T59/a29-actors', 'final1\t76', 'final1\t75'],
  ['wrong measured provider', 'T63/a30-reads', 'sim-29', 'sim-26'],
  ['wrong reference result', 'T59/a28-lookups', '4\thit\ttrue', '3\thit\ttrue'],
  ['contradictory reported miss', 'T63/a30-lookups', 'miss\tfalse', 'miss\ttrue'],
  ['wrong caller for a validity lookup', 'T59/a29-lookups', 'EntityIsValidBoneL', 'UnitHideBoneL'],
  ['missing comparison arm', 'T63/a30-controls', 'sim-29\tfalse', 'sim-29\ttrue'],
  ['wrong recording', 'T59/a29-controls', '776693a9', '876693a9'],
  ['lost report distinction', 'T63/a30-coverage', 'final3\t1', 'final3\t2'],
  ['wrong target count', 'T59/a29-counts', '_lod0.scm\t2', '_lod0.scm\t1'],
  ['overwritten measured slot', 'T59/a29-model-queries', 'Char03\t5', 'Char03\t29'],
  ['out of range index', 'T59/a29-model-queries', 'Front_Up_Muzzle02\t72', 'Front_Up_Muzzle02\t76'],
  ['wrong target order', 'T59/a29-targets', '\t1\tFront_Up_Muzzle02', '\t2\tFront_Up_Muzzle02'],
  ['existing negative binding', 'T06/model-queries',
    'ura0104_lod0.scm\tcfunc_CreateAimControllerL\t3\tactor\tstring\tBack_Up_Turret\t17\thit',
    'ura0104_lod0.scm\tcfunc_EntityIsValidBoneL\t2\ttest\tstring\tChar02\t-\tmiss'],
  ['prior T59 slot occupied', 'T79/a29-model-queries', 'Char02\t4', 'Char02\t5'],
  ['previous positive name', 'T79/a29-model-queries', 'Char02\t4', 'Char03\t4'],
  ['upper bound exceeded', 'T79/a29-model-queries', 'Turret_Muzzle04\t10', 'Turret_Muzzle04\t11'],
  ['unmeasured free slot', 'T79/a29-model-queries', 'Char02\t4', 'Char02\t3'],
  ['negative result as an addition', 'T79/a29-model-queries', 'Char02\t4\thit', 'Char02\t-\tmiss'],
  ['wrong creation field', 'T79/a29-model-queries', 'Char02\t4\thit\tfinal3', 'Char02\t4\thit\tfinal2'],
  ['wrong failed call count', 'T79/requests', 'error\t32', 'error\t31'],
  ['unsupported origin', 'T79/reads', 'sim-30', 'sim-29'],
  ['wrong actor bound', 'T79/actors', 'final3\t59', 'final3\t60'],
  ['generated hit', 'T79/short-lookups', 'hit\t-\tmiss', 'hit\t24\thit'],
  ['missing final3 report filled in', 'T79/short-readers', '61\t3\t2\t1', '61\t3\t2\t2'],
  ['missing observed role', 'T79/short-readers', 'reference\tobserved', 'reference\tplain'],
]) {
  test('reject ' + issue + ' independently of the digest gate', () => {
    const file = 'fixtures/' + path + '.tsv'
    const replacement = original(file).replace(before, after)
    assert.notEqual(replacement, original(file))
    assert.throws(() => qualifyWith(source => source === file ? replacement : original(source)), /T59|T63|T79/)
  })
}
