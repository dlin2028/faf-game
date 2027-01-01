import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'

const file=name=>new URL('../spec/reference/fixtures/T626/'+name+'.tsv',import.meta.url)
const rows=name=>table(file(name))
const [ordinary,probe]=familyCases('waterEntry').map(c=>generate(c).job)
const fromBits=word=>word==='true'||word==='false'?word:Buffer.from(word,'hex').readFloatBE()
const toBits=n=>{
  const b=Buffer.alloc(4)
  b.writeFloatBE(n)
  return b.toString('hex')
}
const refs=rows('reference')
const observed=rows('observations').map(({tick,kind,args,bits})=>{
  const fields=args==='-'?[]:args.split(',')
  if(bits!=='-')fields.push(...bits.split(' ').map(fromBits))
  return {tick,marker:[kind,...fields].join('|')}
})
const clean=commonEvents(probe,observed)

test('T626 records the real entry and return of four automatic launches',()=>{
  for(const [i,t]of [ordinary,probe].entries()){
    const r=refs[i]
    assert.deepEqual([t.id,t.field,t.digest,t.cap],[r.id,'beach',r.scriptSHA256,252])
    assert.deepEqual([r.state,r.checks,r.stored,r.entries,r.common,r.extraFaults],['253','6','6','2069','73','0'])
  }
  assert.deepEqual([clean.length,observed.length],[73,692])
  assert.equal(commonDifference(probe,clean,observed),null)
  assert.equal(compareEvents(ordinary,clean,clean).different,0)
  const measured=compareEvents(probe,observed,observed)
  const {requests,poses,clocks,clockless}=measured.waterEntry
  assert.equal(measured.different,0)
  assert.deepEqual([poses,clocks,clockless],[91,56,35])
  assert.deepEqual(requests.map(t=>[t.tick,t.path,t.clock?.rate??null]),[
    [187,[0,11,30],-2],[195,[0,9,29],-2],[227,[0,11,30],null],[235,[0,9,29],null]
  ])
  for(const [i,r]of rows('launch').entries()){
    const t=requests[i]
    assert.deepEqual([t.target,t.selector,t.projectile,t.matches],[r.target,r.selector,r.entity,true])
    assert.equal(t.birth.slice(0,7).map(toBits).join(' '),r.birthXYZ_WXYZ)
    assert.equal(t.birth.slice(7).map(toBits).join(' '),r.velocityAtReturn)
    if(t.clock)assert.equal(toBits(t.clock.seconds),r.seconds)
  }
  const partial=observed.filter((_,i)=>i!==196)
  assert.throws(()=>compareEvents(probe,partial,observed))
  const changed=observed.map(t=>t.tick==='220'&&t.marker.startsWith('health|')?
    {...t,marker:t.marker.replace('|3230','|3110')}:t)
  assert.equal(commonDifference(probe,clean,changed).tick,220)
})

test('T626 attributes pose differences to a parent and retains the first unequal birth',()=>{
  const changed=structuredClone(observed)
  const set=(index,n,value)=>{
    const a=changed[index].marker.split('|')
    a[n]=value
    changed[index].marker=a.join('|')
  }
  set(160,3,111.29734802246094)
  set(197,3,111.30147552490234)
  const result=compareEvents(probe,observed,changed)
  assert.equal(result.different,2)
  const first=result.first
  assert.deepEqual([first.tick,first.stage,first.field,first.entity,first.slot,first.input.path],
    [184,'point','x','1',11,[0,11]])
  assert.equal(first.input.clock.rate,-2)
  assert.equal(result.byStage.birth.first.tick,187)
  assert.equal(result.byStage.birth.first.selector,'Torpedo_L')
  assert.equal(result.waterEntry.requests[0].matches,false)
  assert.equal(commonDifference(probe,clean,changed),null)
  assert.throws(()=>compareEvents(probe,changed,observed))
})

test('T626 keeps functional projections distinct from live readings and native checks',()=>{
  const runs=rows('arms'), exits=rows('births'), paths=rows('points'), streams=rows('streams')
  const control=rows('controls'), reads=rows('reads')
  assert.deepEqual([runs.length,exits.length,paths.length,streams.length,reads.length],[8,16,20,32,24])
  assert.equal(new Set(runs.map(r=>r.arm+'/'+r.id)).size,8)
  const t431=table(new URL('../spec/reference/fixtures/T431/urs0201-273-other-inputs.tsv',import.meta.url))
  for(const slot of ['9','11']){
    const t=control.find(v=>v.slot===slot),r=t431.find(v=>v.slot===slot)
    assert.deepEqual([t.parent,t.selector,t.restXYZ_WXYZ,t.sha273,t.sim122Group273],
      [r.parent,r.selector,r.restXYZ_WXYZ,r.refSha256,'-1'])
  }
  const stages=rows('stages')
  assert.equal(stages.length,455)
  assert.equal(stages.filter(r=>r.sim122ProjectedRead==='different').length,152)
  assert.equal(rows('clocks').length,91)
  for(const r of stages){
    const point=observed[r.ord-1], [kind,n,slot,...v]=point.marker.split('|')
    assert.deepEqual([point.tick,kind,n,slot,v.map(toBits).join(' ')],[r.tick,'point',r.n,r.slot,r.observedXYZForward])
  }
  for(const [arm,slots,tick,states,checks,entries,health,birth,points] of [
    ['stable',[],187,66,2,151,1,2,152],
    ['left',[11],195,58,2,130,1,1,76],
    ['right',[9],187,21,1,21,0,1,76],
    ['both',[9,11],'-',0,0,0,0,0,0]
  ]){
    const layer=rows('layers').find(r=>r.arm===arm)
    assert.equal(layer.tracks,slots.join(',')||'neither')
    const mask=rows('projection').find(r=>r.tracks===layer.tracks)
    assert.deepEqual([+mask.points,+mask.muzzle,+mask.birth],[points,birth,birth])
    const actual=paths.filter(r=>r.arm===arm)
    assert.equal(actual.length,5)
    assert.equal(actual.reduce((s,r)=>s+ +r.errors,0),points)
    for(const r of actual){
      assert.equal(+r.points,91)
      const parent=({30:11,29:9})[r.slot]??+r.slot
      assert.equal(+r.errors,parent&&!slots.includes(parent)?38:0)
    }
    const shots=exits.filter(r=>r.arm===arm)
    assert.equal(shots.length,4)
    for(const s of shots){
      const expected=rows('launch')[s.n-1]
      assert.equal(+s.match,+(+s.n>2||slots.includes(+s.parent)))
      assert.equal(s.birth,+s.match?expected.birthXYZ_WXYZ:expected.projectedSim122XYZ_WXYZ)
      assert.equal(s.velocity,expected.velocityAtReturn)
    }
    for(const [i,ref]of refs.entries()){
      const r=runs.find(v=>v.arm===arm&&v.id===ref.id)
      assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.layer],[ref.scriptSHA256,ref.replaySHA256,layer.layer])
      assert.deepEqual([+r.live,+r.strict,+r.native,+r.health,+r.unequal],[+(arm==='both'),0,checks,health,health+i*(points+2*birth)])
      assert.equal(r.eventsSHA256===ref.eventsSHA256,r.unequal==='0')
      const state=streams.filter(s=>s.arm===arm&&s.id===ref.id)
      assert.deepEqual(state.map(t=>+t.rows),[states,checks,states,entries])
      assert.equal(state[0].tick,String(tick))
      assert.equal(state[1].tick,checks?'200':'-')
      const launches=reads.filter(x=>x.id===ref.id&&x.arm===arm&&x.path===layer.path)
      assert.deepEqual(launches.map(t=>[t.provider,t.reads]),[[slots.length?'diagnostic':'content','2']])
    }
  }
})
