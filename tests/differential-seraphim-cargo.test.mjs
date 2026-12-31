import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases,generate } from '../tools/differential/cases.mjs'
import { decode,table } from './helpers/weapon-models.mjs'

const fixture=name=>table('T516/'+name)
const trials=fixture('trials')
const samples=fixture('samples')
const base=familyCases('cargoSeraphim')
const sha=s=>hash('sha256',s)

test('T516 uses the actual carrier loss and both distinct XSL0104 actions',()=>{
  const originals=fixture('native'),reads=fixture('reads'),visits=fixture('visits')
  assert.equal(originals.length,4)
  for(const input of base){
    const {job,script}=generate(input)
    const id=job.id,source=originals.find(r=>r.id===id)
    assert.equal(sha(script),source.scriptSHA256)
    assert.deepEqual([source.reports,source.distinct,source.lastReport,source.changedStates,source.changedChecks],
      ['11','11','500','0','0'])
    const death=input.prelude===2?412:411
    const selected=job.clips.filter(c=>reads.some(r=>r.id===id&&r.path===c.clip&&+r.reads>0))
    assert.deepEqual(selected.map(r=>r.group),[death,414])
    const v=visits.find(r=>r.id===id)
    assert.deepEqual([v.seat,+v.attached,+v.detached,+v.loaded,+v.released,+v.lost],['Right_Attachpoint05',41,250,1,1,1])
    const runs=trials.filter(r=>r.id===id)
    assert.equal(runs.length,6)
    for(const row of runs){
      assert.equal(row.scriptSHA256,source.scriptSHA256)
      assert.equal(row.replaySHA256,source.nativeSHA256)
      assert.equal(+row.group,death)
      const miss=death===412&&['sim108','sim109','fold'].includes(row.run)
      assert.deepEqual([+row.live,+row.statesDiff,+row.checksDiff,+row.native,+row.gone],
        miss?[0,167,3,3,439]:[1,0,0,0,+v.gone])
      assert.deepEqual([row.first,row.firstCheck],miss?['274','300']:['-','-'])
    }
  }
})

test('T516 separates a changed helper birth from a subsequent branch at the water surface',()=>{
  const helpers=fixture('helpers'),births=fixture('sinkers'),draws=fixture('helper-draws')
  const [two,three]=base.filter(r=>r.probe).map(r=>r.id)
  assert.equal(helpers.length,12)
  for(const h of helpers){
    const birth=births.find(r=>r.id===h.id)
    const miss=h.id===two&&['sim108','sim109','fold'].includes(h.run)
    assert.deepEqual([h.slot,h.tick,h.entity],[birth.slot,'267',birth.entity])
    assert.equal(h.spawnXYZ_WXYZ===birth.measuredXYZ_WXYZ,!miss)
    assert.equal(h.riderAt275===helpers.find(a=>a.run==='all'&&a.id===h.id).riderAt275,!miss)
  }
  const faults=samples.filter(r=>r.side!==r.referenceSide)
  assert.equal(faults.length,1)
  const r=faults[0]
  assert.deepEqual([r.id,r.run,+r.tick,+r.slot,+r.draw2,r.helper],[two,'root',294,6,45,'GetRandomFloat'])
  assert(decode(r.y)[0]>12&&decode(r.expected)[0]<12)
  const lifetime=draws.find(v=>v.id===two&&v.ordinal==='45')
  assert.deepEqual([lifetime.helper,+lifetime.tick,decode(lifetime.valueBits)[0]],['GetRandomInt',294,153])
  const diff=(run,id)=>trials.find(t=>t.run===run&&t.id===id)
  assert.deepEqual([+diff('root',two).randomDiff,+diff('sim109',two).randomDiff],[5,0])
  for(const id of [two,three]){
    const deaths=diff('deaths',id)
    assert.deepEqual([+deaths.statesDiff,+deaths.randomDiff,+deaths.markerDiff,+deaths.timerDiff],
      id===two?[0,0,7,2]:[0,0,2,1])
    assert(samples.filter(s=>s.run==='all'&&s.id===id).every(s=>s.y===s.expected))
  }
})

test('T516 keeps the three selections and the post-cap boundary visible',()=>{
  const verified=trials.filter(t=>['land','seek','all'].includes(t.run))
  const tails=fixture('tails')
  assert.equal(verified.length,8)
  assert.deepEqual(new Set(verified.map(r=>r.group)),new Set(['411','412','413']))
  for(const r of verified){
    assert.deepEqual([r.live,r.ordered,r.strict,+r.states,+r.views,+r.checks,+r.stored,+r.markerDiff],
      ['1','1','0',501,501,11,11,0])
    const extra=tails.filter(t=>r.id===t.id&&r.run===t.run)
    assert.deepEqual(extra.map(t=>t.stream),['views','entries'])
    assert(extra.every(t=>+t.first>500&&+t.different>0))
  }
  const totals=['states','checks','entries','markers','calls'].map(k=>verified.reduce((v,r)=>v+(+r[k]),0))
  assert.deepEqual(totals,[4008,88,37552,11175,198])
})
