import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { model, clip, chain } from './evaluate.mjs'

function table(path) {
  const file = new URL('./attachments/' + path + '.tsv', import.meta.url)
  const [header, ...lines] = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/)
  const columns = header.split('\t')
  return lines.map(line => {
    const fields = line.split('\t')
    assert.equal(fields.length, columns.length, path)
    return Object.fromEntries(columns.map((k, i) => [k, fields[i]]))
  })
}

const signed = value => {
  const b = Buffer.alloc(4)
  b.writeFloatBE(value)
  return b.toString('hex')
}
const scalar = word => Buffer.from(word, 'hex').readFloatBE()
const units = new Map(table('roster').map(u => [u.id, u]))
const pairs = new Map()
const representatives = new Map()
const pair = ({model, scaleBits}) => model + '@' + scaleBits
for (const u of units.values()) {
  if (u.model === '-') continue
  const paths = representatives.get(u.model) ?? new Set()
  paths.add(pair(u))
  representatives.set(u.model, paths)
  if (!pairs.has(pair(u))) pairs.set(pair(u), {unit:u, points:[]})
}
for (const r of table('controls')) {
  const u = units.get(r.key)
  const {points} = pairs.get(pair(u))
  assert.equal(+r.slot, points.length)
  assert(+r.parent >= -1 && +r.parent < +r.slot)
  points.push({name:r.selector, parent:+r.parent, rest:r.XYZ_WXYZ.split(' ').map(scalar), roles:r.roles})
}
for (const {unit, points} of pairs.values()) assert.equal(points.length, +unit.count)
const declarations = table('bindings')
const queries = table('queries')
const observed = new Set(queries.map(r => units.get(r.key).model))
const reads = new Set([...units.values()].filter(u => +u.t246Cases > 0).map(u => u.model))
const tally = values => Object.fromEntries(Object.entries(Object.groupBy(values, v => v)).map(([k,v])=>[k,v.length]))
const bits = (point, scale) => point.rest.map((v,i) => signed(i < 3 ? v * scale : v)).join(' ')
const retained = u => u.provider.endsWith('.nx2')

export function expandSlots(s) {
  return s.split(',').flatMap(piece => {
    assert.match(piece, /^\d+(?:\.\.\d+)?$/)
    const [lo, hi=lo] = piece.split('..').map(Number)
    assert(lo <= hi && hi < 65536)
    return Array.from({length:hi-lo+1}, (_,i) => lo+i)
  })
}

// The first unequal ancestor identifies the shared cause of all descendant failures.
export function compareRest(points, actual, scale) {
  return points.map((point, slot) => {
    for (const i of chain(points, slot)) {
      if (!actual) return {status:'unavailable', at:i}
      if (!actual[i]) return {status:'missing', at:i}
      if (points[i].parent !== actual[i].parent) return {status:'parent', at:i}
      if (bits(points[i], scale) !== bits(actual[i], scale)) return {status:'local', at:i}
    }
    return {status:'exact', at:slot}
  })
}

// T264 searches a second index. Equal names tie by slot, and the first
// equality reached by the binary search decides the selected slot.
export function nameIndex(points) {
  const names = points.map(({name}, i) => {
    assert.match(name, /^[\x01-\x7f]+$/)
    return {name,i}
  }).sort((a,b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : a.i-b.i)
  return selector => {
    let lo = 0, hi = names.length
    while (lo < hi) {
      const mid = Math.floor((lo+hi)/2)
      const {name,i} = names[mid]
      if (selector===name) return i
      if (selector < name) hi = mid
      else lo = mid+1
    }
    return -1
  }
}

function selector(row, state) {
  if (row.status === 'unresolved') return 'unresolved'
  if (row.status === 'special') return 'special'
  if (row.selectorKind === 'omitted') return 'undisclosed'
  const {unit, actual, paths} = state
  if (!actual) return 'unavailable'
  if (row.status === 'count') return actual.length === +row.slot ? 'count' : 'size'
  if (row.selectorKind === 'name') {
    // The pinned archive has the same lookup table, including undisclosed names.
    const n = retained(unit) ? (row.slot === '-' ? -1 : +row.slot) : state.lookup(row.selector)
    if (row.status === 'miss') return n < 0 ? 'absent' : 'unexpected'
    if (n < 0 || n !== +row.slot) return 'binding'
    return paths[n].status
  }
  assert.equal(row.selectorKind, 'slot')
  return expandSlots(row.selector).map(i => paths[i]?.status ?? 'unresolved').find(s => s !== 'exact') ?? 'exact'
}

function evaluateRest(read) {
  const models = new Map(), states = new Map()
  const slots = [], causes = new Map(), labels = [], sizes = [], local = [], parents = [], raw = []
  for (const [key, {unit,points}] of pairs) {
    const path = unit.model
    if (!models.has(path)) {
      const raw = retained(unit) ? null : read(path)
      const actual = retained(unit) ? points : raw && model(raw)
      models.set(path, actual)
      sizes.push(!actual ? 'unavailable' : actual.length === points.length ? 'exact' : 'different')
    }
    const actual = models.get(path)
    const paths = compareRest(points, actual, scalar(unit.scaleBits))
    const lookup = actual && !retained(unit) ? nameIndex(actual) : null
    states.set(key, {unit, actual, paths, lookup})
    for (const [i, r] of paths.entries()) {
      const expected = points[i].name
      if (expected !== '-') labels.push(!actual ? 'unavailable' : retained(unit) || actual[i]?.name === expected ? 'exact' : 'different')
      const grade = ok => !actual?.[i] ? 'unavailable' : ok ? 'exact' : 'different'
      parents.push(grade(actual?.[i]?.parent === points[i].parent))
      const same = s => actual?.[i] && bits(points[i],s) === bits(actual[i],s)
      local.push(grade(same(scalar(unit.scaleBits))))
      raw.push(grade(same(1)))
      slots.push(r.status)
      if (r.status === 'exact') continue
      const k = key + '#' + r.at
      const cause = causes.get(k) ?? {
        key:unit.id, model:path, scale:unit.scaleBits, slot:r.at, first:r.status,
        query:observed.has(path), read:reads.has(path), affected:0, roles:points[r.at].roles
      }
      cause.affected++
      causes.set(k, cause)
    }
  }
  const variants = u => [...representatives.get(u.model)].map(k => states.get(k))
  const byId = r => selector(r, states.get(pair(units.get(r.id))))
  const byModel = r => {
    const statuses = new Set(variants(units.get(r.key)).map(state=>selector(r,state)))
    return statuses.size > 1 ? 'scale-dependent' : [...statuses][0]
  }
  const requests = [
    ...declarations.map(row=>({origin:'binding', ...row, comparison:byId(row)})),
    ...queries.map(row=>({origin:'query', ...row, comparison:byModel(row)}))
  ]
  const overview = {
    ids:units.size,
    resolved:[...units.values()].filter(r=>r.model!=='-' && r.rule!=='placeholder').length,
    conditional:[...units.values()].filter(r=>r.rule==='placeholder').length,
    unresolved:[...units.values()].filter(r=>r.model==='-').map(u=>u.id),
    models:models.size, scales:states.size, sizes:tally(sizes),
    local:tally(local), unscaled:tally(raw), parents:tally(parents),
    numeric:tally(slots), labels:tally(labels), causes:causes.size,
    observed:observed.size, reads:reads.size,
    unobserved:[...models.keys()].filter(p=>!reads.has(p)&&!observed.has(p)).length,
    bindings:tally(requests.slice(0,declarations.length).map(r=>r.comparison)),
    queries:tally(requests.slice(declarations.length).map(r=>r.comparison))
  }
  return {overview, causes:[...causes.values()], requests, models, states}
}

const actions = table('actions')

// A path may be shared by actors with different control layouts. A load
// proves file use, even when the consuming group cannot be identified.
const laterReads = new Map()
const declared = Map.groupBy(actions,a=>a.clip)
for (const row of table('../../reference/fixtures/T359/observed')) {
  const matches = declared.get(row.clip)
  const groups = new Set(matches?.map(r=>r.group))
  assert(matches && matches.every(r=>r.read_in==='-' && r.provider===row.provider))
  assert(!laterReads.has(row.clip) && /^[1-9][0-9]*$/.test(row.reads))
  assert(groups.size===1 ? groups.has(row.group) : row.group==='-')
  assert(/^[A-Za-z0-9_-]+$/.test(row.job) && /^T[1-9][0-9]*$/.test(row.source))
  assert([row.nativeSHA256,row.accessSHA256].every(pin=>/^[0-9a-f]{64}$/.test(pin)))
  laterReads.set(row.clip,{group:row.group,witness:row.source+'/'+row.job})
}

const channels = Object.groupBy(table('channels'), r => r.group)
// A retained model may have an independently measured binding even where
// the earlier inventory recorded only its slot. Keep this action-specific.
const measuredNames = new Map()
for (const row of table('../../reference/fixtures/T632/controls')) {
  const {group, slot, selector} = row
  if (!['0','2','4','6'].includes(slot)) continue
  const actor = units.get('xeb2402')
  const action = actions.find(r => r.group === group)
  const point = pairs.get(pair(actor)).points[+slot]
  const channel = channels[group][+slot]
  assert(retained(actor) && !retained(action) && action.id === actor.id)
  assert(['304','305'].includes(group) && channel.slot === slot)
  assert.equal(row.scaleBits, actor.scaleBits)
  assert.equal(row.parent, String(point.parent))
  assert.equal(row.restXYZ_WXYZ, bits(point, 1))
  assert.equal(row.frames, action.frames)
  assert.equal(row.duration, action.secondsBits)
  assert.equal(row.referenceDigest, channel.refSha256)
  const key = group + '/' + slot
  assert(point.name === '-' && selector && selector !== '-' && !measuredNames.has(key))
  measuredNames.set(key, selector)
}
assert.equal(measuredNames.size, 8)

const mixed = new Map()
for (const row of [...table('mixed'), ...table('mixed-87'), ...table('mixed-88'), ...table('mixed-89'), ...table('mixed-90'), ...table('mixed-91'), ...table('mixed-92'), ...table('mixed-119')]) {
  const id = [row.group, row.slot, row.pin].join('/')
  assert(!mixed.has(id), 'Duplicate mixed binding '+id)
  mixed.set(id, row.comparison)
}

function digest(c, index) {
  if (index < 0) return '-'
  const buf = Buffer.alloc(c.frames * 28)
  for (let i = 0; i < c.frames; ++i) {
    const key = c.key(index, i)
    for (let j = 0; j < 7; ++j) {
      assert(Number.isFinite(key[j]))
      buf.writeFloatLE(key[j], i * 28 + j * 4)
    }
  }
  return hash('sha256', buf)
}

function comparison(expected, current) {
  if (current === '-') return expected === '-' ? 'none' : 'omitted'
  if (expected === '-') return 'extra'
  return expected === current ? 'exact' : 'different'
}

function evaluateActions(read, models, readScope) {
  assert(['current','T254'].includes(readScope),'Unknown action read scope')
  const cache = new Map(), paths = new Map(), grouped = new Map(), records = []
  const scores = []
  for (const r of actions) {
    const u = units.get(r.id)
    const points = models.get(u.model)
    const fromPackage = retained(r)
    if (!cache.has(r.clip)) {
      const raw = fromPackage ? null : read(r.clip)
      const current = raw && clip(raw)
      const measured = current && hash('sha256', raw)
      const timing = fromPackage ? 'retained' : !current ? 'missing' :
        current.frames === +r.frames && signed(current.seconds) === r.secondsBits ? 'exact' : 'different'
      cache.set(r.clip, {current, measured, timing, signedKeys:new Map()})
    }
    const {current, measured, timing, signedKeys} = cache.get(r.clip)
    const supplemental = readScope==='current' ? laterReads.get(r.clip) : undefined
    const pathRead = supplemental?.witness ?? r.read_in
    const groupRead = supplemental?.group===r.group ? pathRead : r.read_in
    paths.set(r.clip, {timing, observed:pathRead !== '-' || paths.get(r.clip)?.observed === true})
    const key = r.group
    if (!grouped.has(key)) {
      const rows = channels[key].map(point => {
        const i = +point.slot
        const known = pin => mixed.get(key + '/' + i + '/' + pin)
        const expected = point.refSha256
        if (!points || !points[i]) return 'unavailable'
        if (fromPackage && retained(u)) return expected === '-' ? 'none' : 'exact'
        if (timing === 'missing') return comparison(expected, '-')
        let name = points[i].name
        // Keep prior mixed-provider comparisons only while their other input is unchanged.
        if (fromPackage) return known(hash('sha256', name).slice(0,32)) ?? 'unobserved'
        if (retained(u)) {
          const status = known(measured)
          if (status) return status
          if (name === '-') name = measuredNames.get(key + '/' + i)
          if (!name) return 'unobserved'
        }
        if (!signedKeys.has(name)) signedKeys.set(name, digest(current, current.tracks.indexOf(name)))
        return comparison(expected, signedKeys.get(name))
      })
      grouped.set(key, rows)
    }
    const rows = grouped.get(key)
    scores.push(...rows)
    const counts = tally(rows)
    const differing = rows.filter(x => !['none','exact'].includes(x)).length
    records.push({id:r.id, path:r.clip, group:key, timing, read:groupRead, pathRead, differing, counts})
  }
  const observedPaths = [...paths.values()].filter(p => p.observed)
  return {
    actions:{
      ids:new Set(actions.map(r=>r.id)).size, entries:actions.length, groups:grouped.size,
      paths:paths.size, timing:tally([...paths.values()].map(r=>r.timing)),
      read:observedPaths.length, readTiming:tally(observedPaths.map(r=>r.timing)),
      channels:tally(scores),
      missing:[...paths].filter(([,v])=>v.observed&&v.timing==='missing').map(([p])=>p)
    },
    records,
    channelByGroup:grouped
  }
}

export function audit(read, {readScope='current'}={}) {
  const {overview,causes,requests,models} = evaluateRest(read)
  return {overview, causes, requests, ...evaluateActions(read, models, readScope)}
}

// A retained mount is only eligible for comparison after its entire package
// matches the measured provider. No archive, script or art is extracted.
export function installed(directory) {
  const dir = resolve(directory)
  const manifest = readFileSync(join(dir,'manifest.json'))
  const files = new Map(JSON.parse(manifest).files.map(r=>[r.path,r]))
  function verified(path) {
    const expected = files.get(path)
    assert(expected,path)
    const bytes = readFileSync(join(dir,path))
    assert.equal(bytes.length,expected.bytes,path)
    assert.equal(hash('sha256',bytes),expected.sha256,path)
    return bytes
  }
  const providers = table('providers')
  for (const name of ['units.nx2','meshes.nx2']) {
    const expected = providers.find(r=>r.provider===name)
    const path = 'packages/'+name
    assert.equal(files.get(path)?.sha256,expected.sha256,path)
    verified(path)
  }
  const read = path => {
    assert.match(path,/^\/(?:units|env|meshes)\/[a-z0-9_./-]+\.(?:scm|sca)$/)
    assert(!path.includes('..'))
    const key = 'content'+path
    return files.has(key) ? verified(key) : null
  }
  return {manifest:hash('sha256',manifest), ...audit(read)}
}

function report(rows, names) {
  const fields = names.split(' ')
  console.log(fields.join('\t'))
  for (const row of rows) console.log(fields.map(k=>row[k]??'-').join('\t'))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, ,directory, option] = process.argv
  assert(directory,'Supply an installed edition directory')
  const {manifest, overview, actions, causes, requests, records} = installed(directory)
  const summary = JSON.stringify({manifest, overview, actions},null,2)
  if (!option) console.log(summary)
  else if (option === '--causes') {
    const ordered = causes.sort((a,b)=>+b.read - +a.read || b.affected - a.affected)
    report(ordered,'key model scale slot first affected query read roles')
  } else if (option === '--requests') {
    report(requests,'origin id key selectorKind selector operation source scope rule slot status comparison fixtures queryFixtures')
  } else if (option === '--actions') {
    report(records,'id path group timing read pathRead differing')
  } else throw Error('Choose --causes, --requests or --actions')
}
