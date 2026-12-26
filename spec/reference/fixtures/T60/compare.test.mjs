import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {validateFresh} from '../T33/reports.mjs'
import {loadSeries,checkMatch,checkRevision,checkSeats} from '../T52/verify.mjs'
import edition from '../../../forms/sim-26/edition.json' with {type:'json'}

const prior=loadSeries(new URL('../T52/verify.mjs',import.meta.url))
const data={...loadSeries(import.meta.url),tails:read(import.meta.url,'tails')}
const order=['A48','A35','A39','A47','A38','A17','A32','A02','A04','A43','A54','A18']
const groups=['A39','A38']
const controls=['A17','A54','A18']
const total=(t,k)=>t.reduce((n,r)=>n+Number(r[k]),0)
const summary=rows=>['live_states','live_checks','reports','covered','advances','tail_states','tail_checks'].map(k=>total(rows,k))

function check(d) {
  validateFresh(d.fresh,d['fresh-warnings'],order)
  const earlier=k=>order.flatMap(id=>prior[k].filter(r=>r.case===id))
  assert.deepEqual(d.armies,earlier('armies'))
  assert.equal(d.armies.length,52)
  assert.deepEqual(d['fresh-warnings'],earlier('fresh-warnings'))
  for(const k of ['runs','outcome','compare'])assert.deepEqual(d[k].map(r=>r.case),order)
  assert.deepEqual(d.tails.map(r=>r.case),order.flatMap(id=>[id,id]))
  const before=earlier('fresh')
  assert.deepEqual(before.filter(r=>r.verdict==='pass').map(r=>r.case),controls)
  assert.deepEqual(d.fresh.filter(r=>r.verdict!=='pass').map(r=>r.case),groups)
  assert.deepEqual(summary(before),[112176,2250,2247,2244,112233,24,3])
  assert.deepEqual(summary(d.fresh),[112176,2250,2252,2250,112181,24,3])
  for(const [i,r] of d.fresh.entries()){
    const original=before[i]
    const capture=d.outcome[i], compare=d.compare[i], manifest=edition.manifest_sha256
    checkMatch(d.runs[i],capture,r,{
      case:r.case,group:i<6?'1':'2',label:String(i%6+1).padStart(3,'0'),limit:'28000',watchdog:'7200',
    },manifest)
    checkSeats(d.armies.filter(q=>q.case===r.case),r)
    checkRevision(compare,original,r,'sim-26',manifest)
    assert.equal(r.last,original.last)
    assert.equal(r.winner,original.winner)
    assert.equal(r.built,original.built)
    assert.deepEqual([compare.changed_states,compare.changed_checks,compare.first_state,compare.first_check],['0','0','-','-'])
    const old=earlier('outcome')[i]
    for(const k of ['frames','sync_bytes','reader_beats','lanes_bytes','lanes_sha256','dump_bytes','dump_sha256'])
      assert.equal(capture[k],old[k])
    assert.equal(r.missing,'-')
    assert.equal(r.extra,groups.includes(r.case)?original.extra:'-')
    assert.equal(r.verdict,groups.includes(r.case)?'incomplete':'pass')
    for(const [j,lane] of ['state','digests'].entries()){
      const t=d.tails[2*i+j], count=j?'tail_checks':'tail_states'
      assert.deepEqual([t.lane,t.old_tail,t.new_tail,t.first,t.unequal,t.old_only,t.new_only],
        [lane,original[count],r[count],'-','0','0','0'])
    }
  }
}

test('all twelve T60 games preserve simulation and outcomes, including the two excess reports',()=>check(data))

for(const [label,mutate] of [
  ['one altered shutdown row',d=>d.tails[0].unequal='1'],
  ['changed sync dump',d=>d.outcome[0].dump_sha256='e'.repeat(64)],
  ['moved report',d=>d.runs[4].last_report_after='9298'],
  ['disguised failure',d=>d.fresh[2].verdict='pass'],
  ['wrong case',d=>d.runs[4].label='006'],
  ['missing earlier recording',d=>d.compare[3].prior_replay='-'],
  ['omitted victory',d=>d.armies.shift()],
  ['different result time',d=>d.armies[0].beat='200'],
  ['substituted control',d=>d.fresh.splice(5,1,d.fresh.at(-1))],
  ['wrong limit',d=>d.runs[1].limit='56000'],
  ['changed input',d=>d.compare[1].match_sha256=d.compare[0].match_sha256],
  ['different build count',d=>d.fresh[0].built=d.fresh[0].built.replace(/^\d+/,'77')],
]) {
  test('T60 rejects '+label,()=>{
    const d=structuredClone(data)
    mutate(d)
    assert.throws(()=>check(d),assert.AssertionError)
  })
}
