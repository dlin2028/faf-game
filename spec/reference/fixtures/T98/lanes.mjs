import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {plan,planHash,sha256} from './fixture.mjs'
import {validId} from './study.mjs'

const live = plan.liveBeatsInclusive[1]+1
const modes = ['clean','sampled']
const lanes = [...'cuendx']
const digest = /^[0-9a-f]{16}$/
const lines = text => text ? text.split(/(?<=\n)/) : []
const body = line => line.replace(/\r?\n$/,'')

function samples(text,count,step) {
  const rows = lines(text)
  const pattern = step === 1 ? digest : /^[0-9a-f]{32}$/
  const name = step === 1 ? 'state' : 'check'
  assert.equal(rows.length,count,'Wrong '+name+' count')
  return rows.map((line,i) => {
    const fields = body(line).split(' ')
    assert.ok(fields.length === 2 && fields[0] === String(i*step) && pattern.test(fields[1]),
      'Malformed '+name+' at beat '+i*step)
    return fields[1]
  })
}

function packets(views,entries,required) {
  const rows = lines(views), data = lines(entries)
  assert.ok(rows.length >= required,'Missing packet through final state')
  let cursor = 0
  const result = rows.map((raw,t) => {
    const fields = body(raw).split(' ')
    const counts = fields.slice(1,7), hashes = fields.slice(7)
    assert.ok(fields.length === 14 && fields[0] === String(t) &&
      counts.every(n => /^(0|[1-9]\d*)$/.test(n) && +n <= data.length) &&
      hashes.every(s => digest.test(s)),'Malformed packet at beat '+t)
    const ordered = []
    for (const [i,lane] of lanes.entries()) {
      let previous = ''
      for (let n=0;n<+counts[i];n++) {
        const line = data[cursor++]
        const [beat,kind,id,value,...extra] = line ? body(line).split(' ') : []
        assert.ok(beat === String(t) && kind === lane && /^[0-9a-f]{8}$/.test(id) &&
          id > previous && digest.test(value) && !extra.length,
          'Missing or malformed entry at beat '+t+' lane '+lane+' row '+cursor)
        ordered.push({raw:line,key:kind+' '+id,value})
        previous = id
      }
    }
    return {raw,hashes,ordered}
  })
  assert.equal(cursor,data.length,'Unexpected entry at row '+(cursor+1))
  return result
}

function validateRole(role,arm,mode) {
  const sampled = mode === 'sampled'
  assert.ok(role.study === plan.study && role.plan === planHash && role.arm === arm &&
    role.mode === mode && role.files === 14 && role.observations === 'tagged rows as predicted' &&
    role.rows === (sampled ? 98 : 9),'Need verified '+arm+' '+mode+' events')
  const clock = role.clock
  assert.ok(clock.phase === 'clock' && clock.variant === 'U' && clock.rows === 33 &&
    clock.setupWait === 4 && clock.observations === 'clock-as-predicted','Invalid clock')
  for (const hash of [role.log,role.receipt,role.t96Receipt,role.events,role.projection,clock.log,clock.receipt])
    assert.match(hash,/^[0-9a-f]{64}$/)
  if (sampled) {
    assert.ok(validId(role.owner) && validId(role.parcel) && role.owner !== role.parcel,
      'Need distinct unsigned birth IDs')
  } else {
    assert.ok(role.owner === null && role.parcel === null,'Unexpected birth reading')
    assert.equal(role.projection,role.events,'Wrong clean projection')
  }
}

function same(left,right,fields) {
  for (const field of fields) assert.equal(left[field],right[field],'Disagreement on '+field)
}

export function admit({advances,server,clean,sampled}) {
  const {arm,owner,parcel,t96Receipt} = server.role
  assert.ok(plan.casesInOrder.some(c => c.id === arm),'Unknown T98 case')
  validateRole(server.role,arm,'sampled')
  validateRole(clean.role,arm,'clean')
  validateRole(sampled.role,arm,'sampled')
  same(server.role,sampled.role,['receipt','events','owner','parcel','projection','t96Receipt'])
  same(server.role,clean.role,['projection','t96Receipt'])
  assert.notEqual(server.role.receipt,clean.role.receipt,'Expected separate clean inputs')
  assert.ok(Number.isSafeInteger(advances) && advances+3 >= live,'Invalid recorded advances')
  const count = advances+3
  const states = samples(server.states,live,1)
  const [check] = samples(server.checks,1,50)
  const clock = server.role.clock.receipt
  const registry = sha256(clean.registry)
  assert.ok(clean.registry.length && registry === sha256(sampled.registry),'Registry disagreement')
  const readers = {}, coverage = {}
  for (const [mode,data] of Object.entries({clean,sampled})) {
    assert.equal(data.role.clock.receipt,clock,'Clock identity')
    const replay = samples(data.states,count,1)
    const checks = samples(data.checks,Math.ceil(count/50),50)
    for (const [t,state] of states.entries())
      assert.equal(replay[t],state,mode+' state disagreement at beat '+t)
    assert.equal(checks[0],check,mode+' check disagreement at beat 0')
    const packetsByBeat = packets(data.views,data.entries,count)
    readers[mode] = {states:replay,packets:packetsByBeat}
    coverage[mode] = {states:count,checks:checks.length,packets:packetsByBeat.length,
      entries:lines(data.entries).length}
  }
  for (const key of ['states','checks']) {
    const a = lines(clean[key]), b = lines(sampled[key])
    for (const [i,row] of a.entries())
      assert.equal(row,b[i],'Reader '+key+' disagreement at beat '+i*(key === 'checks' ? 50 : 1))
  }
  const shared = Math.min(coverage.clean.packets,coverage.sampled.packets)
  for (let t=0;t<shared;t++) {
    const a = readers.clean.packets[t], b = readers.sampled.packets[t]
    assert.equal(a.raw,b.raw,'Reader packet disagreement at beat '+t)
    for (const [i,row] of a.ordered.entries())
      assert.equal(row.raw,b.ordered[i].raw,'Reader entry disagreement at beat '+t+' index '+i)
  }
  for (const mode of modes) {
    const rest = readers[mode].packets.slice(shared)
    coverage[mode].unmatched = {first:rest.length ? shared : null,packets:rest.length,
      entries:rest.reduce((n,p) => n+p.ordered.length,0)}
  }
  return {summary:{arm,owner,parcel,t96Receipt,clock,check,registry,advances,shared,coverage},readers}
}

function score(before,after,parcel,[start,end]) {
  const changed = Object.fromEntries(plan.lanes.map(lane => [lane,[]]))
  const firstMiss = Object.fromEntries(plan.lanes.map(lane => [lane,null]))
  const entries = [], columns = []
  for (let t=0;t<live;t++) {
    const expected = t >= start && t <= end
    function check(lane,different) {
      if (different) changed[lane].push(t)
      if (different !== expected) firstMiss[lane] ??= {t,expected,different}
    }
    check('state',before.states[t] !== after.states[t])
    const a = before.packets[t], b = after.packets[t]
    const fields = [...lanes,'army'].filter((_,i) => a.hashes[i] !== b.hashes[i])
    if (fields.length) columns.push({t,fields})
    check('packet',body(a.raw) !== body(b.raw))
    const offset = entries.length
    for (let i=0;i<Math.max(a.ordered.length,b.ordered.length);i++) {
      const left = a.ordered[i], right = b.ordered[i]
      if (left?.key !== right?.key) {
        firstMiss['ordered-entry'] ??= {t,i,reason:'key',before:left?.key,after:right?.key}
      } else if (left.value !== right.value) {
        const row = {t,i,key:left.key,before:left.value,after:right.value}
        entries.push(row)
        if (left.key !== parcel)
          firstMiss['ordered-entry'] ??= {...row,reason:'wrong update',expected:parcel}
      }
    }
    check('ordered-entry',entries.length !== offset)
  }
  const first = Object.fromEntries(plan.lanes.map(lane => [lane,changed[lane][0] ?? null]))
  return {pass:plan.lanes.every(lane => !firstMiss[lane]),first,firstMiss,changed,entries,columns}
}

export function compare(left,right) {
  const a = left.summary, b = right.summary
  const pair = a.arm+'-'+b.arm
  const expected = plan.predictedChangedBeatsInclusiveByPair[pair]
  assert.ok(expected,'Unknown or reversed comparison')
  same(a,b,['clock','owner','parcel','check','registry'])
  if (a.arm[1] === b.arm[1]) same(a,b,['t96Receipt'])
  const parcel = 'e '+Number(a.parcel).toString(16).padStart(8,'0')
  const result = {pair,parcel,expected}
  for (const mode of modes)
    result[mode] = score(left.readers[mode],right.readers[mode],parcel,expected)
  return {...result,pass:modes.every(mode => result[mode].pass)}
}

const read = path => {
  assert.ok(isAbsolute(path),'Use absolute private paths')
  return readFileSync(path)
}
const json = path => JSON.parse(read(path).toString('utf8').replace(/^\uFEFF/,''))

export function fromManifest(path) {
  const data = json(path)
  for (const key of ['server',...modes]) {
    const role = data[key]
    role.role = json(role.role)
    role.states = read(role.states).toString('utf8')
    role.checks = read(role.checks).toString('utf8')
    if (key !== 'server') {
      role.registry = read(role.registry)
      role.views = read(role.views).toString('utf8')
      role.entries = read(role.entries).toString('utf8')
    }
  }
  return admit(data)
}

export function* series(cases) {
  const admitted = new Map()
  const pending = new Set(Object.keys(plan.predictedChangedBeatsInclusiveByPair))
  for (const trial of cases) {
    const id = plan.casesInOrder[admitted.size]?.id
    assert.equal(trial.summary.arm,id,'Require DB PB DF PF in order')
    admitted.set(id,trial)
    yield trial.summary
    for (const pair of pending) {
      const [left,right] = pair.split('-')
      if (!admitted.has(left) || !admitted.has(right)) continue
      if (pair === plan.scoreLastSeparately && pending.size !== 1) continue
      const result = compare(admitted.get(left),admitted.get(right))
      yield result
      if (!result.pass) return
      pending.delete(pair)
    }
  }
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  assert.ok(paths.length >= 1 && paths.length <= 4,'node lanes.mjs DB [PB [DF [PF]]]')
  for (const result of series(paths.values().map(fromManifest))) {
    console.log(JSON.stringify(result))
    if (result.pass === false) process.exitCode = 1
  }
}
