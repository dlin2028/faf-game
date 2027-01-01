import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'
import {incomingPaths} from '../tools/differential/incoming.mjs'
import {matchesIncoming} from '../tools/differential/incoming-observations.mjs'

const rows=(n,k)=>table(new URL('../spec/reference/fixtures/T'+n+'/'+k+'.tsv',import.meta.url))
const sum=(list,k)=>list.reduce((a,b)=>a+Number(b[k]),0)
const stamp=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const groups=[[663,'incoming'],[664,'funded'],[665,'sustained'],[668,'incomingSupports']]

function dictionary(name){
  const records=rows(663,name)
  const unique=new Set()
  for(const [i,{key,...entry}]of records.entries()){
    assert.equal(Number(key),i+1)
    unique.add(JSON.stringify(entry))
  }
  assert.equal(records.length,unique.size)
  return index=>{
    const {key,...entry}=records[+index-1]
    assert.equal(key,index)
    return entry
  }
}

const frame=dictionary('frames'),body=dictionary('bodies'),point=dictionary('points')
const target=dictionary('targets'),clock=dictionary('clocks'),beam=dictionary('beams')
function traces(n){
  const byCase=new Map()
  for(const {id,tick,event} of rows(n,'events')){
    if(!byCase.has(id))byCase.set(id,[])
    const list=byCase.get(id)
    const [stage,entity,serial,index]=event.split('|')
    if(stage!=='frame'){
      list.push({tick,marker:event})
      continue
    }
    const data=frame(index)
    function emit(op,actor,fields){
      list.push({tick,marker:[op,actor,serial,...fields].join('|')})
    }
    function pose(actor,key,route){
      emit('body',actor,Object.values(body(key)))
      for(const slot of route.split(',')){
        const [k,sample]=slot.split('=')
        emit('point',actor,[k,...Object.values(point(sample))])
      }
    }
    emit('frame',entity,Object.values(clock(data.control)))
    if(data.body!=='-'){
      pose(entity,data.body,data.path)
      emit('absent',entity,data.missing.split(','))
    }
    const source='1048577'
    pose(source,data.mount,data.aim)
    emit('target',source,[2,...Object.values(target(data.gun))])
    emit('target',source,[6,...Object.values(target(data.laser))])
    emit('beam',source,Object.values(beam(data.beam)))
  }
  return byCase
}

const cases=new Map(),arms=rows(666,'arms'),changes=rows(666,'first')
for(const [n,group]of groups){
  const jobs=familyCases(group).map(c=>generate(c).job)
  const records=rows(n,'reference'),events=traces(n)
  assert.deepEqual(jobs.map(t=>t.id),records.map(t=>t.id))
  for(const [i,job]of jobs.entries())cases.set(job.id,{n,job,ref:records[i],events:events.get(job.id)})
}

test('T663 to T668 regenerate all command digests, exact observations and scheduled checks',()=>{
  assert.equal(cases.size,28)
  assert.equal(new Set([...cases.values()].map(t=>family(t.job))).size,14)
  const refs=[...cases.values()].map(t=>t.ref)
  assert.deepEqual(['state','checks','stored','views','entries','markers','extraFaults'].map(k=>sum(refs,k)),
    [10668,224,222,10668,390804,67939,0])
  const coverage=rows(666,'coverage')
  assert.equal(coverage.length,14)
  const missing=[]
  for(const [n]of groups){
    const checks=rows(n,'checks'),summary=rows(n,'summary')
    assert(summary.every(t=>t.neutral==='true'))
    for(const {job,ref,events}of cases.values()){
      if(ref.id.split('-')[1]!==String(n))continue
      assert.equal(job.digest,ref.scriptSHA256)
      assert.equal(stamp(events),ref.eventsSHA256)
      assert.equal(events.length,+ref.markers)
      const expected=checks.filter(t=>t.id===job.id)
      assert.equal(expected.length,+ref.stored)
      assert(expected.every(t=>t.stored===t.computed))
      for(let beat=0;beat<=job.cap;beat+=50){
        if(!expected.some(t=>+t.beat===beat))missing.push([job.id,beat])
      }
      const compare=compareEvents(job,events,events)
      assert.equal(compare.different,0)
      const measured=coverage.find(t=>t.id===job.id)
      if(!job.probe){
        assert.equal(measured,undefined)
        continue
      }
      const q=compare.incoming
      assert.equal(q.attached,41)
      assert.equal(q.detached,252)
      assert.equal(q.available,n===665?17:null)
      assert.equal(q.targets,q.unique)
      assert(q.targets>0)
      for(const key of ['points','targets','unique','unresolved','other','ambiguous','frames','births']){
        assert.equal(q[key],+measured[key])
      }
      assert.equal(q.hits.length,n===665?40:0)
      assert.equal(q.supply.length,n===665?28:0)
      assert.equal(q.hits.length,+measured.hits)
      assert.equal(q.damage.length,+measured.damage)
    }
  }
  assert.deepEqual(missing,[['incoming-665-uel0001-early-p',300],['incoming-665-uel0001-early-p',350]])
  const repeat=rows(665,'additional')
  assert.equal(sum(repeat,'stored'),16)
  for(const t of repeat){
    const {ref}=cases.get(t.id)
    assert.deepEqual([t.eventsSHA256,t.scriptSHA256],[ref.eventsSHA256,ref.scriptSHA256])
  }
})

test('T663 isolates the release hips and T668 distinguishes stance from full motion',()=>{
  const totals=(n,arm)=>{
    const byArm=arms.filter(t=>t.id.startsWith('incoming-'+n+'-')&&t.arm===arm&&t.source==='main')
    return ['live','states','checks','entries','unequal'].map(k=>sum(byArm,k))
  }
  assert.deepEqual(totals(663,'base'),[0,618,12,858,4736])
  assert.deepEqual(totals(663,'other'),[0,618,12,858,4010])
  assert.deepEqual(totals(663,'legs'),[8,0,0,0,1772])
  assert.deepEqual(totals(663,'unfold'),[8,0,0,0,1538])
  assert.deepEqual(totals(663,'both'),[8,0,0,0,1046])
  assert.deepEqual(totals(663,'stance'),[8,0,0,0,0])
  assert.deepEqual(totals(664,'base'),[0,618,12,858,4736])
  assert.deepEqual(totals(665,'base'),[4,180,0,180,3440])
  assert.deepEqual(totals(665,'both'),[8,0,0,0,1060])
  assert.deepEqual(totals(668,'base'),[0,478,8,718,7256])
  assert.deepEqual(totals(668,'stance'),[4,0,0,0,1638])
  const changesAt=changes.filter(t=>t.source==='main'&&t.arm==='base'&&t.stage==='target')
  for(const t of changesAt){
    const {job,n}=cases.get(t.id)
    const hip=job.rider==='xsl0001'?'4':'2'
    if(job.release===225)assert.deepEqual([+t.tick,t.gun],[261,hip])
    if(n===665)assert.deepEqual([+t.tick,t.laser],[306,hip])
  }
  assert.equal(changesAt.length,12)
  const data=rows(666,'loads'),layers=rows(666,'layers')
  assert.equal(data.length,112)
  for(const t of data){
    assert.equal(t.originalReads,t.candidateReads)
    assert.equal(t.candidate,t.arm==='full'?'diagnostic':'content')
    assert(layers.some(r=>r.path===t.path&&r.arm==='full'))
  }
  for(const [id,{ref}]of cases){
    const full=arms.find(r=>r.arm==='full'&&r.id===id&&r.source==='main')
    assert.deepEqual([full.live,full.ordered,full.native,full.eventsSHA256],['1','1','0',ref.eventsSHA256])
  }
})

test('Target matching keeps missing and ambiguous slots visible',()=>{
  const paths=incomingPaths('xsl0001',true)
  const xyz=['0.5','0','1']
  const points=new Map([[2,xyz],[4,xyz]])
  assert.deepEqual(matchesIncoming(paths,points,undefined,xyz),[2,4])
  assert.deepEqual(matchesIncoming(paths,points,xyz,xyz),[-1,2,4])
  assert.deepEqual(matchesIncoming(paths,points,undefined,['0.5','0','1.01']),[])
  assert.throws(()=>incomingPaths('invalid'))
})

test('The first displaced target or projectile is attributed to its own entity at the observed phase',()=>{
  const first=changes.filter(t=>t.source==='main'&&t.arm==='base')
  const seen=new Set()
  for(const t of first){
    const {job,events}=cases.get(t.id)
    assert.equal(t.reference,events[t.row-1].marker)
    assert.equal(t.tick,events[t.row-1].tick)
    const kind=t.stage==='beam'&&job.sustained?'activeBeam':t.stage
    if(seen.has(kind))continue
    seen.add(kind)
    const updated=events.with(+t.row-1,{tick:t.tick,marker:t.candidate})
    const result=compareEvents(job,events,updated)
    const p=result.first
    assert.deepEqual([result.different,p.id,p.stage,p.tick,p.field,p.input.phase],
      [1,t.actor,t.stage,+t.tick,t.field,t.phase])
    assert.deepEqual(p.input.clock,[t.seconds,t.duration,t.fraction,t.rate])
    assert.equal(p.input.frame,t.frame)
    assert.equal(p.input.body.join(' '),t.carriedXYZ_WXYZ)
    assert.equal(p.input.source.join(' '),t.sourceXYZ_WXYZ)
    assert.deepEqual(activation({job,events:result},false),[])
    const affected=activation({job,events:result},true).filter(t=>t.state==='different')
    const expected={point:['rider'],target:['targeting'],create:['weapons'],birth:['weapons'],beam:[],activeBeam:['weapons']}
    assert.deepEqual(affected.map(t=>t.mechanic),expected[kind])
  }
  assert.deepEqual(seen,new Set(['point','target','beam','create','birth','activeBeam']))
})
