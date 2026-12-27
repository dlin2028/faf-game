import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const t71 = name => table('../T71/'+name).filter(r=>r.case==='A29')
const sha = text => createHash('sha256').update(text).digest('hex')
const roles = ['server','reader','plain','observer']

test('all 903 reports cover the scheduled checks, including seven at the same beat',()=>{
  const reports = table('reports')
  const [run] = t71('runs')
  const [caseRow] = t71('fresh')
  assert.equal(reports.length,+caseRow.reports)
  const offsets = reports.map(({beat,prior_advances},i)=>{
    assert.equal(beat,String(50*i))
    assert.ok(Number.isInteger(+prior_advances)&&+prior_advances>=+beat&&+prior_advances<=+beat+127)
    assert.ok(i===0||+prior_advances>+reports[i-1].prior_advances)
    return +prior_advances-+beat
  })
  assert.equal(sha(reports.map(r=>r.beat+'\t'+r.prior_advances+'\n').join('')),
    '00b225642300011e7e5171af33ad6ecf23354d7d4b3c493ce76ad2716230b2cc')
  assert.deepEqual([Math.min(...offsets),Math.max(...offsets),offsets.filter(x=>x===0).length,+reports.at(-1).prior_advances],
    [+run.report_lag_min,+run.report_lag_max,+run.same_beat_reports,+run.last_report_after])
  assert.equal(reports.at(-1).beat,'45100')
})

test('the T16 readers match the live prefix, two shutdown states and registration order',()=>{
  const rows = table('readers')
  assert.deepEqual(rows.map(r=>r.role),roles)
  const [current] = t71('fresh')
  const pins = JSON.parse(read('../../../reproduction/pins.json')).tools
  const former = table('../T59/a29-playback')
  const binaries = [
    ...['server_x64.exe','headless_x64.exe'].map(id=>pins.find(p=>p.name===id).sha256),
    ...['t16-plain','observer'].map(id=>former.find(r=>r.role===id).binary_sha256)
  ]
  const registry = table('../T02/registry')
  assert.equal(registry.length,5334)
  const order = sha(registry.map(r=>r.ordinal+' '+r.identifier+'\r\n').join(''))
  const live = '5bfda56fe49ccaf77fcf5269d77e5a766e7ea4b74e7c0f687a55bf3b4cbe34d7'
  const full = 'b1b2c0108efacbe470298ebd9e8a1161f03aa360f2f44619542600714c3afc2b'
  const tail = 'a82ed3a4802472599bf3339d0754132a6f19ec5792703032a13448e176f28416'
  const checks = '8b5eb09d3184054303ab35af2db13f333c897e4717a558f511a9cc6ca946c2b9'
  for(const [i,r] of rows.entries()){
    const count = +current.live_states + (i ? +current.tail_states : 0)
    assert.deepEqual([r.exit,r.binary_sha256,+r.states,+r.last_state,r.checks,r.last_check],
      ['0',binaries[i],count,count-1,current.live_checks,'45100'])
    assert.deepEqual([r.live_sha256,r.states_sha256,r.checks_sha256,r.tail_sha256,r.registry_sha256],
      [live,i?full:live,checks,i?tail:'-',i?order:'-'])
  }
})

test('only the isolated readers add the profile notice',()=>{
  const rows = table('notices')
  assert.deepEqual(rows.map(r=>r.role),roles)
  const [server,reader] = t71('fresh-warnings')
  for(const [i,r] of rows.entries()){
    const startup = i>=2?1:0
    const original = i?reader:server
    assert.deepEqual([+r.total,+r.startup,r.selectors],[+original.total+startup,startup,original.selector])
    assert.equal(r.category_order_sha256,i?
      '8969f937abdd3f4e33f614eca08b4469c1d02a047f347f5dbea322352147db81':
      '8ac0ec23763d5bcc172353706da4ced7c7cb1197b60284504a764baf0f683eaa')
  }
})

test('operation changes account for every count difference between readers',()=>{
  const accesses = table('access')
  const differences = table('access-differences')
  const operations = ['read','map','open','stat','list','listed']
  assert.deepEqual(accesses.map(r=>r.role),roles.slice(1))
  const original = [3489,10163,2,10333,26,4786]
  assert.deepEqual(differences.map(r=>[r.role,r.operation,r.source,r.group,r.original,r.repeated]),[
    ['plain','stat','packages','meshes.nx2','1','2'],
    ['plain','stat','content','props','2','1'],
    ['plain','read','content','projectiles','164','170'],
    ['observer','stat','packages','meshes.nx2','1','2'],
    ['observer','read','content','projectiles','164','170']
  ])
  for (const row of differences){
    assert.ok(['plain','observer'].includes(row.role))
    assert.ok(['read','map','stat'].includes(row.operation))
    assert.ok(['content','packages'].includes(row.source))
    assert.match(row.group,/^[a-z0-9.]+$/)
    assert.ok(+row.original>0&&+row.repeated>0&&row.original!==row.repeated)
  }
  for(const r of accesses){
    assert.deepEqual([r.generation,r.content,r.models],['606cdcc464c9d167','333','194'])
    for(const [i,operation] of operations.entries()){
      const changed = differences.filter(d=>d.role===r.role&&d.operation===operation)
      const delta = changed.reduce((total,d)=>total+Number(d.repeated)-Number(d.original),0)
      assert.equal(+r[operation],original[i]+delta)
    }
  }
})
