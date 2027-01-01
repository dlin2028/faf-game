import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {family} from '../tools/differential/report.mjs'
import {readTraces} from './helpers/incoming.mjs'

const rows=(n,k)=>table(new URL('../spec/reference/fixtures/T'+n+'/'+k+'.tsv',import.meta.url))
const sum=(list,k)=>list.reduce((a,b)=>a+Number(b[k]),0)
const stamp=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const traces=readTraces(685)(685)
const cases=['incomingPickup','incomingHeld'].flatMap(k=>familyCases(k).map(t=>generate(t)))
const refs=rows(685,'reference')

test('T685 preserves both pickup timings, orders, checks and neutral probes',()=>{
  assert.deepEqual(cases.map(t=>t.job.id),refs.map(r=>r.id))
  assert.equal(new Set(cases.map(t=>family(t.job))).size,2)
  assert.deepEqual(['state','checks','stored','views','entries','markers','extraFaults'].map(k=>sum(refs,k)),
    [1524,32,32,1524,49912,12038,0])
  for(const [i,{job,script}]of cases.entries()){
    const {id}=job,samples=traces.get(id),ref=refs[i]
    assert.deepEqual([job.digest,stamp(samples),samples.length],[ref.scriptSHA256,ref.eventsSHA256,+ref.markers])
    if(i<2)assert.equal(script.replaceAll('t==18','t==68'),cases[i+2].script)
    const checks=rows(685,'checks').filter(t=>t.id===id)
    assert.deepEqual(checks.map(t=>+t.beat),[0,50,100,150,200,250,300,350])
    assert(checks.every(t=>t.stored===t.computed))
    const result=compareEvents(job,samples,samples)
    assert.equal(result.different,0)
    if(!job.probe)continue
    const m=result.incoming
    assert.deepEqual([m.available,m.attached,m.detached,m.births,m.hits.length,m.damage.length],
      i===1?[17,56,59,4,37,40]:[17,56,79,1,7,8])
  }
  assert(rows(685,'tails').every(t=>+t.firstBeat>380))
  const outcomes=rows(685,'outcomes')
  assert.equal(outcomes.length,8)
  assert(outcomes.every(t=>t.result==='-'&&t.ended==='false'&&t.stoppedBy==='--stop-beat'))
})

test('T685 resolves the torso during pickup and refreshes the held head at launch',()=>{
  const selected=rows(685,'selection').filter(t=>t.selected===t.rider)
  assert.deepEqual([3,13].map(k=>selected.filter(t=>+t.matchSlots===k).length),[251,59])
  assert.equal(selected.length,310)
  const assignments=rows(685,'assignments')
  assert.deepEqual(assignments.map(t=>[+t.assignedTick,+t.slot,+t.useTick,+t.useSlot,+t.lostTick]),
    [[21,3,26,3,61],[22,3,26,3,62],[71,13,75,13,81],[70,13,76,13,82]])
  const shots=rows(685,'shots')
  assert.deepEqual(shots.map(t=>[+t.tick,+t.matchSlots]),[[26,3],[36,3],[46,3],[56,3],[75,13]])
  assert(shots.every(t=>t.goalMatches==='true'&&t.originMatches==='true'))
  const gun=assignments[2]
  assert.equal(gun.stage,'held')
  assert.equal(gun.fraction,'1')
  assert.notEqual(gun.targetY,gun.useY)
  assert.deepEqual(['X','Y','Z'].map(k=>+gun['use'+k]),[274.0032958984375,41.640731811523438,174.319580078125])
})

function words(values){
  const buf=Buffer.alloc(4)
  return values.map(t=>{buf.writeFloatBE(+t);return buf.toString('hex')}).join(' ')
}

test('T685 expands every stage and checks measured point and body words against ordered reads',()=>{
  const locals=rows(685,'local'),world=rows(685,'world'),stages=rows(685,'stages')
  assert.deepEqual([locals.length,world.length,stages.length],[146,616,329])
  const fitted=stages.filter(t=>t.fittedBodySequence!==t.sequence)
  assert.deepEqual([fitted.length,fitted.filter(t=>t.bodyXYZ_WXYZ!==t.fittedBodyXYZ_WXYZ).length],[43,42])
  const header=['id','tick','sequence','phase','stage','seconds','fraction','rate','frame','slot','parent',
    'bodyXYZ_WXYZ','fittedBodySequence','fittedBodyXYZ_WXYZ','scaledRestXYZ_WXYZ','sampledLocalXYZ_WXYZ',
    'scaledDeltaXYZ_WXYZ','postFoldXYZ_WXYZ','computedWorldXYZ','computedWorldWXYZ','computedForward',
    'observedXYZ','observedForward','status']
  const evidence=rows(685,'evidence')
  assert.equal(evidence.length,2)
  for(const {id,rows:count,frames,sha256}of evidence){
    const body=new Map(),position=new Map()
    for(const {marker}of traces.get(id)){
      const [tag,actor,serial,...v]=marker.split('|')
      if(actor!=='2')continue
      if(tag==='body')body.set(serial,words(v))
      if(tag==='point')position.set([serial,v[0]].join('/'),words(v.slice(1)))
    }
    const lines=[header.join('\t')]
    const list=stages.filter(t=>t.id===id)
    assert.deepEqual([list.length,position.size],[+frames,+count])
    for(const t of list){
      assert.equal(t.bodyXYZ_WXYZ,body.get(t.sequence))
      assert.equal(t.fittedBodyXYZ_WXYZ,body.get(t.fittedBodySequence))
      const route=t.route.split(',')
      assert.equal(route.length,11)
      for(const item of route){
        const [a,b]=item.split('/')
        const local=locals[+a-1],sample=world[+b-1]
        assert.deepEqual([local.key,sample.key,sample.slot],[a,b,local.slot])
        const key=t.sequence+'/'+local.slot
        assert.equal(position.get(key),sample.observedXYZ+' '+sample.observedForward)
        position.delete(key)
        const data={...t,...local,...sample,computedWorldXYZ:sample.observedXYZ,
          computedForward:sample.observedForward,status:'xyz-forward-match'}
        lines.push(header.map(k=>data[k]).join('\t'))
      }
    }
    assert.equal(position.size,0)
    assert.equal(hash('sha256',lines.join('\n')+'\n'),sha256)
  }
})

test('T687 separates inherited point errors from the local controls and the head omission',()=>{
  const arms=rows(687,'arms'),fit=rows(687,'fit'),head=rows(685,'head')
  assert.equal(arms.length,16)
  assert.equal(head.length,329)
  assert(head.every(t=>t.foldedWXYZ===t.omittedWXYZ&&t.differentXYZ==='false'&&
    t.differentForward==='false'&&t.differentWXYZ==='false'))
  for(const [arm,total]of [['installed',1328],['hips',996],['legs',0],['full',0]]){
    const group=arms.filter(r=>r.arm===arm)
    assert.deepEqual(group.map(t=>t.id),refs.map(t=>t.id))
    assert.equal(sum(group,'different'),total)
    for(const [i,t]of group.entries()){
      const r=refs[i]
      assert.deepEqual([t.live,t.reads,t.states,t.checks,t.entries,t.markers],['1','1',r.state,r.stored,r.entries,r.markers])
      assert.equal(t.eventsSHA256===r.eventsSHA256,+t.different===0)
    }
  }
  const partial=['sim129','thighs','through-knees','through-legs','through-feet']
  assert.deepEqual(partial.map(v=>sum(fit.filter(t=>t.variant===v),'worldPointDifferences')),[1328,996,664,332,0])
  const omitted=fit.filter(t=>t.slot==='13'&&t.variant==='through-feet')
  assert.deepEqual(omitted.map(r=>+r.localXYZ_WXYZ_Differences),[76,90])
  assert.equal(sum(omitted,'worldWXYZDifferences'),0)
  assert.deepEqual(rows(687,'inputs').map(t=>+t.slot),[1,2,4,5,14,15,20,22])
  assert.equal(rows(687,'head-inputs')[0].slot,'13')
})
