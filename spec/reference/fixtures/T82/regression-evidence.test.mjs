import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const text = name => readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = str => createHash('sha256').update(str).digest('hex')
const digest = rows => sha(rows.join('\n') + '\n')
function table(name) {
  const [header, ...rows] = text(name).trimEnd().split('\n').map(r => r.split('\t'))
  assert.equal(new Set(header).size, header.length)
  return rows.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((key, i) => [key, row[i]]))
  })
}
const cases = table('regression-cases')
const readers = table('regression-readers')
const starts = table('start-comparisons')
const combat = table('../T24/attack/scenes')
const startStreams = table('start-streams')
const oldStarts = table('start-readers')
const oldAttacks = table('../T24/attack/readers')
const files = table('attack-files')
const outcomes = table('attack-outcomes')
const identities = table('start-identity')
const differences = table('attack-differences')
const pins = Object.fromEntries(table('start-inputs').map(r => [r.item,r.sha256]))
const selected = ['K06','K07']
const parts = ['state', 'checks', 'views', 'entries']
const forTrial = (rows, id) => rows.filter(r => r.trial === id)
const modes = id => ['settle','settleturn'].includes(id) ? ['','obs','id'] : ['','obs']
const sum = (rows, key) => rows.reduce((n,r) => n + Number(r[key]), 0)

test('the four generated files keep their independent identities', () => {
  const expected = {
    S31:'e58b9a2a348b548f00c35203a4a219e02533740a07c45285ea631b7c0d0d52d0',
    K04:'fc373750098e0939b894463be36bc8af3057dff9572516521d175f60f63b03bb',
    K06:'8ca54abe720618862fc7e840ce960deb4ae803dcc6fadb941afd50c90363480b',
    K07:'1ed27dd88257c65ee8f49b2444118f066f510a654b60c54b1a28af883fb2152d'
  }
  const models = table('models')
  for (const [label, key] of Object.entries(expected)) {
    assert.deepEqual(models.filter(r => r.label === label).map(r => r.sha256), [key])
  }
  assert.equal(expected.S31, pins.control4)
  assert.equal(expected.K04, pins.K04)
  assert.equal(sha(text('regression-cases') + text('regression-readers')), '8ab1aa6cc74d258c51b07d153a052baf57714e5d0251eee8bf5071e1c09b6e53')
})

test('the restored rows account for the complete earlier difference sets with no new changes', () => {
  assert.deepEqual(cases.map(r => [r.suite,r.trial]), [
    ...starts.map(r => ['start',r.trial]), ...combat.map(r => ['attack',r.trial])
  ])
  for (const r of cases) {
    const id = r.trial
    const startup = r.suite === 'start'
    const [prior] = forTrial(starts,id)
    const deltas = forTrial(differences,id)
    const reference = forTrial(oldAttacks,id).find(row => row.reader === 'ref')
    const old = startup ? prior.control4_entries : deltas.find(row => row.baseline === 'control4').entries
    const k04 = startup ? prior.different_entries : deltas.find(row => row.baseline === 'reference').entries
    assert.equal(+r.stop, startup ? +prior.stop : 360)
    assert.equal(+r.states, +r.stop + 1)
    assert.equal(+r.checks, 1 + Math.floor(+r.stop / 50))
    assert.equal(r.entries, startup ? prior.live_entries : reference.live_entries)
    assert.equal(r.restored_s31, old)
    assert.equal(r.restored_k04, k04)
    assert.equal(r.first_entry, '-')
    for (const key of ['new_s31','new_k04','different_entries','other_entries','different_states','different_checks','different_views']) {
      assert.equal(r[key], '0')
    }
  }
  const columns = ['states','checks','entries','restored_s31','restored_k04','unit_rows']
  const totals = suite => columns.map(key => sum(cases.filter(r => r.suite === suite), key))
  assert.deepEqual(totals('start'), [1132,32,14386,1016,480,675])
  assert.deepEqual(totals('attack'), [2527,56,40609,2492,78,1882])
})

test('all live digests and observed rows agree with matching reference passes', () => {
  const expected = selected.flatMap(model => cases.flatMap(c => modes(c.trial).map(s => [c.trial, model+s])))
  assert.deepEqual(readers.map(r => [r.trial, r.reader]), expected)
  assert.equal(readers.length, 80)
  for (const c of cases) {
    const id = c.trial
    const startup = c.suite === 'start'
    const origin = startup ? forTrial(startStreams,id).find(r => r.provider === 'reference')
      : forTrial(oldAttacks,id).find(r => r.reader === 'ref')
    const live = digest(parts.map(s => origin[s+'_sha256']))
    const publicHash = startup ? origin.public_sha256 : forTrial(outcomes,id)[0].public_sha256
    const units = startup ? origin.public_rows : forTrial(outcomes,id)[0].unit_samples
    assert.equal(c.unit_rows, units)
    for (const r of forTrial(readers,id)) {
      const mode = r.reader.slice(3)
      assert.equal(r.exit, '0')
      assert.equal(r.mismatches, '0')
      assert.equal(r.other_warnings, '7')
      assert.equal(+r.carrier_reads, id === 'empty' ? 0 : 1)
      assert.equal(r.live_sha256, live)
      assert.equal(r.observed_rows, mode ? units : '0')
      if (mode === 'id') {
        const corrected = forTrial(identities,id).find(x => x.provider === 'reference')
        assert.equal(r.observed_sha256, corrected.corrected_sha256)
        assert.deepEqual([corrected.samples_each,corrected.child1_decimal,corrected.child2_decimal], ['27','1342177282','2'])
      } else {
        assert.equal(r.observed_sha256, mode ? publicHash : '-')
      }
    }
  }
})

test('startup and attack have no positive evidence of the final2 aircraft', () => {
  const final2 = table('../T76/identity-objects').filter(r => r.wave === 'final2' && r.unit === 'uaa0303')
  assert(final2.some(r => r.parent_unit === 'uaa0310' && r.id === '125'))
  for (const r of cases) assert.deepEqual([r.all_aircraft_reads,r.all_aircraft_samples], ['0','0'])
  for (const r of readers) assert.equal(r.aircraft_reads,'0')
})

test('scheduled check rows reconstruct their original stream identities', () => {
  const opening = table('start-checks')
  const fights = table('../T24/attack/checks')
  const changes = table('attack-checks')
  let s31 = 0
  let k04 = 0
  for (const c of cases) {
    const id = c.trial
    const startup = c.suite === 'start'
    const rows = startup ? forTrial(opening,id) : forTrial(fights,id).filter(r => r.provider === 'reference')
    const reference = startup ? forTrial(startStreams,id).find(r => r.provider === 'reference')
      : forTrial(oldAttacks,id).find(r => r.reader === 'ref')
    assert.deepEqual(rows.map(r => +r.beat), Array.from({length: +c.checks}, (_,i) => i * 50))
    assert.equal(digest(rows.map(r => r.beat + ' ' + (startup ? r.reference : r.check))), reference.checks_sha256)
    if (startup) {
      s31 += rows.filter(r => r.reference !== r.control4).length
      k04 += rows.filter(r => r.reference !== r.K04).length
    } else {
      s31 += Number(forTrial(oldAttacks,id).find(r => r.reader === 'cand4').mismatches)
      k04 += forTrial(changes,id).length
    }
  }
  assert.deepEqual([s31, k04], [68,11])
})

test('common shutdown rows agree even when readers stopped at different lengths', () => {
  const counts = []
  let matchesBetweenModels = 0
  for (const c of cases) {
    const runs = forTrial(readers,c.trial)
    const modesHere = modes(c.trial)
    for (const suffix of modesHere) {
      const [six, seven] = runs.filter(r => r.reader.slice(3) === suffix)
      if (six.files_sha256 === seven.files_sha256) matchesBetweenModels++
    }
  }
  assert.equal(matchesBetweenModels, 21)
  for (const model of selected) {
    let referenceMatches = 0
    let observerMatches = 0
    const own = readers.filter(r => r.reader.startsWith(model))
    for (const r of own) {
      const mode = r.reader.slice(3)
      const startup = forTrial(starts,r.trial).length === 1
      const ref = forTrial(startup ? oldStarts : files,r.trial).find(row => row.reader === 'ref' + mode)
      const referenceHash = startup ? ref.files_sha256
        : digest([...parts.map(p => ref[p+'_file_sha256']), pins.order])
      const ordinary = own.find(row => row.trial === r.trial && row.reader === model)
      const aligned = row => ['states','views','entries'].every(s => r['extra_'+s] === row['extra_'+s])
      assert.equal(r.files_sha256 === referenceHash, aligned(ref))
      assert.equal(r.files_sha256 === ordinary.files_sha256, aligned(ordinary))
      assert.deepEqual([r.shared_state_changes,r.shared_view_changes,r.shared_entry_changes,r.observer_tail_changes], ['0','0','0','0'])
      if (r.files_sha256 === referenceHash) referenceMatches++
      if (mode === 'obs' && r.files_sha256 === ordinary.files_sha256) observerMatches++
    }
    counts.push([model,referenceMatches,observerMatches])
  }
  assert.deepEqual(counts, [['K06',20,12],['K07',19,10]])
})
