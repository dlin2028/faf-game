import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { riderProbes } from '../tools/differential/rider-damage.mjs'
import { damageProbes } from '../tools/differential/socket-damage.mjs'
import { mobileHitProbes } from '../tools/differential/mobile-damage.mjs'
import { structurePointProbes } from '../tools/differential/structure-hits.mjs'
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
const land=pair(620,'mobileDamage',mobileHitProbes)
const opening=pair(622,'structureHits',structurePointProbes)
const alter=(rows,n,field,value)=>rows.with(n-1,{...rows[n-1],
  marker:rows[n-1].marker.split('|').with(field,value).join('|')})

for(const [sample,expected]of [[rider,[321,7,9609,154,9607,4,7]],[site,[111,3,9869,432,2978,5,17]],
  [land,[122,3,30685,947,11790,4,16]], [opening,[63,2,17337,1451,12479,9,36]]]){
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
      assert.equal(arms.length,set===620?7:set===618?5:4)
      for(const r of arms){
        assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.native,r.live,r.states,r.checks,r.views,r.entries,r.stored,r.markers],
          [base.scriptSHA256,base.replaySHA256,'0','1',base.state,base.checks,base.views,base.entries,base.stored,base.markers])
        assert.equal(r.candidate,set===622?'793dc2cc2b51e381f673b13d92c6efa57ba005fc92a3363400b178e43943876f':'f46ac5d1773334407309608ec45d776cb9396ee65d351214f8e2653a4556d3d2')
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

test('T620 reproduces every affected row and separates selected points from parents',()=>{
  const {job,rows}=land
  const changes=read(620,'disagreements'),refs=read(620,'consumers')
  const calls=compareEvents(job,rows,rows).mobileDamage.calls
  const grouped=Map.groupBy(calls,c=>c.id)
  assert.deepEqual(['ual0205','xel0209','xsl0401','url0401'].map(id=>{
    const active=grouped.get(id)
    return [active.length,new Set(active.map(r=>r.slot)).size]
  }),[[122,17],[116,15],[244,31],[265,35]])
  for(const [i,call]of calls.entries()){
    const r=refs[i]
    assert.deepEqual([call.ordinal,call.tick,call.serial,call.group,call.id,call.entity,call.draw,call.descriptor,
      call.slot,call.candidate,call.route.join('/')],
      [+r.ordinal,+r.tick,+r.serial,+r.effectGroup,r.id,r.entity,+r.draw,+r.descriptor,+r.slot,+r.slot,r.path])
  }
  const plans=[
    ['stable',108,73],['rest',49,67],['motion',89,55],['small',82,73],
    ['claws',83,73],['barrels',51,0],['full',0,0]
  ]
  const isolated={small:['ual0205','xel0209'],claws:['xsl0401'],barrels:['url0401']}
  for(const [arm,selected,parents] of plans){
    const run=read(620,'arms').find(r=>r.arm===arm&&r.id===job.id)
    const candidate=rows.slice()
    const match=isolated[arm]
    const subset=changes.filter(r=>match?r.arm==='stable'&&!match.includes(r.id):r.arm===arm)
    for(const r of subset){
      const i=+r.row-1
      const [stage,serial,slot]=rows[i].marker.split('|')
      const call=calls[+serial-1]
      assert.deepEqual([stage,serial,slot,call.ordinal,call.entity,call.id,call.tick],
        ['point',r.serial,r.slot,+r.requestOrdinal,r.entity,r.id,+r.tick])
      assert.equal(r.role,call.row===i+1?'selected':'parent')
      candidate[i]={tick:r.tick,marker:[stage,serial,slot,...r.observedXYZ_forward.split(' ').map(decimal)].join('|')}
    }
    assert.equal(digest(candidate),run.eventsSHA256)
    const events=compareEvents(job,rows,candidate),t=events.mobileDamage
    assert(t.poseFieldsOnly)
    assert.deepEqual([t.draws,t.inGroup,t.bands,t.groups,t.calls.length,t.points,t.offsets],
      [1850,972,344,486,747,3002,0])
    assert.equal(events.different,selected+parents)
    assert.equal(events.different,+run.unequal)
    const tally=Object.values(t.counts)
    assert.deepEqual(['point','parent'].map(k=>tally.reduce((n,r)=>n+r[k].different,0)),[selected,parents])
    if(arm==='stable'){
      const e=events.first
      assert.deepEqual([e.tick,e.row,e.entity,e.id,e.slot,e.field],[19,804,'62','xsl0401',23,'x'])
      assert.deepEqual([e.input.ordinal,e.input.serial,e.input.draw,e.input.route],[790,9,156,[0,1,6,12,17,23]])
      assert.deepEqual(activation({job,events},true).filter(x=>x.stage==='parent'&&x.different).map(x=>x.id),['url0401'])
    }
  }
})

test('T620 keeps unmeasured foot orientation open and records the controller stack',()=>{
  const stages=read(620,'stages'),readings=read(620,'observations')
  assert.equal(stages.length,3002)
  const open=stages.filter(r=>r.verified==='0')
  assert.equal(open.length,208)
  assert.equal(new Set(open.map(r=>r.serial)).size,72)
  assert(open.every(r=>r.id==='xsl0401'&&r.worldXYZ_WXYZ==='-'&&r.sim120XYZ_forward==='-'))
  for(const r of stages){
    const point=readings[+r.ordinal-1]
    assert.equal(point.kind,'point')
    assert.equal(point.args,r.serial+','+r.slot)
    assert.equal(point.bits,r.observedXYZ_forward)
  }
  assert.equal(read(620,'aim').length,1723)
  assert.equal(read(620,'controllers').length,604)
  const facts=compareEvents(land.job,land.rows,land.rows).mobileDamage
  assert(facts.calls.filter(c=>c.id==='ual0205').every(c=>c.aims[0][0]==='2'))
})

test('T620 rejects a missing rotator, shifted selector or false extra hit before comparison',()=>{
  const {job,rows}=land
  const i=rows.findIndex(r=>r.marker.startsWith('hit|'))
  for(const broken of [
    rows.toSpliced(792,1),
    alter(rows,790,6,'22'),
    rows.toSpliced(i,0,rows[i])
  ])assert.throws(()=>compareEvents(job,broken,broken))
  const events=compareEvents(job,rows,alter(rows,793,2,'100'))
  assert.equal(events.first.stage,'claws')
  assert.equal(events.mobileDamage.poseFieldsOnly,false)
  assert(!activation({job,events},true).some(r=>r.stage==='point'))
})

test('T622 isolates 605 selected slots and 16 unequal parents during structure damage',()=>{
  const {job,rows}=opening
  const {calls}=compareEvents(job,rows,rows).structureHits
  const changes=read(622,'disagreements')
  const arms=read(622,'arms')
  const stages=read(622,'stages')
  assert.equal(changes.length,1396)
  assert.equal(stages.length,3445)
  assert.equal(calls.length,1124)
  for(const stage of stages){
    const r=rows[+stage.ordinal-1]
    const bits=stage.observedXYZ_forward.split(' ').map(decimal)
    assert.equal(r.marker,['point',stage.serial,stage.slot,...bits].join('|'))
    assert.equal(stage.verified,'1')
  }
  for(const [arm,selected,parents] of [['base',605,16],['rest',261,16],['motion',482,16],['full',0,0]]){
    const run=arms.find(r=>r.arm===arm&&r.id===job.id)
    const candidate=rows.slice()
    const changed=changes.filter(r=>r.arm===arm)
    assert.equal(changed.length,selected+parents)
    let previous=0
    for(const r of changed){
      assert(+r.row>previous)
      previous=+r.row
      const i=+r.row-1
      const [stage,serial,slot]=rows[i].marker.split('|')
      const call=calls[+serial-1]
      assert.deepEqual([stage,serial,slot,call.ordinal,call.entity,call.id,call.tick],
        ['point',r.serial,r.slot,+r.requestOrdinal,r.entity,r.id,+r.tick])
      assert.equal(r.role,call.row===i+1?'selected':'parent')
      const words=r.observedXYZ_forward.split(' ').map(decimal)
      candidate[i]={tick:r.tick,marker:[stage,serial,slot,...words].join('|')}
    }
    assert.equal(digest(candidate),run.eventsSHA256)
    const events=compareEvents(job,rows,candidate),t=events.structureHits
    assert(t.poseFieldsOnly)
    assert.deepEqual([t.draws,t.inGroup,t.bands,t.groups,t.calls.length,t.points,t.offsets],
      [1562,1170,580,585,1124,3445,0])
    assert.equal(events.different,selected+parents)
    assert.equal(events.different,+run.unequal)
    for(const [id,count]of Object.entries(t.counts)){
      assert.equal(count.point.different,+run[id])
      assert.equal(count.parent.different,+run['parent_'+id])
    }
    if(arm==='base'){
      const e=events.first
      assert.deepEqual([e.tick,e.row,e.entity,e.id,e.slot,e.field],[9,1052,'17','uab2301',5,'x'])
      assert.deepEqual([e.input.ordinal,e.input.serial,e.input.draw,e.input.route],[1047,3,296,[0,5]])
      const claims=activation({job,events},true)
      assert.deepEqual(claims.filter(x=>x.stage==='parent'&&x.different).map(x=>x.id),['uab2303'])
    }
  }
})

test('T622 limits track repairs to affected numeric reads, including the position-only case',()=>{
  const {job,rows}=opening
  const actual=compareEvents(job,rows,rows).structureHits.calls
  const requested=new Set(actual.map(c=>c.id+' '+c.slot))
  const inputs=read(622,'inputs')
  assert.equal(inputs.length,47)
  const channels=read(622,'channels')
  assert.equal(channels.length,22)
  for(const r of inputs){
    assert(requested.has(r.id+' '+r.slot))
    assert.equal(actual.filter(c=>c.id===r.id&&c.slot===+r.slot).length,+r.hits)
    const matches=channels.filter(c=>c.id===r.id&&c.slot===r.slot)
    assert.equal(matches.length,r.status==='moving'?1:0)
    if(matches.length)assert.equal(matches[0].refSha256,r.refSha256)
  }
  assert.deepEqual(inputs.filter(r=>r.group==='327').map(r=>[r.slot,r.fix]),
    [['1','rest+replace'],['2','rest+append'],['3','rest-only']])
  const counts=read(622,'counts')
  const total=key=>counts.reduce((sum,r)=>sum+ +r[key],0)
  assert.deepEqual(['advancing','held','rest','xyz','forward'].map(total),[154,138,313,605,576])
  const fixed=read(622,'screen').filter(r=>r.arm==='exclude-fixed-root')
  assert.equal(fixed.length,5)
  assert(fixed.every(r=>r.socket==='0'&&!actual.some(c=>c.id===r.id)))
})

test('T622 rejects shifted draws, incorrect selectors, missing aim and incomplete parents',()=>{
  const {job,rows}=opening
  for(const invalid of [
    alter(rows,1046,4,'14'),alter(rows,1047,6,'4'),rows.toSpliced(1049,1),
    rows.toSpliced(1050,1),alter(rows,1052,2,'0'),alter(rows,1,2,'2')
  ])assert.throws(()=>compareEvents(job,invalid,invalid))
  const events=compareEvents(job,rows,alter(rows,1050,2,'2'))
  assert.equal(events.first.stage,'aim')
  assert.equal(events.structureHits.poseFieldsOnly,false)
  assert(!activation({job,events},true).some(r=>r.stage==='point'))
})
