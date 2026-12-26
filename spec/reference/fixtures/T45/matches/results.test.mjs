import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate} from '../../T33/reports.mjs'
import {read,validateRevision} from '../../T33/revision.mjs'

const replacement=['sim-22','05464c94879adddf289f1d8f2e609f492b4ef8c6b108e2b3db386570c8f019b3']
const spec={cases:['A02','A06','A09','A10'],donor:replacement,fresh:replacement,paths:6}
const actual=load(import.meta.url)
const previous=read(import.meta.url,'../../T41/matches/fresh')
const revision=read(import.meta.url,'revision')

function verify(data,delta) {
  validate(data,spec)
  validateRevision(previous,data.fresh,delta)
  assert.deepEqual(data.history.map(r=>[+r.mismatches,+r.end]),
    [[91,13803],[246,13203],[72,13131],[220,11799],[40,13515],[238,13347],[95,11759],[185,11859]])
  assert.deepEqual(data.differences.filter(d=>d.scope==='overlay'&&d.baseline==='server').map(r=>+r.first),
    [9293,9300,9526,9550,11533,11550,7016,7050])
  assert.deepEqual(data.notices.filter(r=>r.missing_warnings!=='-').map(r=>[r.case,r.scope,r.missing_warnings,r.prior_advances]),
    [['A06','all','11800','11806']])
  assert.deepEqual(data.historyWarnings.map(w=>+w.selector),[0,0,0,0,1,0,0,0])
  assert.deepEqual(data.freshWarnings.map(w=>+w.aiFault),[0,0,1,1,0,0,0,0])
  assert.ok(data.freshWarnings.every(w=>w.selector==='0'&&w.missingMesh==='0'))
  assert.deepEqual(data.fresh.map(r=>[r.verdict,r.missing,+r.live_states,+r.covered]),
    [['incomplete','13200',13204,264],['pass','-',11800,236],['pass','-',13348,267],['pass','-',11860,238]])
  assert.deepEqual(delta.filter(r=>+r.different).map(r=>[r.case,r.lane,+r.first,+r.different,+r.added]),
    [['A09','state',9561,3715,72],['A09','digests',9600,74,1]])
  for(const [i,r] of data.fresh.entries()) {
    assert.equal(r.winner,previous[i].winner)
    assert.equal(r.built===previous[i].built,r.case!=='A09')
  }
}

test('three complete captures, a missing report and one changed battle across editions',()=>verify(actual,revision))
for (const [label,mutate] of [
  ['model coverage',d=>d.reads.shift()],
  ['unreported check',d=>d.notices[3].prior_advances='-'],
  ['live end',d=>d.fresh[2].last='13275'],
  ['changed actor count',d=>d.fresh[2].built=previous[2].built],
  ['opponent warning',d=>d.freshWarnings[2].aiFault='0'],
  ['selector warning',d=>d.historyWarnings[4].selector='0'],
  ['first changed beat',(_,v)=>v[4].first='9562'],
  ['comparison digest',(_,v)=>v[0].new_sha256='a'.repeat(64)],
  ['overlap',(_,v)=>v[4].common='13348'],
  ['input',d=>d.fresh[3].match_sha256=d.fresh[1].match_sha256],
  ['truncated tail',(_,v)=>v[4].added='-1']
])test('reject a changed '+label,()=>{
  const data=structuredClone(actual)
  const delta=structuredClone(revision)
  mutate(data,delta)
  assert.throws(()=>verify(data,delta),{name:'AssertionError'})
})
