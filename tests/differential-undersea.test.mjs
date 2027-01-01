import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'

const file=name=>new URL('../spec/reference/fixtures/T629/'+name+'.tsv',import.meta.url)
const rows=name=>table(file(name))
const [ordinary,probe]=familyCases('undersea').map(c=>generate(c).job)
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

test('T629 observes wake during construction, release and no-shot returns in callback order',()=>{
  for(const [i,t] of [ordinary,probe].entries()){
    const r=refs[i]
    assert.deepEqual([t.id,t.field,t.digest,t.cap],[r.id,'flat',r.scriptSHA256,206])
    assert.deepEqual([r.state,r.checks,r.stored,r.entries,r.common,r.extraFaults],['207','5','5','4334','198','0'])
  }
  assert.deepEqual([clean.length,observed.length],[198,4801])
  assert.equal(commonDifference(probe,clean,observed),null)
  assert.equal(compareEvents(ordinary,clean,clean).different,0)
  const {requests,poses,clocks,clockless}=compareEvents(probe,observed,observed).undersea
  assert.deepEqual([requests.length,poses,clocks,clockless],[40,217,101,116])
  assert.equal(requests.filter(t=>t.clock).length,22)
  assert.deepEqual(requests.filter(t=>!t.birth).map(t=>t.serial),[31,32,33,34])
  for(const [i,r]of rows('launch').entries()){
    const t=requests[i]
    assert.deepEqual([t.target,t.selector,t.projectile??'-',t.matches,t.request+1],[r.target,r.selector,r.entity,true,+r.shot])
    assert.deepEqual(t.path,[0,+r.slot])
    assert.equal(t.tick,+r.tick)
    assert.equal(t.weapon,+r.index)
    if(t.clock)assert.equal(toBits(t.clock.seconds),r.seconds)
    assert.equal(t.aim.map(toBits).join(' '),r.targetBody+' '+r.targetPoint)
    assert.equal(t.muzzle.map(toBits).join(' '),r.muzzleXYZ)
    if(!t.birth)continue
    assert.equal(t.birth.slice(0,7).map(toBits).join(' '),r.birthXYZ_WXYZ)
    assert.equal(t.birth.slice(7).map(toBits).join(' '),r.velocityAtReturn)
  }
  const drop=i=>observed.filter((_,j)=>i!==j)
  for(const marker of ['bind','aim','clock','point','no-shot']){
    const i=observed.findIndex(t=>t.marker.startsWith(marker+'|'))
    assert.throws(()=>compareEvents(probe,drop(i),observed))
  }
})

test('T629 detects orientation-only projectile changes and distinguishes ordinary health loss',()=>{
  const changed=structuredClone(observed)
  const shot=rows('launch')[6],before=rows('births').find(v=>v.n==='7'&&v.arm==='stable')
  assert.equal(before.muzzle,shot.muzzleXYZ)
  assert.notEqual(before.birth,shot.birthXYZ_WXYZ)
  const event=changed[+shot.shot-1]
  const words=event.marker.split('|')
  words.splice(3,7,...before.birth.split(' ').map(fromBits))
  event.marker=words.join('|')
  const result=compareEvents(probe,observed,changed)
  assert.equal(result.different,1)
  const {tick,stage,field,entity,slot,input}=result.first
  assert.deepEqual([tick,stage,field,entity,slot,input.path],[80,'birth','qw','2',26,[0,26]])
  assert.equal(result.undersea.requests[6].matches,false)
  assert.equal(commonDifference(probe,clean,changed),null)
  const i=changed.findIndex(t=>t.tick==='112'&&t.marker.startsWith('actor|'))
  const a=changed[i].marker.split('|')
  assert.equal(+a[5],109820)
  a[5]='110000'
  changed[i].marker=a.join('|')
  assert.equal(commonDifference(probe,clean,changed).tick,112)
  const point=changed[13].marker.split('|')
  point[6]='1'
  changed[13].marker=point.join('|')
  const first=compareEvents(probe,observed,changed).first
  assert.deepEqual([first.field,first.tick,first.input.clock.rate,first.input.path],['fx',15,0,[0,25]])
})

test('T629 accounts separately for parents, held samples, motion, rest and each weapon family',()=>{
  const runs=rows('arms'),exits=rows('births'),paths=rows('points'),streams=rows('streams')
  const control=rows('controls'),reads=rows('reads'),sample=rows('stages'),shots=rows('launch')
  assert.deepEqual([runs.length,exits.length,paths.length,streams.length,reads.length],[8,144,76,32,16])
  assert.deepEqual([control.length,rows('channels').length,sample.length],[19,17,988])
  const stages=rows('clocks').flatMap(c=>{
    const points=sample.filter(r=>r.tick===c.representative)
    assert.equal(points.length,19)
    const offset=+c.ord+(c.seconds==='-'?1:2)
    const [body,n,unit,medium,...p]=observed[+c.ord-1].marker.split('|')
    assert.deepEqual([body,n,unit,medium],['body',c.n,'2',c.layer])
    assert.equal(p.slice(0,7).map(toBits).join(' '),c.bodyXYZ_WXYZ)
    if(c.seconds!=='-'){
      const [clock,id,...v]=observed[+c.ord].marker.split('|')
      assert.deepEqual([clock,id,...v.map(toBits)],['clock',c.n,c.seconds,c.rate,c.duration,c.fraction])
    }
    return points.map((r,i)=>({...r,ord:offset+i,tick:c.tick,n:c.n}))
  })
  assert.equal(stages.length,4123)
  assert.equal(stages.filter(r=>r.sim122ProjectedRead==='different').length,1691)
  assert.equal(rows('clocks').length,217)
  for(const r of stages){
    const point=observed[r.ord-1], [kind,n,slot,...v]=point.marker.split('|')
    assert.deepEqual([point.tick,kind,n,slot,v.map(toBits).join(' ')],[r.tick,'point',r.n,r.slot,r.observedXYZForward])
  }
  const coverage=rows('coverage')
  for(const [arm,tracks,tick,states,checks,entries,health,aim,birth,muzzle,points] of [
    ['stable','neither',78,129,3,1726,93,6,21,11,1691],
    ['flare','27-32',80,69,1,383,0,0,15,5,1085],
    ['torpedo','25-26,33-41',78,129,3,1547,93,6,6,6,606],
    ['both','25-41','-',0,0,0,0,0,0,0,0]
  ]){
    const layer=rows('layers').find(r=>r.arm===arm)
    assert.equal(layer.tracks,tracks)
    const mask=rows('projection').find(r=>r.tracks===tracks)
    assert.deepEqual([+mask.points,+mask.muzzle,+mask.birth],[points,muzzle,birth])
    const applied=slot=>arm==='both'||arm===(slot>=27&&slot<=32?'flare':'torpedo')
    const actual=paths.filter(r=>r.arm===arm)
    assert.equal(actual.length,19)
    assert.equal(actual.reduce((s,r)=>s+ +r.errors,0),points)
    for(const r of actual){
      const c=coverage.find(v=>v.slot===r.slot)
      assert.deepEqual([+r.points,+c.releasedDifferent,+r.errors],[217,0,applied(+r.slot)?0:+c.different])
    }
    const shotsForArm=exits.filter(r=>r.arm===arm)
    assert.equal(shotsForArm.length,36)
    for(const s of shotsForArm){
      const expected=shots[s.n-1]
      assert.equal(s.birth,applied(+s.slot)?expected.birthXYZ_WXYZ:expected.projectedSim122XYZ_WXYZ)
      assert.equal(+s.match,+(s.birth===expected.birthXYZ_WXYZ))
      assert.equal(s.velocity,expected.velocityAtReturn)
    }
    for(const [i,ref]of refs.entries()){
      const r=runs.find(v=>v.arm===arm&&v.id===ref.id)
      assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.layer],[ref.scriptSHA256,ref.replaySHA256,layer.layer])
      assert.deepEqual([+r.live,+r.strict,+r.native,+r.health,+r.unequal],[+(arm==='both'),0,checks,health,health+i*(points+aim+muzzle+birth)])
      assert.equal(r.eventsSHA256===ref.eventsSHA256,r.unequal==='0')
      const state=streams.filter(s=>s.arm===arm&&s.id===ref.id)
      assert.deepEqual(state.map(t=>+t.rows),[states,checks,states,entries])
      assert.equal(state[0].tick,String(tick))
      assert.equal(state[1].tick,checks?'100':'-')
      const loads=reads.filter(x=>x.id===ref.id&&x.arm===arm)
      assert.deepEqual(loads.map(t=>[t.provider,t.reads]),[['units.nx2','1'],[arm==='stable'?'content':'diagnostic','1']])
    }
  }
})
