import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const a29 = name => table('../'+name).filter(r=>r.case==='A29')
const one = name => {
  const rows = a29(name)
  assert.equal(rows.length,1,name)
  return rows[0]
}
const live = one('T86/fresh')
const outcome = one('T86/outcome')
const run = one('T86/runs')
const roles = ['server','reader','plain','observer']

test('T100 uses the A29 sim-32 recording and all eight T86 results',()=>{
  const input = one('T59/a29-trial')
  const before = one('T81/fresh')
  const change = one('T86/compare')
  const edition = JSON.parse(read('../../../forms/sim-32/edition.json'))
  assert.deepEqual([run.group,run.label,outcome.group,outcome.label,run.limit],['1','001','1','001','112000'])
  assert.deepEqual([input.seed,input.focus,live.field,live.seats,live.order],['4165','-1','outer_beacon','8','1,2,3,4,5,6,7,8'])
  assert.equal(live.match_sha256,'0875c2e9ca96ae1aeb48248e82303c6f8a67586a08b7805b18668ed5634f644b')
  assert.equal(input.match_sha256,live.match_sha256)
  assert.equal(before.match_sha256,live.match_sha256)
  assert.equal(change.match_sha256,live.match_sha256)
  assert.equal(edition.name,'sim-32')
  assert.equal(outcome.manifest_sha256,edition.manifest_sha256)
  assert.equal(outcome.capture_sha256,'7106bd62f72f174afccfc2e77aad9df089752478f282f0fa7dda58f5452531ae')
  assert.equal(live.replay_sha256,outcome.capture_sha256)
  assert.equal(change.prior_replay,before.replay_sha256)
  assert.notEqual(change.prior_replay,live.replay_sha256)
  assert.deepEqual([change.prior,change.old_end,change.new_end,change.first_state,change.first_check],
    ['sim-31',before.last,live.last,'14400','14400'])
  assert.equal(+live.last-before.last,4300)
  assert.deepEqual([outcome.end,live.last,live.live_states,live.tail_states,outcome.reader_beats,live.advances],
    ['49427','49427','49428','2','49430','49440'])
  assert.deepEqual([live.verdict,live.winner,outcome.result_checks,outcome.strict,outcome.combined],
    ['pass','3','true','true','true'])
  assert.deepEqual([live.changed_states,live.changed_checks],['0','0'])
  const beats = [26097,24533,49345,49397,43137,31521,33657,28305]
  assert.deepEqual(a29('T86/armies').map(r=>[+r.army,+r.team,r.result,+r.beat]),
    beats.map((beat,i)=>[i+1,2+i%2,i===3?'victory 10':'defeat -10',beat]))
})

function checkReports(rows) {
  assert.deepEqual([live.live_checks,live.tail_checks,live.reports,live.covered],['989','0','989','989'])
  for(const k of ['missing','extra','duplicate','outOfOrder','different','wrongSource','badTiming','first_state','first_check']){
    assert.equal(live[k],'-',k)
  }
  assert.equal(rows.length,+live.reports)
  const lag = rows.map(({beat,prior_advances},i)=>{
    assert.equal(beat,String(50*i),'scheduled beat')
    assert.match(prior_advances,/^(0|[1-9]\d*)$/)
    const at = +prior_advances
    assert.ok(at>=+beat && at<=+beat+127 && at<+live.advances,'report timing')
    assert.ok(!i || at>+rows[i-1].prior_advances,'report order')
    return at-beat
  })
  const observed = [Math.min(...lag),Math.max(...lag),lag.filter(n=>!n).length,+rows.at(-1).prior_advances]
  assert.deepEqual(observed,[0,19,40,49410])
  assert.deepEqual(observed,[+run.report_lag_min,+run.report_lag_max,+run.same_beat_reports,+run.last_report_after])
  const text = rows.map(r=>r.beat+'\t'+r.prior_advances+'\n').join('')
  assert.equal(hash('sha256',text),'e43313815191d5a537c7b7765d78e0044c3e1a81c0926b6df772e2c010987a6c','report positions')
}

test('T100 preserves every report position even when the timing summary is unchanged',()=>{
  const rows = table('reports')
  checkReports(rows)
  const moved = rows.map(r=>r.beat==='50'?{...r,prior_advances:'67'}:r)
  assert.throws(()=>checkReports(moved),/report positions/)
})

test('the three reader digests agree through shutdown and match the server over the live interval',()=>{
  const pins = JSON.parse(read('../../../reproduction/pins.json')).tools
  const tools = a29('T59/a29-playback')
  const binaries = [
    ...['server_x64.exe','headless_x64.exe'].map(name=>pins.find(t=>t.name===name).sha256),
    ...['t16-plain','observer'].map(role=>tools.find(t=>t.role===role).binary_sha256)
  ]
  assert.equal(new Set(binaries).size,4)
  const registry = table('../T02/registry')
  assert.equal(registry.length,5334)
  const order = hash('sha256',registry.map((r,i)=>{
    assert.equal(r.ordinal,String(i),'registry ordinal')
    return r.ordinal+' '+r.identifier+'\r\n'
  }).join(''))
  const prefix = '972fd3559c9b500867876b70fa81ffe75939f7b9841e84f984656432b2a3671e'
  const full = '3718f9d5ea5a0de40982d1943c86cb72e7048e5b6bf3bac5685caac12c4d669d'
  const checks = '70b9cc51518a23b57be7fbf2d83809e741dab0f1f53800001252856c0bfc4b7d'
  const tail = 'acb60ceac31eb4dd706dd31d469b406bcd7f414e7feb2e262dd3579d1ecfc6a1'
  const readers = table('readers')
  assert.deepEqual(readers.map(r=>r.role),roles)
  for(const [i,r] of readers.entries()){
    const states = i?outcome.reader_beats:live.live_states
    assert.deepEqual([r.binary_sha256,r.exit,r.states,r.last_state,r.checks,r.last_check],
      [binaries[i],'0',states,String(states-1),live.live_checks,'49400'],r.role)
    assert.deepEqual([r.live_sha256,r.states_sha256,r.checks_sha256,r.tail_sha256,r.registry_sha256],
      [prefix,i?full:prefix,checks,i?tail:'-',i?order:'-'],r.role)
  }
})

test('all four roles retain nine selector warnings and only the T16 readers add a startup notice',()=>{
  const original = a29('T86/fresh-warnings')
  const notices = table('notices')
  assert.deepEqual(a29('T81/fresh-warnings').map(r=>[r.role,r.selector]),[['server','60'],['reader','60']])
  assert.deepEqual(original.map(r=>r.role),roles.slice(0,2))
  assert.deepEqual(notices.map(r=>r.role),roles)
  for(const [i,{role,total,case:field,...categories}] of original.entries()){
    assert.equal(field,'A29')
    assert.equal(+total,Object.values(categories).reduce((n,x)=>n+Number(x),0),role)
    assert.deepEqual(categories,{preferences:'1',missingMesh:'0',selector:'9',checksum:'0',aiFault:'0',
      locationLookup:'7',discardedObject:'259',otherFault:'9',otherWarning:i?'27':'25'},role)
  }
  for(const [i,r] of notices.entries()){
    const base = original[i?1:0]
    const startup = Number(i>=2)
    assert.deepEqual([r.total,r.startup,r.selectors],[String(+base.total+startup),String(startup),base.selector],r.role)
    assert.equal(r.category_order_sha256,i?
      'ffbccdf2877a4d36297900ab2f8e6e07dee45bf4f21c1aa43ae97a749aadf2c6':
      '25dc9ae320a3a01fd04fe98f7b6f17bc52dc932923457d752da30aa8a1e92a20',r.role)
  }
})

test('one extra mesh package stat per T16 reader explains every operation delta',()=>{
  const access = table('access')
  const deltas = table('access-differences')
  assert.deepEqual(access.map(r=>r.role),roles.slice(1))
  assert.deepEqual(deltas,roles.slice(2).map(role=>({
    role,operation:'stat',source:'packages',group:'meshes.nx2',original:'1',repeated:'2'
  })))
  const baseline = {read:3633,map:10180,open:2,stat:10374,list:26,listed:4786}
  for(const r of access){
    assert.deepEqual([r.generation,r.content,r.models],['606cdcc464c9d167','346','203'],r.role)
    for(const [operation,count] of Object.entries(baseline)){
      const changed = deltas.filter(d=>d.role===r.role && d.operation===operation)
      const delta = changed.reduce((n,d)=>n+Number(d.repeated)-Number(d.original),0)
      assert.equal(r[operation],String(count+delta),r.role+' '+operation)
    }
  }
})
