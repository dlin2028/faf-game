import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { riderProbes } from '../tools/differential/rider-damage.mjs'
import { damageProbes } from '../tools/differential/socket-damage.mjs'
import { decimal } from './screened-decimal.mjs'

const read=(set,name)=>table(new URL('../spec/reference/fixtures/T'+set+'/'+name+'.tsv',import.meta.url))
const digest=rows=>hash('sha256','tick\tmarker\n'+rows.map(r=>r.tick+'\t'+r.marker+'\n').join(''))

function pair(set,family,probes){
  const jobs=familyCases(family).map(c=>generate(c).job)
  const rows=read(set,'observations').map(({ordinal,tick,kind,args,bits},i)=>{
    assert.equal(+ordinal,i+1)
    const fields=args==='-'?[]:args.split(',')
    const words=bits==='-'?[]:bits.split(' ').map(decimal)
    return {tick,marker:[kind,...fields,...words].join('|')}
  })
  const ordinary=rows.filter(r=>!probes.includes(r.marker.split('|')[0]))
  return {set,clean:jobs[0],job:jobs[1],ordinary,rows}
}

const rider=pair(617,'riderDamage',riderProbes)
const site=pair(618,'structureDamage',damageProbes)
const alter=(rows,n,field,value)=>rows.with(n-1,{...rows[n-1],
  marker:rows[n-1].marker.split('|').with(field,value).join('|')})

for(const [sample,expected]of [[rider,[321,7,9609,154,9607,4,7]],[site,[111,3,9869,432,2978,5,17]]]){
  const {set,clean,job,ordinary,rows}=sample
  test('T'+set+' verifies both scripts, event logs, reference inputs and live outcomes',()=>{
    const refs=read(set,'reference')
    const runs=read(set,'arms')
    const [states,checks,entries,common,markers,hits,actions]=expected
    for(const [i,commands]of [ordinary,rows].entries()){
      const base=refs[i]
      assert.deepEqual([base.id,base.scriptSHA256,base.eventsSHA256,+base.markers,+base.common],
        [[clean,job][i].id,[clean,job][i].digest,digest(commands),[common,markers][i],common])
      assert.deepEqual([base.seed,base.cap,+base.state,+base.checks,+base.stored,+base.views,+base.entries,+base.extraFaults],
        ['9821',String(job.cap),states,checks,checks,states,entries,0])
      const arms=runs.filter(r=>r.id===base.id)
      assert.equal(arms.length,set===617?4:5)
      for(const r of arms){
        assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.native,r.live,r.states,r.checks,r.views,r.entries,r.stored,r.markers],
          [base.scriptSHA256,base.replaySHA256,'0','1',base.state,base.checks,base.views,base.entries,base.stored,base.markers])
        assert.equal(r.candidate,'f46ac5d1773334407309608ec45d776cb9396ee65d351214f8e2653a4556d3d2')
        assert.equal(+r.stateTail+ +r.checksTail,0)
        if(!i||r.arm==='full')assert.equal(r.unequal,'0')
        assert.equal(r.eventsSHA256===base.eventsSHA256,r.unequal==='0')
        assert.equal(r.strict==='1',+r.viewTail===0&&+r.entryTail===0&&r.unequal==='0')
      }
    }
    assert.equal(commonDifference(clean,ordinary,rows),null)
    const base=compareEvents(clean,ordinary,ordinary)
    const events=compareEvents(job,rows,rows)
    assert.equal(base.different+events.different,0)
    assert.equal(activation({job:clean,events:base},true).length,hits)
    assert.deepEqual(activation({job,events}),[])
    const claims=activation({job,events},true)
    assert.equal(claims.length,actions)
    assert(claims.every(r=>r.rows>0&&r.state==='matched'))
  })
}

function atRequests(set,rows,arm){
  const out=rows.slice()
  for(const r of read(set,'requests').filter(r=>r.arm===arm)){
    const i=+r.row-1
    const [stage,id,slot]=rows[i].marker.split('|')
    assert.deepEqual([stage,slot,rows[i].tick],['point',r.slot,r.tick])
    const marker=[stage,id,slot,...r.observedXYZ_forward.split(' ').map(decimal)].join('|')
    assert.equal(rows[i].marker===marker,r.exact==='1')
    out[i]={tick:r.tick,marker}
  }
  return out
}

test('T617 separates a walk sample from an actual request before and after transfer',()=>{
  const {job,rows}=rider
  const watch=compareEvents(job,rows,alter(rows,301,3,'36'))
  const h=watch.first
  assert.deepEqual([h.tick,h.entity,h.slot,h.field,h.input.emitter],[16,'2',2,'x',null])
  assert.equal(watch.riderDamage.damage.different,0)
  const phases=read(617,'phases')
  assert.equal(phases.length,603)
  assert.deepEqual(['rest','89','88','89+88','88+89'].map(k=>phases.filter(r=>r.order===k).length),
    [18,108,373,4,100])
  for(const t of read(617,'transfers')){
    assert.deepEqual([t.detach,t.confirmedFree,t.health],['203','245','540'])
  }
  const runs=read(617,'arms').filter(r=>r.id===job.id)
  assert.deepEqual(runs.map(r=>[r.arm,+r.unequal,+r.affected]),
    [['stable',1272,8],['first',636,2],['second',636,6],['full',0,0]])
  for(const run of runs){
    const events=compareEvents(job,rows,atRequests(617,rows,run.arm))
    const t=events.riderDamage
    assert.deepEqual([t.serial,t.draws,t.groups,t.effects,t.damage.rows,t.damage.different],
      [603,150,18,22,22,+run.affected])
    assert.equal(t.damage.first?.input.emitter??'-',run.firstEffect==='-'?'-':+run.firstEffect)
    if(run.arm==='stable'){
      const e=t.damage.first
      assert.deepEqual([e.tick,e.row,e.entity,e.slot,e.id],[25,820,'8',7,'ual0303'])
      assert.deepEqual(activation({job,events},true).filter(x=>x.different).map(x=>x.stage),['point'])
    }
    assert.deepEqual([t.selected[2].serial,t.selected.at(-1).serial],[50,579])
    assert.equal(phases[49].walkPhase,'42870000')
    assert.deepEqual([phases[578].order,phases[578].foldPhase,phases[578].walkPhase],['88+89','00000000','429cea15'])
  }
})

test('T618 each measured model recovers its own requests and preserves all ancestors',()=>{
  const {job,rows}=site
  const runs=read(618,'arms').filter(r=>r.id===job.id)
  assert.deepEqual(runs.map(r=>[r.arm,+r.uab1104,+r.uab2204]),
    [['stable',93,42],['rest',61,31],['first',0,42],['second',93,0],['full',0,0]])
  const controls=read(618,'offsets'),rec=read(618,'consumers')
  for(const run of runs){
    const candidate=atRequests(618,rows,run.arm)
    assert.equal(digest(candidate),run.eventsSHA256)
    const events=compareEvents(job,rows,candidate),t=events.structureDamage
    assert.deepEqual([t.draws,t.inGroup,t.bands,t.groups,t.calls.length,t.points,t.offsets],
      [479,286,171,132,229,716,22])
    assert.deepEqual(Object.values(t.counts).map(r=>[r.point.rows,r.point.different,r.parent.different]),
      [[103,+run.uab1104,0],[104,+run.uab2204,0],[5,0,0],[6,0,0],[11,0,0]])
    assert.equal(events.different,+run.unequal)
    assert.equal(events.first?.row??'-',run.row==='-'?'-':+run.row)
    if(run.arm==='stable'){
      const e=events.first
      assert.deepEqual([e.tick,e.entity,e.id,e.slot,e.field,e.input.serial,e.input.ordinal,e.input.draw],
        [13,'2','uab1104',10,'x',1,269,93])
      assert.deepEqual(e.input.route,[0,1,10])
    }
    for(const [i,c]of t.calls.entries()){
      const r=rec[i]
      assert.deepEqual([c.ordinal,c.serial,c.id,c.entity,c.slot,c.route.join('/'),c.draw],
        [+r.ordinal,+r.serial,r.id,r.entity,+r.slot,r.path,+r.draw])
    }
    for(const r of controls){
      const c=t.calls[+r.serial-1]
      assert.deepEqual([c.candidate,c.slot,c.offset,c.draw],[+r.candidateSlot,0,+r.index,+r.draw])
      assert(c.candidate>0)
    }
  }
})

test('T618 rejects a shifted draw, a missing offset, an invented callback or an incomplete path',()=>{
  const {job,rows}=site
  const drop=marker=>rows.filter(r=>r.marker!==marker)
  const seen=rows.findIndex(r=>r.tick==='9'&&r.marker.startsWith('hit|43|'))
  assert(seen>0)
  for(const broken of [
    alter(rows,268,4,'16'),
    drop('draw|118|13|1|3|2'),
    rows.toSpliced(seen+1,0,{tick:'9',marker:'band|43|0.75|1|91'}),
    rows.toSpliced(273,1)
  ]){
    assert.throws(()=>compareEvents(job,broken,broken))
  }
  const events=compareEvents(job,rows,alter(rows,268,5,'1'))
  assert.equal(events.structureDamage.poseFieldsOnly,false)
  assert.equal(events.first.stage,'draw')
  assert(!activation({job,events},true).some(r=>r.stage==='point'))
})
