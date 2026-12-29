import assert from 'node:assert/strict'
import test from 'node:test'
import { airControlReport } from '../tools/differential/air-target-report.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'

const rows=(number,name)=>table(new URL('../spec/reference/fixtures/T'+number+'/'+name+'.tsv',import.meta.url))
const cases=family=>familyCases(family).map(c=>generate(c).job)

test('T390/392/393 regenerate all recorded scripts and bind every actual call to its declared path',()=>{
  for(const [number,families,count,positive] of [
    [390,['airPilot','airRest'],300,280],[392,['airUpgrade'],6,3],[393,['airReturn'],52,47]
  ]) {
    const jobs=families.flatMap(cases)
    const records=rows(number,'air-native')
    assert.equal(records.length,jobs.length)
    for(const job of jobs) {
      const r=records.find(r=>r.id===job.id)
      assert.equal(r.scriptSHA256,job.digest)
      assert.equal(+r.writerStates,job.cap+1)
      assert.equal(r.writerChecks,r.distinct)
      assert.deepEqual([r.changedStates,r.changedChecks,r.wrong,r.missing],['0','0','0','-'])
    }
    const links=rows(number,'paired')
    assert.equal(links.length*2,jobs.length)
    for(const link of links) {
      assert.equal(link.differences,'-')
      for(const [suffix,key] of [['-a','ordinarySHA256'],['-p','probeSHA256']])
        assert(jobs.some(j=>j.id===link.id+suffix && j.cap===+link.cap) && /^[0-9a-f]{64}$/.test(link[key]))
    }
    const calls=rows(number,'air-births')
    assert.equal(calls.length,count)
    assert.equal(calls.filter(r=>r.decision==='selected').length,positive)
    for(const row of calls) {
      const job=jobs.find(j=>j.id===row.id)
      assert(job.probe)
      const actor=job.actors[+row.shooter-2]
      assert.equal(actor.id,row.actor)
      const mount=actor.mounts.find(m=>m.index===+row.weapon1)
      assert(mount.muzzles.some(s=>typeof s.selector===row.kind && String(s.selector)===row.selector
        && s.route.join('/')===row.route))
      if(row.decision==='selected') {
        assert.equal(row.layer,'Air')
        assert.equal(row.target,row.intended)
        assert.equal(row.birthXYZ_WXYZ.split(' ').length,7)
      }
    }
  }
})

// The marker parser has its own stream tests. Isolate the final scoring
// step here with one synthetic launch per arm, even in the idle arm.
function control(family) {
  const jobs=cases(family),upgrade=family==='airUpgrade'
  const pairs=[],trials=[]
  for(const [i,job] of jobs.entries()) {
    if(job.probe)pairs.push({ordinary:jobs[i-1].id,probe:job.id,sameLiveBehavior:true})
    const source=job.actors[0].mounts.find(m=>m.index===(upgrade?2:4))
    const {route,selector}=source.muzzles[0]
    const sample=(rows=1)=>({rows,different:0,missing:0})
    const byStage={spawn:sample(3),cross:sample(),task:sample(),fund:sample(),upgrade:sample(7),return:sample()}
    const binding={index:source.index,bound:true,binding:sample(),selectors:[{kind:'string',selector,route,aliases:[1]}]}
    const actor={target:'90',count:64,mounts:[binding],events:{runtime:sample()},revisit:job.revisit,
      upgrades:[{tick:15,installed:false},{tick:job.start-1,installed:job.nanite==='issue'}]}
    const shot={tick:upgrade?647:105,serial:1,slot:route.at(-1),path:route,poses:sample(2),points:sample(2*route.length),
      input:{weapon:source.index,selector,kind:'string',target:'90'},targetLayer:'Air',targetFrame:Array(7).fill(0),
      muzzle:[1,2,3],atSlot:[1,2,3],events:sample(4),projectile:'6',birth:Array(10).fill(0)}
    const events={byStage,fire:[actor],shots:job.probe?[shot]:[],different:0}
    trials.push({job,candidate:'test',overlay:null,live:true,events,scheduled:{missing:[]}})
  }
  return {pairs,trials}
}

test('T392 requires verified installation before contact in both scripts',()=>{
  const data=control('airUpgrade'),report=()=>airControlReport([data],'airUpgrade').arms
  assert.deepEqual(report().map(a=>[a.arm,a.verified,a.witnessed]),[['idle',true,1],['issue',true,1]])
  data.trials[2].events.fire[0].upgrades[1].installed=false
  assert.equal(report()[1].results[0].result,'unverified-control')
  data.trials[0].events.byStage.fund.different++
  assert.equal(report()[0].verified,false)
  data.trials.pop()
  assert.throws(report,/both control pairs/)
})

test('T393 scores only post-order calls with matching control, weapon binding, target and pose',()=>{
  const data=control('airReturn'),probe=data.trials[3].events
  const score=()=>airControlReport([data],'airReturn').arms[1]
  probe.shots.unshift({...probe.shots[0],tick:100})
  assert.deepEqual([score().calls,score().witnessed],[1,1])
  const shot=probe.shots[1],actor=probe.fire[0]
  for(const [obj,key,value,result] of [
    [actor,'revisit','lost','unverified-control'],[actor.mounts[0].binding,'different',1,'disputed-binding'],
    [shot,'targetLayer','Land','other-layer'],[shot.input,'target','-1','missing-target'],
    [shot.points,'different',1,'different-path'],[shot.events,'different',1,'different'],
    [data.pairs[1],'sameLiveBehavior',false,'observer-effect']
  ]) {
    const saved=obj[key]
    obj[key]=value
    assert.equal(score().results[0].result,result)
    obj[key]=saved
  }
})
