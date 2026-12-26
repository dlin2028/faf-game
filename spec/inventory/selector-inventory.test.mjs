import assert from 'node:assert/strict'
import { test } from 'node:test'
import { digest, fromTables, readReference } from './catalog.mjs'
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

test('twenty exact controlled additions account for the entire catalog change', () => {
  const catalog = fromTables(read)
  const models = new Map(catalog.files.map(m => [m.vpath, m]))
  assert.equal(catalog.summary.names, 1496)
  assert.equal(catalog.summary.generatedQueries, 5497)
  assert.equal(new Set(pairs.map(p => p[1])).size, 16)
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
  assert.equal(digest(catalog), '5e2172357edac306554596a2991525fdedc6428fdcc7b1b371c06d3769422802')
})

test('each of the 145 additional tables is pinned, normalized and read once', () => {
  const inputs = new Map()
  const checked = reviewedTrails(source => {
    assert.ok(!inputs.has(source))
    const value = read(source).replace(/\r?\n/g, '\r\n')
    inputs.set(source, value)
    return value
  })
  for (const [prefix, count] of [['T59/', 112], ['T63/', 33]]) {
    const files = [...inputs.keys()].filter(path => path.startsWith('fixtures/' + prefix))
    assert.equal(files.length, count)
    for (const file of files) {
      assert.equal(checked(file), inputs.get(file).replaceAll('\r\n', '\n'))
      assert.throws(() => reviewedTrails(source => inputs.get(source) + (file === source ? '\n' : '')),
        /unreviewed T(59|63) evidence/, file)
    }
  }
})

const cache = new Map()
function original(source) {
  if (!cache.has(source)) cache.set(source, read(source).replaceAll('\r\n', '\n'))
  return cache.get(source)
}
const inputs = resources(tables(original))

function qualifyWith(reader) {
  const catalog = new Map([...inputs.catalog].map(([path, m]) => [path, { ...m }]))
  selectors(tables(reader), { ...inputs, catalog })
}

test('the selector checks also accept the unmodified tables without the digest gate', () => {
  qualifyWith(original)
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
]) {
  test('reject ' + issue + ' independently of the digest gate', () => {
    const file = 'fixtures/' + path + '.tsv'
    const replacement = original(file).replace(before, after)
    assert.notEqual(replacement, original(file))
    assert.throws(() => qualifyWith(source => source === file ? replacement : original(source)), /T59|T63/)
  })
}
