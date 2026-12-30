import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { inspectFire } from '../tools/differential/fire-observations.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const plans=[...familyCases('strikePilot'),...familyCases('strikeRest')]
const probes=plans.filter(r=>r.probe).map(r=>generate(r).job)

test('T450 generates one ordinary and observed run per airborne Bomb mount with the actual rack order',()=>{
  const caps=new Map(fixture('T306/capabilities').map(r=>[r.id,r]))
  const expected=fixture('T306/weapons').filter(r=>{
    const c=caps.get(r.id)
    return c.variant==='base'&&c.motion==='RULEUMT_Air'&&r.category==='Bomb'&&r.hasProjectile==='1'
  })
  assert.deepEqual(plans.map(r=>r.probe),Array.from({length:11},()=>[false,true]).flat())
  const identity=({actors,strike})=>actors[0].id+'/'+strike.index
  assert.deepEqual(probes.map(identity).sort(),expected.map(r=>r.id+'/'+(+r.index0+1)).sort())
  for(const job of probes){
    const actor=job.actors[0],gun=actor.mounts[job.strike.index-1]
    assert.equal(gun.label,'Bomb')
    assert(gun.muzzles.length&&gun.muzzles.every(m=>m.rack===1&&m.route[0]===0))
    assert.deepEqual(generate(job).job,job)
    assert.throws(()=>generate({...job,start:9}))
    assert.throws(()=>generate({...job,seed:451}))
    assert.throws(()=>generate({...job,actors:[{...actor,heading:45}]}))
    assert.throws(()=>generate({...job,strike:{index:1,label:'Torpedo'}}))
  }
})

// A positional inner release lacks a target entity. The enclosing
// method and selector establish the link to the ordered victim.
function synthetic(job){
  const rows=[]
  const at=(tick,...args)=>rows.push({tick:String(tick),marker:args.join('|')})
  const yaw=Math.fround(Math.SQRT1_2)
  function pose(t,kind,serial){
    at(t,'pose',2,kind,serial,64,25,96,1,0,0,0)
    for(const n of job.actors[0].route)at(t,'point',2,kind,serial,n,64,25,96,0,0,1)
  }
  at(5,'spawn',1,job.power,1,24,16,124,1,0,0,0,1,2200)
  at(5,'spawn',2,'uea0103',1,64,25,96,yaw,0,yaw,0,1,215)
  at(5,'runtime',2,1)
  at(5,'rack',2,1,'Bomb',true)
  at(5,'bind',2,1,4,true)
  at(5,'unbound',2,2)
  for(let t=5;t<399;t++){
    if(t===8)at(t,'spawn',10,'uab0101',2,104,16,96,1,0,0,0,1,3200)
    if(t===10)at(t,'attack',2,10)
    if(t===39){
      at(t,'release',1,2,1,'string','Projectile',10,102,16,98)
      at(t,'launch',1,2,1,'string','Projectile',0,-1)
      at(t,'source',1,1)
      at(t,'aim-pos',1,104,16,96)
      at(t,'victim',1,-1,0)
      at(t,'muzzle',1,64,25,96)
      pose(t,'before',1)
      at(t,'birth',1,200,64,25,96,1,0,0,0,0,0,0)
      pose(t,'after',1)
      at(t,'closed',1,2,1)
    }
    if(job.health.includes(t))at(t,'health',2,10,3200,false,false)
    at(t,'flight',2,'Air',64+(t-5)/10,25,96,1,0,0,0,0.1,0,0)
    if(t===5||t===7||job.health.includes(t))pose(t,'sample',0)
  }
  at(399,'end')
  return rows
}

test('T450 measures an enclosing target, allows zero velocity and rejects an altered birth or source',()=>{
  const job=probes[0],rows=synthetic(job)
  const i=stage=>rows.findIndex(r=>r.marker.startsWith(stage+'|'))
  const mutate=(stage,from,to)=>rows.with(i(stage),{...rows[i(stage)],marker:rows[i(stage)].marker.replace(from,to)})
  const other=mutate('birth',/0$/,'1')
  const events=compareEvents(job,rows,other)
  const strike=events.ground.reference.strike
  assert.deepEqual([strike.observed,strike.calls,strike.births,strike.intended,strike.outlets],[true,1,1,[1],['Projectile']])
  assert.equal(events.ground.reference.onTarget,0)
  assert.deepEqual([events.first.tick,events.first.stage,events.first.field,events.first.slot],[39,'birth','vz',3])
  assert.equal(events.shots[0].birth.at(-1),'0')
  assert.equal(activation({job,events}).length,0)
  const credits=activation({job,events},true)
  assert(credits.some(r=>r.mechanic==='movement'&&r.state==='matched'))
  assert(credits.some(r=>r.stage==='birth'&&r.state==='different'))
  assert.deepEqual(inspectFire(job,mutate('release','Projectile','Other')).strike.intended,[])
  assert.deepEqual(inspectFire(job,mutate('rack','Bomb','Other')).strike.intended,[])
  assert.throws(()=>inspectFire(job,mutate('source',/1$/,'2')))
  assert.throws(()=>inspectFire(job,mutate('rack','Bomb','')))
  assert.throws(()=>inspectFire(job,rows.toSpliced(i('closed'),1)))
  const swapped=rows.with(i('rack'),rows[i('bind')]).with(i('bind'),rows[i('rack')])
  assert.throws(()=>inspectFire(job,swapped))
  const ordinary=rows.filter(r=>/^(spawn|attack|health|end)(\||$)/.test(r.marker))
  assert.equal(commonDifference(job,ordinary,rows),null)
  assert.equal(commonDifference(job,ordinary,mutate('health','3200','10')).stage,'health')
})

const readers=new Map([
  ['sim-99','f5aac0fa99cf7e8a517c9c9ef29c56041dcfaaba8ce1446a5a9d071c1a4c1550'],
  ['sim-100','e32eaa3ca2fb36de1700dc267740c5c223456d8aca50cbc7d14ea6a8d335c539']
])

for(const [suite,scope,total,births,entries,ordered] of [
  ['T450',[['pilot/','strikePilot'],['rest/','strikeRest']],22,111,117966,8744],
  ['T451',[['','strikeSea']],12,90,66626,6274]
]){
  test(suite+' binds every recording to the generated script and both unmodified readers',()=>{
    const rows=name=>scope.flatMap(([dir])=>fixture(suite+'/'+dir+name))
    const generated=scope.flatMap(([,family])=>familyCases(family).map(p=>generate(p).job))
    const natives=rows('native'),refs=rows('sources'),limits=rows('through-cap')
    assert.equal(generated.length,total)
    assert.equal(natives.length,total)
    const byId=(a,id)=>a.find(r=>r.id===id)
    for(const [arm,pin] of readers){
      const runs=fixture(suite+'/'+arm)
      assert.equal(runs.length,total)
      for(const job of generated){
        const actual=byId(runs,job.id),reference=byId(natives,job.id)
        const scope=byId(limits,job.id.slice(0,-2))
        assert.equal(actual.arm,arm)
        assert.equal(actual.kit,pin)
        assert.equal(actual.plan,job.digest)
        assert.equal(reference.scriptSHA256,job.digest)
        assert.equal(actual.file,reference.nativeSHA256)
        assert.equal(actual.manifest,byId(refs,job.id).manifestSHA256)
        for(const k of ['states','views','checks','entries'])assert.equal(actual[k],scope[k])
        assert.equal(actual.checks,actual.reports)
        assert.deepEqual([actual.live,actual.marked,actual.neutral],['1','1','1'])
      }
      const sum=key=>runs.reduce((a,r)=>a+Number(r[key]),0)
      assert.deepEqual(['states','checks','entries','ordered'].map(sum),[401*total,9*total,entries,ordered])
    }

    const released=rows('release'),trials=rows('trial')
    assert.equal(released.length,births)
    for(const job of generated.filter(j=>j.probe)){
      const shots=released.filter(r=>r.id===job.id)
      const mounts=trials.filter(r=>r.id===job.id)
      assert.equal(shots.length,mounts.reduce((n,m)=>n+Number(m.births),0))
      for(const m of mounts)assert.equal(shots.filter(r=>r.weapon===m.selected).length,+m.births)
      for(const [index,r] of shots.entries()){
        assert.equal(+r.serial,index+1)
        assert(+r.releaseEvent0<+r.launchEvent0&&+r.launchEvent0<+r.returnEvent0&&+r.returnEvent0<+r.closedEvent0)
        assert.equal(r.flightLayer,'Air')
        assert.equal(r.muzzleXYZ,r.birthXYZ_WXYZ.split(' ').slice(0,3).join(' '))
        assert.equal(r.birthVelocityXYZ,'00000000 00000000 00000000')
        const mount=job.actors[0].mounts[+r.weapon-1]
        const candidates=mount.muzzles.filter(m=>m.rack===+r.rack&&m.route.join('>')===r.path)
        assert.equal(candidates.length,r.muzzle.split(',').length)
      }
    }
    if(suite==='T450'){
      const outer=released.filter(r=>r.intendedBy==='outer')
      assert.equal(outer.length,66)
      assert.equal(outer.filter(r=>r.id.includes('dea0202')).length,57)
      assert.deepEqual(released.filter(r=>r.intendedBy==='-').map(r=>[r.id,r.tick,r.outerTarget]),
        [['fire-strike-xsa0402-p','283','1048576']])
      assert.equal(released.filter(r=>r.muzzleForwardXYZ!==r.birthForwardXYZ).length,60)
    }else{
      assert.equal(released.filter(r=>r.muzzle==='1,2').length,44)
      assert(released.every(r=>r.intendedBy==='inner'))
      const platform=released.filter(r=>r.id.includes('uaa0310'))
      assert.equal(platform.length,20)
      for(const k of [6,7])assert.equal(platform.filter(r=>+r.weapon===k).length,10)
    }
  })
}
