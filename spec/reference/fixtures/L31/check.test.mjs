import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {tables} from '../../../inventory/tables.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const table = tables(read)
const columns = 'vpath provider stat map read open'
const evidence = {
  runs: JSON.parse(read('observations.json')),
  images: table('images.tsv', 'id ' + columns),
  captures: table('../D11/captures.tsv',
    'seat mode side recording_sha256 operations paths data_paths delta_paths trace_rows trace_positive warnings trace_sha256 log_sha256', 5),
  measurements: table('../D11/measurements.tsv', 'seat ' + columns, 47),
  paired: JSON.parse(read('../L32/observation.json')),
}
const games = JSON.parse(read('../L27/cases.json'))
const events = {
  host: '1dba8d7ef6961259a485f83f79fff141b18e3ff7ecd35e5eec2036ffbdc1f108',
  guest: 'a53bb3fc148b842f8c929812b7be8dbfe50bcc65b7b7b71b8e86cc5787f3262b',
  menu: null,
}
const glow = '/textures/ui/common/scx_menu/gameselect/map-panel-glow_bmp.dds'
const prior = '/env/common/splats/scorch_007_albedo.dds'
const plan = [
  // ID, role, matching D11 capture, then data, stat, list, listed for observed runs.
  ['p02','observer-host',  '1',12260,12888,29,6192],
  ['p03','observer-host',  '1',12484,12889,29,6192],
  ['p04','observer-guest', '2',12500,12907,29,6192],
  ['p06','ordinary-host',  '1'],
  ['p07','ordinary-guest', '2'],
  ['p08','menu',           '4',184,209,7,193],
  ['p09','negative',       '4',183,207,7,193],
]

function check({runs, images, captures, measurements, paired}) {
  assert.deepEqual(captures.map(c => [c.seat,c.mode,c.side,c.recording_sha256,c.warnings,c.delta_paths]), [
    ['1','replay','host',games[1].paired.host.sha256,'13','9'],
    ['2','replay','guest',games[0].paired.guest.sha256,'13','8'],
    ...['3','4','5'].map(seat => [seat,'menu','north','-','9','10']),
  ], 'D11 seats')
  for (const {seat,mode,delta_paths} of captures) {
    const rows = measurements.filter(m => m.seat === seat)
    assert.equal(rows.length, Number(delta_paths), 'D11 path count')
    assert.equal(new Set(rows.map(m => m.vpath)).size, rows.length, 'D11 duplicate')
    for (const m of rows) {
      assert.equal(m.provider, m.vpath.split('/')[1] + '.scd', 'D11 provider')
      const icon = m.vpath === '/textures/ui/common/faction_icon-lg/cybran_ico.dds'
      assert.deepEqual([m.stat,m.map,m.read,m.open], icon ? ['2','0','1','0']
        : [mode === 'menu' ? '2' : '1','1','0','0'], 'D11 operations')
    }
  }

  assert.deepEqual(runs.map(r => r.id), plan.map(([id]) => id), 'attempts')
  const expected = []
  for (const [index,[id,mode,seat,data,stat,list,listed]] of plan.entries()) {
    const run = runs[index]
    const capture = captures.find(c => c.seat === seat)
    const menu = capture.mode === 'menu'
    const side = menu ? 'menu' : capture.side
    const recording = menu ? null : capture.recording_sha256
    const {log,trace,...outcome} = run
    assert.match(log, /^[a-f0-9]{64}$/)
    assert.deepEqual(outcome, {
      id, mode, side, recording, exit:0, warnings:Number(capture.warnings), tracebacks:1,
      receiverInterrupt:menu ? 1 : 0, faults:id === 'p09' ? 2 : 0,
      results:menu ? 0 : 6, events:events[side],
    }, id + ' outcome')
    if (data === undefined) {
      assert.equal(trace, null, id + ' ordinary')
      continue
    }
    const selected = {host:'010',guest:'007',menu:'02'}[side]
    const choice = menu ? '/textures/ui/common/menus02/background-paint' + selected + '_bmp.dds'
      : '/env/common/splats/scorch_' + selected + '_albedo.dds'
    const hits = measurements.filter(m => m.seat === seat && !(id === 'p09' && m.vpath === glow))
    // D11 reports deltas only. The guest's 007 counts come solely from L31.
    if (side === 'guest') hits.push({vpath:prior,stat:'1',map:'1',read:'0',open:'0'})
    assert.equal(hits.filter(h => h.vpath === choice).length, 1, id + ' selection')
    const {hash,...counts} = trace
    assert.match(hash, /^[a-f0-9]{64}$/)
    assert.deepEqual(counts, {
      rows:data+stat+list+listed, data, stat, list, listed,
      recordingOpens:menu ? 0 : 1, fieldData:menu ? 0 : 3, selected, fixed:hits.length-1,
    }, id + ' trace')
    for (const h of hits) expected.push([id,h.vpath,'independent',h.stat,h.map,h.read,h.open])
  }
  const actual = images.map(r => [r.id,r.vpath,r.provider,r.stat,r.map,r.read,r.open])
  assert.deepEqual(actual.sort(), expected.sort(), 'image providers, paths and operations')

  const host = runs.find(r => r.id === 'p03')
  const t = host.trace
  assert.deepEqual([paired.trial,paired.recording,...paired.roles.map(r => r.profile)],
    ['L32',host.recording,'reference','candidate'], 'L32 pair')
  const candidate = paired.roles[1]
  const p = candidate.traces.primary
  assert.deepEqual([candidate.traces.unmatched,candidate.traces.partial], [0,false], 'L32 completeness')
  assert.deepEqual([candidate.files.log,candidate.files.trace,candidate.exit,candidate.events],
    [host.log,t.hash,host.exit,host.results], 'L32 candidate')
  const {warnings,tracebacks,receiverInterrupt,faults,results} = host
  assert.deepEqual(candidate.log, {warnings,tracebacks,receiverInterrupt,faults,results}, 'L32 log')
  assert.deepEqual([p.operations,p.data,p.stats,p.listed,p.recording,p.fields,p.mark],
    [t.rows,t.data,t.stat,t.list+t.listed,t.recordingOpens,t.fieldData,t.selected], 'L32 primary')

  // Pin only the opaque file identities. The private bytes are unavailable here.
  const files = runs.map(r => [r.id,r.log,r.trace?.hash ?? null])
  assert.equal(createHash('sha256').update(JSON.stringify(files)).digest('hex'),
    '19d8e3c3dd135c35846356b8b751c345f6652566d379700fff3322d459d2e10d', 'file identities')
}

test('L31 desktop observations agree with D11 and the L32 candidate', () => {
  const old = table('../D06/textures-extra.tsv', 'vpath role width height mip_count format')
  assert.deepEqual(old.filter(r => r.vpath === prior).map(r => r.role), ['load'])
  check(evidence)
})

test('reject relabelled runs, changed outcomes and borrowed observations', () => {
  for (const [alter,reason] of [
    [e => e.captures[0].side = 'guest', /D11 seats/],
    [e => e.measurements[0].provider = 'independent', /D11 provider/],
    [e => e.measurements[0].seat = '2', /D11 path count/],
    [e => {
      const mark = e.measurements.find(r => r.vpath.includes('scorch_010'))
      for (const row of [mark,...e.images.filter(r => r.vpath === mark.vpath)])
        Object.assign(row, {map:'0',open:'1'})
    }, /D11 operations/],
    [e => e.runs.pop(), /attempts/],
    [e => e.runs.push(e.runs[0]), /attempts/],
    [e => e.runs[2].mode = 'observer-host', /p04 outcome/],
    [e => e.runs[3].recording = e.runs[4].recording, /p06 outcome/],
    [e => e.runs[4].events = e.runs[3].events, /p07 outcome/],
    [e => e.runs[3].trace = e.runs[0].trace, /p06 ordinary/],
    [e => e.runs[2].trace.selected = '010', /p04 trace/],
    [e => e.runs[5].trace.fieldData++, /p08 trace/],
    [e => e.runs[6].faults = 0, /p09 outcome/],
    [e => e.runs[0].log = e.runs[1].log, /file identities/],
    [e => e.paired.roles.reverse(), /L32 pair/],
    [e => e.paired.roles[1].traces.partial = true, /L32 completeness/],
    [e => e.paired.roles[1].files.trace = e.paired.roles[0].files.trace, /L32 candidate/],
    [e => e.paired.roles[1].files.log = e.runs[0].log, /L32 candidate/],
    [e => e.paired.roles[1].log.results--, /L32 log/],
    [e => e.paired.roles[1].traces.primary.listed--, /L32 primary/],
  ]) {
    const copy = structuredClone(evidence)
    alter(copy)
    assert.throws(() => check(copy), reason)
  }
})

test('reject image substitutions even with the same total accesses', () => {
  for (const alter of [
    rows => rows.pop(),
    rows => rows.push({...rows[0],id:'p06'}),
    rows => rows.push({...rows.find(r => r.vpath === glow),id:'p09'}),
    rows => rows[1] = rows[2],
    rows => rows[0].provider = 'textures.scd',
    rows => Object.assign(rows[0], {read:'0',open:'1'}),
    rows => Object.assign(rows[1], {map:'0',stat:'2'}),
    rows => rows.find(r => r.vpath === prior).vpath = prior.replace('007','010'),
    rows => rows.find(r => r.id === 'p09').vpath = glow,
  ]) {
    const images = structuredClone(evidence.images)
    alter(images)
    assert.throws(() => check({...evidence,images}), /image providers, paths and operations/)
  }
})
