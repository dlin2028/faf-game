import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { table } from './tables.mjs'

const fixture = name => new URL('../../spec/reference/fixtures/' + name, import.meta.url)
const rows = name => table(fixture(name + '.tsv'))
const panels = [722,725,726,731,732,736,740,741,763,771,778,785,788].map(n => 'T' + n)
const additions = ['T802','T803','T804']
const pin = JSON.parse(readFileSync(fixture('T706/sim-132.json'))).pin
const statuses = ['untested','blocked','matched','different']
const key = t => t.panel + '/' + t.id

const stages = new Map(Object.entries({
  factory: ['census', 'factory', 'release', 'subject'],
  construction: ['subject'],
  interruption: ['cancel', 'census', 'work'],
  movement: ['motion', 'queue', 'travel'],
  patrol: ['order', 'queue', 'travel'],
  reclaim: ['work', 'activity'],
  repair: ['work'],
  capture: ['activity'],
  intel: ['sight'],
  destruction: ['discarded'],
  'death-effects': ['branch', 'link']
}))

const armFields = 'panel id peer role pin script replay manifest events markers unequal neutral complete exercises'.split(' ')
const exerciseFields = 'panel id seq unit mechanic stage scope state rows unequal'.split(' ')

export function armBinding(a, observations) {
  const arm = armFields.map(k => a[k])
  const exercises = observations.map(r => exerciseFields.map(k => r[k]))
  return createHash('sha256').update(JSON.stringify([arm, exercises])).digest('hex')
}

function count(s) {
  assert.equal(typeof s, 'string')
  assert.match(s, /^(0|[1-9]\d*)$/)
  assert(Number.isSafeInteger(+s))
  return +s
}

function index(list, get) {
  const result = new Map(list.map(t => [get(t), t]))
  assert.equal(result.size, list.length, 'Duplicate evidence')
  return result
}

export function panelEvidence(current = false) {
  return panelRows(current ? panels.concat(additions) : panels)
}

function panelRows(names) {
  const accounts = []
  for (const panel of names) {
    const installed = index(rows(panel + '/readers'), t => t.id)
    const arms = rows(panel + '/arms')
    assert.equal(arms.length, installed.size)
    for (const a of arms) {
      const r = installed.get(a.id)
      assert.equal(r.pin, pin)
      assert(['1','true'].includes(r.live) && r.native === '0')
      assert.equal(count(a.states), count(a.cap) + 1)
      assert.equal(count(a.computed), 1 + Math.floor(+a.cap / 50))
      for (const k of ['events','states','entries','stored']) assert.equal(a[k], r[k])
      assert.equal(a.computed, r.computed ?? r.checks)
      for (const k of ['script','replay','manifest']) {
        assert.match(a[k], /^[0-9a-f]{64}$/)
        if (k in r) assert.equal(r[k], a[k])
      }
      if (additions.includes(panel)) {
        assert.match(a.eventsSHA256, /^[0-9a-f]{64}$/)
        if (r.ordered === '1') assert.equal(a.eventsSHA256, r.eventsSHA256)
        assert.equal(a.views, a.states)
        assert(count(a.advances) >= count(a.cap))
      }
      let lastAdvance = 0
      const reports = a.beatAtAdvance.split(',').map(t => {
        const [beat, advance, extra] = t.split('@')
        assert.equal(extra, undefined)
        assert(count(advance) >= count(beat) && +advance >= lastAdvance)
        if (a.advances !== undefined) assert(+advance <= count(a.advances))
        lastAdvance = +advance
        return +beat
      })
      assert.equal(reports.length, count(a.stored))
      const missing = a.missing === '-' ? [] : a.missing.split(',').map(count)
      const expected = Array.from({length:+a.computed}, (_, i) => 50 * i)
      assert.deepEqual(missing, expected.filter(t => !reports.includes(t)))
      assert.deepEqual(reports, expected.filter(t => !missing.includes(t)))
      assert.equal(reports.length + missing.length, expected.length)
      accounts.push({ panel, ref:a, reader:r, id:a.id, complete:missing.length === 0 })
    }
  }
  return accounts
}

// Attachments have their own point inventory. Preserve the original
// mechanic denominator even when a later protocol adds another order.
export function operationProgress(arms = rows('T787/arms'), exercises = rows('T787/exercises')) {
  return collect(panelEvidence(), arms, exercises)
}

export function currentProgress(through = additions.at(-1)) {
  const end = additions.indexOf(through)
  assert(end >= 0, 'Unknown operation milestone')
  const selected = additions.slice(0, end + 1)
  const enrollments = rows('T787/arms').concat(selected.flatMap(p => rows(p + '/enrollment')))
  const observations = rows('T787/exercises').concat(selected.flatMap(p => rows(p + '/exercises')))
  return collect(panelRows(panels.concat(selected)), enrollments, observations)
}

function collect(accounts, arms, exercises) {
  const evidence = index(accounts, key)
  const enrolled = index(arms, key)
  assert.equal(enrolled.size, evidence.size)
  const seen = new Map()
  for (const a of arms) {
    const { ref, reader, complete } = evidence.get(key(a)) ?? {}
    assert(ref && reader && a.pin === pin)
    for (const k of ['script','manifest','replay']) assert.equal(a[k], ref[k])
    assert.equal(a.markers, ref.events)
    assert.match(a.events, /^[a-f0-9]{64}$/)
    if (reader.eventsSHA256) assert.equal(a.events, reader.eventsSHA256)
    if (reader.ordered) assert.equal(reader.ordered, +a.unequal ? '0' : '1')
    if (reader.unequal) assert.equal(reader.unequal, a.unequal)
    assert(count(a.unequal) <= count(a.markers))
    assert.equal(a.neutral, '1')
    assert.equal(a.complete, complete ? '1' : '0')
    const other = enrolled.get(a.panel + '/' + a.peer)
    assert(other && other.peer === a.id && other.id !== a.id)
    assert.deepEqual([a.role, other.role].sort(), ['ordinary','probe'])
    assert.equal(ref.common, evidence.get(key(other)).ref.common)
    if (a.role === 'ordinary') {
      assert.equal(a.markers, ref.common)
      assert.equal(a.unequal, '0')
      assert.match(a.id, /-a$/)
      const suffix = a.panel === 'T763' && a.id === 'service-763-complete-a' ? '-fx-p' : '-p'
      assert.equal(other.id, a.id.replace(/-a$/, suffix))
    }
    seen.set(key(a), [])
  }

  const base = rows('T706/operations')
  const units = index(base, r => r.id)
  assert.equal(units.size,675)
  const initial = new Map()
  for (const u of base) for (const s of statuses) {
    if (u[s] === '-') continue
    for (const name of u[s].split(',')) {
      const k = u.id + '/' + name
      assert(!initial.has(k))
      initial.set(k,s)
    }
  }
  const state = new Map(initial)
  const labels = new Set()
  const evidenceByOperation = new Map()
  const disposition = new Map()
  for (const r of exercises) {
    const a = enrolled.get(key(r))
    assert(a && units.has(r.unit))
    const list = seen.get(key(r))
    list.push(r)
    assert.equal(count(r.seq), list.length)
    assert(stages.get(r.mechanic)?.includes(r.stage), 'Unsupported observation stage')
    const k = r.unit + '/' + r.mechanic
    const label = [key(r),k,r.stage,r.scope].join('/')
    assert(r.scope && r.stage && !labels.has(label))
    labels.add(label)
    assert(initial.has(k) || (r.mechanic === 'patrol' && r.unit === 'ual0105'))
    const total = count(r.rows), unequal = count(r.unequal)
    assert(unequal <= total)
    assert.equal(r.state, total === 0 ? 'unobserved' : unequal ? 'different' : 'matched')
    const reason = a.complete !== '1' || enrolled.get(a.panel + '/' + a.peer).complete !== '1'
      ? 'incomplete' : !total ? 'unobserved' : !initial.has(k) ? 'extension' : 'measured'
    disposition.set(reason, (disposition.get(reason) ?? 0) + 1)
    if (reason !== 'measured') continue
    if (statuses.indexOf(r.state) > statuses.indexOf(state.get(k))) state.set(k, r.state)
    if (!evidenceByOperation.has(k)) evidenceByOperation.set(k, [])
    evidenceByOperation.get(k).push(r)
  }
  for (const a of arms) {
    const observations = seen.get(key(a))
    assert.equal(observations.length, count(a.exercises))
    assert.equal(a.binding, armBinding(a, observations), 'Changed trial evidence')
  }
  const changes = []
  const totals = Object.fromEntries(statuses.map(s => [s,0]))
  const byUnit = new Map(base.map(r => [r.id, Object.fromEntries(statuses.map(s => [s,[]]))]))
  for (const [k,value] of state) {
    const [id, mechanic] = k.split('/')
    byUnit.get(id)[value].push(mechanic)
    totals[value]++
    const prior = initial.get(k)
    if (value === prior) continue
    const sources = evidenceByOperation.get(k).filter(r => r.state === value).map(r => key(r) + '/' + r.seq)
    assert(sources.length)
    changes.push({ id, mechanic, prior, state:value, sources:sources.sort().join(',') })
  }
  const operations = [...byUnit].map(([id,fields]) => ({id,...Object.fromEntries(
    ['matched','different','blocked','untested'].map(s => [s,fields[s].sort().join(',') || '-']))}))
  return { operations, changes, totals, observations:Object.fromEntries(disposition) }
}

export function tabulate(list) {
  const keys = Object.keys(list[0])
  return [keys.join('\t'),...list.map(row => keys.map(k => row[k]).join('\t'))].join('\n') + '\n'
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  let through
  if (args.at(-1) === '--current') {
    through = additions.at(-1)
    args.pop()
  } else if (args.at(-2) === '--through') {
    through = args.pop()
    assert(through, 'Missing operation milestone')
    args.pop()
  }
  const choice = args[0] ?? 'summary'
  assert(['summary','operations','changes'].includes(choice) && args.length <= 1)
  const { operations, changes, totals, observations } = through ? currentProgress(through) : operationProgress()
  if (choice === 'summary') console.log(JSON.stringify({ids:operations.length,totals,changes:changes.length,observations}))
  else process.stdout.write(tabulate(choice === 'operations' ? operations : changes))
}
