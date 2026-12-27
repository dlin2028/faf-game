import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'

const spec = new URL('../../../', import.meta.url)
const read = (file, base = spec) => readFileSync(new URL(file, base), 'utf8').replaceAll('\r\n','\n')
const data = file => records(read(file), file)
const earlier = file => data('reference/fixtures/' + file + '.tsv')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = rows => sha(rows.map(r => r.join('\t') + '\n').join(''))
const column = (rows, key) => rows.map(row => row[key])
const total = (rows, key) => rows.reduce((n,row) => n + Number(row[key]), 0)
const tableNames = 'access arms inputs pairs queries query-changes recordings reports requests streams warnings windows'.split(' ')
const local = name => read(name + '.tsv', import.meta.url)
const tables = Object.fromEntries(tableNames.map(name => [name, records(local(name), name)]))
const {arms, inputs, pairs, queries, recordings, reports, requests, streams, warnings, windows, access} = tables
const ordered = [...'BJPNRHUV']
const bits = ['000','111','011','100','101','110','001','010']
const pin = item => inputs.find(row => row.item === item)
const oldName = {B:'B', J:'split2a'}
const archived = earlier('T101/arms')
const target = '/units/uaa0203/uaa0203_lod0.scm'
const muzzle = 'Turret_Muzzle04'
const emitter = 'cfunc_CreateAttachedEmitterL'
const projectile = 'cfunc_UnitWeaponCreateProjectileL'

test('the published receipts retain the exact aggregate observations', () => {
  assert.equal(sha(tableNames.map(local).join('')), 'f4e66171a5596b83c79b33841d43b3831ab9a780e8a0ac05825f212201209b99')
  for (const rows of Object.values(tables)) {
    for (const row of rows) for (const [key,value] of Object.entries(row)) {
      if (key.endsWith('sha256') && value !== '-') assert.match(value, /^[0-9a-f]{64}$/)
    }
  }
})

test('the match, native programs and mounts use the published inputs', () => {
  const method = read('reference/fixtures/T130/method.md')
  assert.equal(pin('method').sha256, sha(method))
  assert.equal(+pin('method').bytes, Buffer.byteLength(method))
  const server = JSON.parse(read('reproduction/pins.json')).tools.find(x => x.name === 'server_x64.exe')
  assert.equal(+pin('server').bytes, server.bytes)
  assert.equal(pin('server').sha256, server.sha256)
  const refs = earlier('T110/a29-inputs')
  for (const item of ['match','ordinary','observer','sidecar','init']) {
    assert.deepEqual(pin(item), refs.find(r => r.item === item))
  }
  const packages = data('reference/runtime-inputs.tsv').filter(row => row.source === 'faf')
  assert.equal(packages.length, 9)
  assert.deepEqual(inputs.slice(7,16), packages.map(({relative,bytes,sha256}) => ({item:relative,bytes,sha256})))
  assert.equal(pin('sim-32').sha256, archived.find(r => r.arm === 'T').manifest_sha256)
})

function source(edition) {
  const text = read('forms/sim-' + edition + '/changes.jsonl')
  return JSON.parse(text.split('\n').find(line => line.includes('"' + target + '"')))
}

function model(old, fresh, code) {
  const parts = structuredClone(old)
  const [label, parent, point] = [...code].map(bit => (bit === '0' ? old : fresh).joints[10])
  const base = old.joints[parent[1]][2]
  const offset = point[2].map((v,i) => Math.fround(v - base[i]))
  parts.joints[10] = [label[0], parent[1], point[2], 0, offset, [1,0,0,0]]
  return parts
}

function checkMesh(bytes, row) {
  assert.equal(bytes.length, +row.bytes, 'mesh length')
  assert.equal(sha(bytes), row.model_sha256, 'mesh content')
}

test('all eight model digests follow from the published parts and three independent bits', () => {
  const old = source(31), fresh = source(32)
  assert.deepEqual(old.parts, fresh.parts)
  assert.deepEqual(old.joints.slice(0,10), fresh.joints.slice(0,10))
  assert.deepEqual(column(arms,'arm'), ordered)
  assert.deepEqual(column(arms,'bits'), bits)
  const endpoints = earlier('T85/ordinary-models').find(x => x.model === 'UAA0203')
  const meshes = arms.map((row,i) => {
    const part = model(old, fresh, bits[i])
    const [label,parent,point] = part.joints[10]
    assert.deepEqual([row.label,+row.parent,row.point], [label,parent,bits[i][2] === '1' ? 'J' : 'B'])
    const parentPoint = old.joints[parent][2]
    const local = part.joints[10][4]
    const residual = local.map((x,j) => Math.fround(x + parentPoint[j]) - point[j])
    assert.deepEqual(residual, [0,'HV'.includes(row.arm) ? 2 ** -27 : 0,0])
    const bytes = encodeMesh(part)
    checkMesh(bytes,row)
    assert.equal(bytes.toString('ascii',158,+row.names_end-1),label)
    assert(bytes.subarray(+row.names_end-1,+row.joints).every(v => v === 0))
    assert.deepEqual([8,16,28].map(i => bytes.readUInt32LE(i)), [+row.joints,+row.vertices,+row.indices])
    assert.equal(sha(bytes.subarray(+row.vertices,+row.indices)), pin('vertices').sha256)
    assert.equal(sha(bytes.subarray(+row.indices)), pin('indices').sha256)
    assert.equal(+row.manifest_bytes, 1926933)
    assert.equal(+row.total_bytes - bytes.length, +arms[0].total_bytes - Number(arms[0].bytes))
    if (oldName[row.arm]) {
      assert.equal(row.manifest_sha256, archived.find(x => x.arm === oldName[row.arm]).manifest_sha256)
      assert.equal(row.model_sha256, row.arm === 'B' ? endpoints.sim31_sha256 : endpoints.sim32_sha256)
    }
    return bytes
  })
  assert.equal(new Set(column(arms,'manifest_sha256')).size, 8)
  let rejected = 0
  for (const [i,bytes] of meshes.entries()) {
    const row = arms[i]
    for (const [j,other] of meshes.entries()) {
      if (j !== i) assert.throws(() => checkMesh(other,row), /mesh/)
    }
    const last = +row.joints + 10*108
    const offsets = [0,8,16,28,158,157,last-10,last+48,last+64,last+76,last+92,last+96,last+107,+row.vertices,bytes.length-1]
    if (+row.names_end < +row.joints) offsets.push(+row.names_end)
    for (const offset of offsets) {
      const copy = Buffer.from(bytes)
      copy[offset] ^= 1
      assert.throws(() => checkMesh(copy,row), /mesh content/)
      rejected++
    }
  }
  assert.equal(rejected,124)
  const swapped = structuredClone(fresh)
  swapped.joints[9][0] = muzzle
  swapped.joints[10][0] = 'Turret_Muzzle03'
  assert.throws(() => checkMesh(encodeMesh(swapped),arms[1]), /mesh content/)
  const stale = Buffer.from(meshes[1])
  const bind = +arms[0].joints + 1080
  meshes[0].copy(stale,+arms[1].joints + 1080,bind,bind+64)
  assert.throws(() => checkMesh(stale,arms[1]), /mesh content/)
  const sibling = structuredClone(fresh)
  sibling.joints[9][4][1] += 0.01
  assert.throws(() => checkMesh(encodeMesh(sibling),arms[1]), /mesh content/)
})

function difference(lane, a, b, limit) {
  const step = lane === 'state' ? 1 : 50
  const intervals = windows.filter(w => w.stream === lane)
  const beats = []
  let next = 0
  for (const row of intervals) {
    assert.equal(+row.first, next)
    assert.equal(+row.step, step)
    assert.equal(+row.last, next + step * (+row.rows - 1))
    const groups = row.equal_groups.split(',')
    assert.deepEqual([...groups.join('')].sort(), [...ordered].sort())
    const equal = groups.some(g => g.includes(a) && g.includes(b))
    for (; next <= +row.last; next += step) if (!equal && next <= limit) beats.push(next)
  }
  assert.equal(next, 14450 + step)
  const first = beats[0] ?? '-', last = beats.at(-1) ?? '-'
  if (beats.length) assert.equal(beats.length, (last - first)/step + 1, 'one contiguous interval')
  return [beats.length, first, last, beats.length && last < limit ? last + step : '-'].map(String)
}

function reportPositions(arm, recording, rows) {
  assert.equal(rows.length,290)
  const delivered = [], delays = []
  for (const [i,row] of rows.entries()) {
    const beat = i*50
    assert.equal(+row.beat,beat)
    if (beat === 14450) {
      assert.equal(row[arm],'-','gap at the stop')
      continue
    }
    const prior = Number(row[arm])
    assert(Number.isInteger(prior) && prior < +recording.advances)
    assert(prior >= (delivered.at(-1)?.[1] || 0))
    assert(beat === 0 ? prior === 0 : prior >= beat && prior <= beat + 127, 'delivery window')
    delivered.push([beat,prior])
    delays.push(prior - beat)
  }
  assert.equal(+recording.reports, delivered.length)
  assert.equal(recording.missing,'14450')
  assert.equal(+recording.max_delay, Math.max(...delays))
  assert.equal(+recording.on_beat, delays.filter(x => x === 0).length)
  assert.equal(recording.positions_sha256,digest(delivered))
  return delivered
}

test('fresh source-zero recordings retain every delivery shift and the eight independent gaps', () => {
  const old = earlier('T101/recordings'), positions = earlier('T101/reports')
  const prefix = Buffer.from('01040000' + '00070001000000'.repeat(14450),'hex')
  assert.deepEqual(column(recordings,'arm'), ordered)
  for (const row of recordings) {
    const {arm} = row
    assert.equal(row.header_sha256,recordings[0].header_sha256)
    assert.equal(+row.header_bytes,3587)
    assert.equal(+row.source_selections,1)
    assert.equal(+row.inputs_bytes, prefix.length)
    assert.equal(row.inputs_sha256, sha(prefix))
    assert.equal(+row.advances,14451)
    assert.equal(+row.extra_advances, +row.advances - 14450)
    assert.equal(+row.bytes, +row.header_bytes + 4 + 7*row.advances + 23*row.reports)
    const actual = reportPositions(arm,row,reports)
    if (oldName[arm]) {
      const key = oldName[arm], ref = old.find(x => x.arm === key)
      assert.equal(ref.missing, '14450')
      assert.notEqual(ref.recording_sha256,row.sha256)
      assert.equal(actual.length, positions.length)
      assert.equal(actual.filter(([beat,n],i) => +positions[i].beat === beat && +positions[i][key] !== n).length, +row.shifted_vs_T101)
      assert.equal(+row.shifted_vs_T101,273)
    } else assert.equal(row.shifted_vs_T101,'-')
  }
  for (const key of ['sha256','commands_sha256','positions_sha256']) assert.equal(new Set(column(recordings,key)).size,8)
  assert.throws(() => reportPositions('B',recordings[0],reports.with(289,{beat:'14450',B:'14450'})), /gap/)
  assert.throws(() => reportPositions('B',recordings[0],reports.with(1,{beat:'50',B:'178'})), /delivery/)
})

test('all 28 pairs and twelve one-factor comparisons follow from the equal groups', () => {
  const edges = {label:[],parent:[],point:[]}
  let index = 0
  for (const [i,a] of ordered.entries()) for (const b of ordered.slice(i+1)) {
    const row = pairs[index++]
    assert.deepEqual([row.left,row.right],[a,b])
    const factors = Object.keys(edges).filter((_,j) => bits[i][j] !== bits[ordered.indexOf(b)][j])
    assert.equal(row.factors,factors.join(','))
    if (factors.length === 1) edges[factors[0]].push(a+b)
    for (const lane of ['state','check']) {
      assert.equal(row[lane+'s_14400'],difference(lane,a,b,14400)[0])
      const actual = [row[lane+'s_14450'],row['first_'+lane],row['last_'+lane],row[lane+'_recovery']]
      assert.deepEqual(actual,difference(lane,a,b,14450))
      const same = column(streams.filter(p => p.role === 'server'),lane+'s_sha256')
      assert.equal(same[i] === same[ordered.indexOf(b)], actual[0] === '0')
    }
    const shifted = reports.filter(r => r[a] !== r[b])
    assert.deepEqual([row.shifted_reports,row.first_shift,row.last_shift],[String(shifted.length),shifted[0].beat,shifted.at(-1).beat])
    assert.equal(row.input_changes,'0')
    assert.equal(row.unequal_reports,row.checks_14400)
    assert.equal(row.unequal_beat,+row.unequal_reports ? '14400' : '-')
    assert(+row.first_byte >= 3587 && +row.last_byte < 111395 && +row.byte_changes > 0)
  }
  assert.equal(index,pairs.length)
  assert.deepEqual(edges,{label:['BN','JP','RU','HV'],parent:['BV','JR','PU','NH'],point:['BU','JH','PV','NR']})
  assert.deepEqual(pairs.filter(p => p.state_recovery !== '-').map(p => p.left+p.right), ['JH','NR'])
  for (const row of arms) {
    assert.equal(row.predicted,row.bits[0] === '1' ? 'J' : 'B')
    for (const limit of [14400,14450]) for (const lane of ['state','check']) {
      const parent = ['B','J'].find(k => difference(lane,k,row.arm,limit)[0] === '0') || 'third'
      assert.equal(row[lane+'s_'+limit],parent)
      assert.equal(+row.correct,Number(parent === row.predicted))
    }
  }
  assert.equal(arms.filter(r => r.correct === '0').map(r => r.arm).join(''),'NRH')
})

function processRows(rows, recording) {
  assert.deepEqual(column(rows,'role'),['server','ordinary','observer'])
  const [live,ordinary,observer] = rows
  assert.deepEqual([live.focus,live.stop,live.outcomes,live.stats],['-','--stop-beat','0','null'],'stop shape')
  assert.deepEqual([live.states,live.checks,live.extra_states,live.extra_checks],['14451','290','0','0'])
  for (const p of rows) {
    assert.deepEqual([p.arm,p.exit,p.ended,p.armies],[live.arm,'0','0','8'])
    assert.equal(p.checks_sha256,live.checks_sha256)
    if (p === live) continue
    assert.deepEqual([p.focus,p.stop,p.unequal_states,p.unequal_checks],['-1','advance-eof','0','0'])
    assert.equal(+p.states, +recording.advances + 3)
    assert.equal(+p.checks, Math.ceil(+p.states / 50))
    assert.equal(+p.extra_states, +p.states - Number(live.states))
    assert.equal(+p.extra_checks,0)
  }
  assert.equal(observer.tail_sha256,ordinary.tail_sha256,'reader tail')
  assert.equal(observer.states_sha256,ordinary.states_sha256)
  if (oldName[live.arm]) {
    const ref = archived.find(x => x.arm === oldName[live.arm])
    assert.equal(live.states_sha256,ref.states_sha256)
    assert.equal(live.checks_sha256,ref.checks_sha256)
  }
}

test('every stop, live stream and reader tail has its own receipt', () => {
  assert.equal(streams.length,24)
  assert.equal(warnings.length,24)
  for (const row of recordings) processRows(streams.filter(x => x.arm === row.arm), row)
  for (const [i,row] of warnings.entries()) {
    assert.deepEqual([row.arm,row.role],[streams[i].arm,streams[i].role])
    const error = 'BPUV'.includes(row.arm)
    const order = [...Array(4).fill('otherWarning'),'preferences','otherWarning',...Array(4).fill('discardedObject'),
      'otherFault',...Array(5).fill('discardedObject')]
    assert.equal(row.nonselector_sha256,digest(order.map(x => [x])))
    if (error) {
      order.splice(15,0,'selector')
      order.push('selector')
    }
    assert.equal(row.selector_ordinals,error ? '16,18' : '-')
    assert.equal(+row.selector,error ? 2 : 0)
    assert.deepEqual([row.startup,row.preferences,row.discarded,row.other_fault,row.other_warning], ['1','1','9','1','5'])
    assert.equal(+row.retained,order.length)
    assert.equal(+row.total,order.length+1)
    assert.equal(row.order_sha256,digest(order.map(x => [x])))
  }
  const one = streams.slice(0,3)
  assert.throws(() => processRows(one.with(0,{...one[0],stats:'[]'}), recordings[0]), /stop shape/)
  assert.throws(() => processRows(one.with(2,{...one[2],tail_sha256:streams[4].tail_sha256}), recordings[0]), /reader tail/)
})

function registryHash(rows) {
  return sha(rows.map(r => r.ordinal + ' ' + r.identifier + '\r\n').join(''))
}

test('the readers register the T02 sequence and each reads the model once', () => {
  const registry = earlier('T02/registry'), hash = registryHash(registry)
  assert.equal(registry.length,5334)
  assert.notEqual(registryHash(registry.toReversed()),hash)
  assert.equal(access.length,16)
  for (const [i,row] of access.entries()) {
    assert.equal(row.arm,ordered[Math.floor(i/2)])
    assert.equal(row.role,i%2 ? 'observer' : 'ordinary')
    assert.equal(+row.registrations, registry.length)
    assert.equal(row.registry_sha256,hash)
    assert.equal(row.set_sha256,access[0].set_sha256)
    assert.equal(+row.operations,['read','map','open','stat','list','listed'].reduce((n,k) => n + Number(row[k]),0))
    assert.deepEqual([row.target_stats,row.target_reads,row.content,row.models],['1','1','183','128'])
    if (i%2) {
      const other = access[i-1]
      for (const key of ['read','map','open','list','listed']) assert.equal(row[key],other[key])
      assert.equal(row.counts_sha256 === other.counts_sha256, row.changed_stat_keys === '0')
    }
  }
  assert.equal(total(access,'operations'),411523)
})

function checkCalls(rows, lug) {
  const calls = rows.filter(row => row.selector === muzzle)
  assert.deepEqual(column(calls,'api'),lug ? [emitter] : [emitter,projectile],'request methods')
  for (const row of calls) {
    assert.deepEqual([row.model,row.blueprint,row.arg,row.rule,row.kind],
      [target.split('/').at(-1),'uaa0203','2','extended','string'],'receiver and selector')
    assert.deepEqual([row.slot,row.status,row.occurrences],lug ? ['-','error','2'] : ['10','hit','2'],'call outcomes')
    assert.equal(row.positions_sha256,digest([[row.first],[row.last]]))
  }
  const [fx,shot] = calls
  if (lug) assert.deepEqual([fx.first,fx.last],['2299100','2301149'])
  else {
    assert.deepEqual([fx.first,fx.last],['2299100','2301154'])
    for (const pos of ['first','last']) assert.equal(+shot[pos], +fx[pos]+2)
  }
}

test('actor, method and signed selector types distinguish the two predictions', () => {
  assert.deepEqual(column(queries,'arm'),ordered)
  assert.equal(total(queries,'rows'),18517292)
  for (const q of queries) {
    const lug = 'BPUV'.includes(q.arm)
    const rows = requests.filter(r => r.arms.includes(q.arm))
    checkCalls(rows,lug)
    assert.equal(total(rows,'occurrences'),+q.target)
    assert.equal(total(rows.filter(r => r.kind === 'number'),'occurrences'), +q.numeric)
    assert.equal(total(rows.filter(r => r.selector !== muzzle),'occurrences'), +q.other_target)
    assert.equal(total(rows.filter(r => r.status === 'error'),'occurrences'), +q.error)
    assert.deepEqual([q.numeric_10,q.other_token,q.invalid], ['0','0','0'])
    assert.equal(+q.target, lug ? 130 : 134)
    for (const fields of ['hit miss special count callback present absent error invalid','strings numbers none nil omitted']) {
      assert.equal(fields.split(' ').reduce((n,k) => n + Number(q[k]),0),+q.rows)
    }
    const same = key => queries.filter(r => r[key] === q[key]).map(r => r.arm).join('')
    assert.equal(same('target_sha256'),lug ? 'BPUV' : 'JNRH')
    assert.equal(same('sha256'),lug ? 'BPUV' : 'JH'.includes(q.arm) ? 'JH' : 'NR')
  }
  for (const r of tables['query-changes']) {
    const [a,b] = [r.left,r.right].map(group => queries.find(x => x.arm === group[0]))
    assert.equal(+a.rows,+r.common_ordinals + Number(r.left_tail))
    assert.equal(+b.rows,+r.common_ordinals + Number(r.right_tail))
    assert.equal(r.left_keys-r.lost_keys,r.right_keys-r.added_keys)
    assert.equal(a.rows-r.changed_left_calls-r.lost_calls,b.rows-r.changed_right_calls-r.added_calls)
    assert(+r.first <= +r.last && +r.last <= +r.common_ordinals)
  }
  const named = requests.filter(r => r.arms.includes('J') && r.selector === muzzle)
  for (const change of [{model:'xaa0305_lod0.scm'},{blueprint:'xaa0305'},{kind:'number',selector:'10'},
    {api:projectile},{selector:'Turret_Muzzle03'},{arg:'1'},{slot:'9'}]) {
    assert.throws(() => checkCalls([{...named[0],...change},named[1]],false))
  }
  assert.throws(() => checkCalls([],true), /request methods/)
})
