import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const hash = text => createHash('sha256').update(text).digest('hex')
const digest = /^[0-9a-f]{64}$/
const labels = ['old', 'recent', 'forward', 'reverse']
const candidate = 'content/units/url0001/url0001_lod0.scm'
const second = 'content/units/xsl0001/xsl0001_lod0.scm'
const fields = [
  ['A12', '005', 'lichen_court', 2],
  ['A30', '001', 'march_of_terns', 8],
  ['A08', '002', 'sable_tide', 8],
  ['A25', '003', 'ferryman_steps', 6],
  ['A22', '004', 'salt_pan_hollow', 4],
  ['A37', '006', 'tern_flats', 3],
]
const periods = [0, 50, 100, 150]
const number = n => assert(Number.isSafeInteger(n) && n >= 0)
const pin = p => {
  assert.match(p.sha256, digest)
  number(p.bytes)
  assert(p.bytes > 0)
}

function table(text, header) {
  const [first, ...rows] = text.split('\n')
  assert.equal(first, header.replaceAll(' ', '\t'))
  assert.equal(rows.pop(), '')
  return rows.map(line => {
    assert.match(line, /^[A-Za-z0-9_./\t-]+$/)
    const cells = line.split('\t')
    assert.equal(cells.length, header.split(' ').length)
    return cells
  })
}

export function load(dir = import.meta.dirname) {
  const read = name => readFileSync(join(dir, name), 'utf8').replaceAll('\r\n', '\n')
  const pins = JSON.parse(read('pins.json'))
  function checked(name) {
    const text = read(name)
    assert.equal(hash(text), pins[name], name)
    return text
  }
  return {
    data: JSON.parse(checked('evidence.json')),
    changes: table(checked('changes.tsv'), 'path mounted old_bytes old_sha256 recent_bytes recent_sha256'),
    samples: table(checked('samples.tsv'), 'case kind beat old recent forward reverse'),
    comparisons: table(checked('comparisons.tsv'), 'case arm reference states same_states changed_states first_state last_state checks same_checks changed_checks first_check last_check')
  }
}

function validateRoots({ data, changes }) {
  assert.deepEqual([data.stop, data.seed, data.speed, data.focus, data.view], [174, 4165, 10, -1, 1])
  assert.equal(data.engine, '3478e1617c8d20e97d5ec1789c58b70ebf759406')
  assert.deepEqual(data.providers, {
    11: '4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
    26: '8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab'
  })
  assert.deepEqual(data.tools.map(t => [t.name, t.bytes, t.sha256]), [
    ['server', 25460736, 'd7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b'],
    ['reader', 25781248, '4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284'],
    ['lua', 122, '316f493f92a8cb535d927a4b7f0cb779bf060d1ca1f7bd8b47898b2db580bcc3']
  ])
  pin(data.walk)
  assert.equal(data.walk.sha256, '90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1')
  assert.equal(changes.length, 63)
  const paths = changes.map(r => r[0])
  assert.deepEqual(paths, [...new Set(paths)].sort())
  const rows = changes.map(([path, mounted, n, oldHash, m, recentHash]) => {
    assert.equal(mounted, String(+path.startsWith('content/')))
    if (mounted === '1') assert.match(path, /^content\/(units|projectiles)\/[a-z0-9_]+\/[a-z0-9_]+\.scm$/)
    const old = n === '-' ? null : {bytes: Number(n), sha256: oldHash}
    const recent = {bytes: Number(m), sha256: recentHash}
    if (old) pin(old)
    else assert.equal(oldHash, '-')
    pin(recent)
    assert.notEqual(oldHash, recentHash)
    return {path, mounted: mounted === '1', old, recent}
  })
  assert.deepEqual(rows.filter(r => !r.mounted).map(r => r.path),
    ['Maps.ps1','Maps.xaml','NOTICE.md','Play.ps1','Recordings.ps1','Recordings.xaml'])
  const mounted = rows.filter(r => r.mounted)
  assert.equal(mounted.filter(r => r.old).length, 50)
  assert.equal(mounted.filter(r => !r.old && r.path.startsWith('content/projectiles/')).length, 7)
  assert.deepEqual(data.freeze.candidate, [mounted.find(r => r.path === candidate)])
  assert.deepEqual(data.freeze.candidate[0].old,
    {bytes:336540, sha256:'8751372f3028cf9ad714c85abf37fdf7a9422fde7d4e48c6d3d2a9c4d04dd615'})
  assert.deepEqual(data.freeze.candidate[0].recent,
    {bytes:336540, sha256:'6ee40ccfcb0c166ae5340c5e0048666ae64a3e75ca7577bfcbfdb3c89a8a29f5'})
  const observations = data.fields.slice(0, 2).map(({id, readers}, i) => ({
    id, paths: i ? [candidate, second] : [candidate], a: readers[0].interval, b: readers[1].interval
  }))
  const active = mounted.filter(r => [candidate, second].includes(r.path))
  assert.equal(data.freeze.selection, hash(JSON.stringify({observations, active, candidate: data.freeze.candidate})))
  assert.deepEqual(data.roots.map(r => r.label), labels)
  assert.equal(new Set(data.roots.map(r => r.sha256)).size, 4)
  for (const [i, root] of data.roots.entries()) {
    const old = i % 2 === 0
    pin(root)
    assert.equal(root.base, old ? 11 : 26)
    assert.equal(root.files, old ? 6279 : 6286)
    assert.equal(root.bytes, old ? 3378878003 : 3379142683)
    assert.deepEqual(root.swap, i < 2 ? [] : [candidate])
  }
}

function sequence(summary, count) {
  for (const [key, step] of [['states', 1], ['checks', 50]]) {
    assert.match(summary[key].sha256, digest)
    assert.equal(summary[key].rows, Math.ceil(count / step))
    assert.equal(summary[key].step, step)
  }
}

function reports(arrivals, advances) {
  assert.deepEqual(arrivals.map(r => r[0]), periods)
  for (const [beat, before] of arrivals) {
    number(before)
    assert(before >= beat && before < advances && before - beat <= 127)
    if (!beat) assert.equal(before, 0)
  }
}

function warningCounts(row, checksum) {
  assert.deepEqual(row, {
    appData: 1, readPrefs: 1, emptyPrefs: 1, blueprints: 2, session: 1,
    props: 1, checksum, selector: 0, mesh: 0, discarded: 0
  })
}

function validateCapture(f) {
  const c = f.capture
  for (const p of [f.match, f.t52, f.header, f.registry, c.pin]) pin(p)
  for (const sha of [f.t33, f.settings, f.roster, f.ai]) assert.match(sha, digest)
  assert.equal(new Set([f.t33, f.t52.sha256, c.pin.sha256]).size, 3)
  assert.deepEqual(f.header, c.header)
  assert(f.t52.bytes > c.pin.bytes)
  assert.equal(f.registry.sha256, 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
  number(c.advances)
  assert(c.advances >= 174 && c.advances <= 273)
  assert.equal(c.pin.bytes, c.header.bytes + 4 + c.advances * 7 + c.arrival.length * 23)
  reports(f.t52Reports, f.server.states.rows)
  reports(c.arrival, c.advances)
  assert.deepEqual(c.missing, [])
  warningCounts(c.warnings, 0)
  const full = f.server.states.rows
  number(full)
  assert(full > 175)
  sequence(f.server, full)
  sequence(f.reader, full + 2)
  sequence(f.interval, 175)
  assert.deepEqual(f.interval, c.interval)
  assert.deepEqual(c.interval, f.readers[1].interval)
}

function validateReader(r, i, f, root) {
  const {access, view} = r
  const {advances, arrival} = f.capture
  const expected = [0, 3].includes(i) ? [100, 150] : []
  assert.equal(r.input, f.capture.pin.sha256)
  assert.equal(r.binding, root.sha256)
  assert.equal(r.exit, Number(expected.length > 0))
  assert.deepEqual(r.mismatch, expected)
  warningCounts(r.warnings, expected.length)
  sequence(r.complete, advances + 3)
  sequence(r.interval, 175)
  assert.equal(access.registry, 5334)
  assert.equal(access.packages, 7)
  assert.equal(access.generation, '606cdcc464c9d167')
  assert.match(access.trace, digest)
  assert(access.models > 0 && access.clips > 0)
  assert.equal(access.content, access.models + access.clips + 4)
  assert.equal(access.walk, 1)
  assert.deepEqual(access.activations, f.seats < 4 ? ['URL0001'] : ['URL0001','XSL0001'])
  assert.equal(access.changedReads, access.activations.length)
  assert.equal(access.statOnly + access.changedReads, 50)
  assert.equal(access.unseen, 7)
  assert.deepEqual(Object.keys(access.operations), ['read', 'map', 'open', 'stat', 'list', 'listed'])
  for (const count of Object.values(access.operations)) {
    number(count)
    assert(count > 0)
  }
  assert.deepEqual(view.desyncs, arrival.filter(([b]) => expected.includes(b)).map(([, n]) => n + 1))
  number(view.packets)
  number(view.entries)
  assert(view.packets >= 175 && view.entries > 175)
  for (const k of ['views', 'otherColumns', 'records', 'otherRecords', 'otherLaneSizes', 'raw']) assert.match(view[k], digest)
  const same = f.readers[[0, 1, 1, 0][i]]
  for (const k of ['entries', 'otherColumns', 'otherRecords', 'otherLaneSizes']) assert.equal(view[k], f.readers[0].view[k])
  for (const k of ['views', 'records', 'ownership']) assert.deepEqual(view[k], same.view[k])
  assert.deepEqual(r.interval, same.interval)
  assert.deepEqual(view.ownership.map(g => g.owner), f.seats >= 6 ? [1, 5] : [1])
  for (const g of view.ownership) {
    assert.match(g.sha256, digest)
    assert.equal(g.rows, 175)
  }
}

function checkSamples(f, rows) {
  assert.equal(rows.length, 179)
  const states = rows.slice(0, 175)
  const checks = rows.slice(175)
  for (const [kind, group, step] of [['state', states, 1], ['check', checks, 50]]) {
    for (const [i, r] of group.entries()) {
      assert.deepEqual(r.slice(0, 3), [f.id, kind, String(i * step)])
      for (const s of r.slice(3)) assert.match(s, step === 1 ? /^[0-9a-f]{16}$/ : /^[0-9a-f]{32}$/)
      assert.equal(r[3], r[6])
      assert.equal(r[4], r[5])
      assert.equal(r[3] !== r[4], i * step >= 62)
    }
    for (const [i, reader] of f.readers.entries()) {
      const text = group.map(r => r[2] + ' ' + r[3+i] + '\n').join('')
      assert.equal(hash(text), reader.interval[kind + 's'].sha256)
    }
  }
  const pairs = []
  for (const [i, label] of labels.entries()) {
    for (const j of [0, 1]) {
      const pair = [f.id, label, labels[j]]
      for (const group of [states, checks]) {
        const delta = group.filter(r => r[3+i] !== r[3+j])
        pair.push(String(group.length), String(group.length - delta.length), String(delta.length),
          delta[0]?.[2] ?? '-', delta.at(-1)?.[2] ?? '-')
      }
      pairs.push(pair)
    }
  }
  return pairs
}

export function validate(db) {
  const {data, samples, comparisons} = db
  validateRoots(db)
  assert.equal(data.fields.length, fields.length)
  assert.equal(samples.length, fields.length * 179)
  assert.equal(new Set(data.fields.map(f => f.capture.pin.sha256)).size, fields.length)
  assert.equal(new Set(data.fields.map(f => f.settings)).size, 1)
  const pairs = []
  for (const [i, f] of data.fields.entries()) {
    assert.deepEqual([f.id, f.label, f.field, f.seats], fields[i])
    assert.equal(f.phase, i < 2 ? 'discovery' : 'held')
    assert.deepEqual(f.readers.map(r => r.label), labels)
    validateCapture(f)
    for (const [k, r] of f.readers.entries()) validateReader(r, k, f, data.roots[k])
    const [old, recent] = f.readers.map(r => r.view)
    assert.notEqual(old.views, recent.views)
    assert.notEqual(old.records, recent.records)
    assert.deepEqual(f.changedEntries, old.ownership.map(({owner}, k) => {
      assert.notEqual(old.ownership[k].sha256, recent.ownership[k].sha256)
      return {owner, lane:'e', family:5, ordinal:0, first:62, last:174, count:113}
    }))
    pairs.push(...checkSamples(f, samples.slice(i * 179, (i + 1) * 179)))
  }
  assert.deepEqual(comparisons, pairs)
}

if (import.meta.main) {
  validate(load())
  console.log('T58 verified 6 captures, 24 readings, 4,200 states and 96 scheduled checks.')
}
