import assert from 'node:assert/strict'
import test from 'node:test'
import { hashFile } from '../tools/files.mjs'
import { fireActor } from '../tools/differential/fire.mjs'
import { familyCases, generate, lines, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const pilot=familyCases('fire')
const data=name=>table(new URL('../spec/'+name+'.tsv',import.meta.url))
const fixture=name=>data('reference/fixtures/T338/'+name)

test('T338 screened clocks account for all pilot markers, including simultaneous births',()=>{
  const dir=new URL('../spec/reference/fixtures/T338/',import.meta.url)
  for(const row of lines(new URL('screen.sha256',dir))) {
    const [sha,name]=row.split('  ')
    assert.equal(hashFile(new URL(name,dir)).sha256,sha,name)
  }
  const jobs=pilot.map(c=>generate(c).job)
  const pair=fixture('fire-pair'),sites=fixture('pilot'),counts=fixture('fire-results'),cadence=fixture('cadence')
  assert.deepEqual(jobs.map(j=>[j.id,j.digest]),pair.map(p=>[p.job,p.scriptSHA256]))
  const {actors,health}=jobs[1]
  const common=2+actors.length*(2+health.length)
  let extra=0,births=0
  for(const [i,a] of actors.entries()) {
    const p=sites[i],c=counts[i],r=cadence[i]
    assert.deepEqual([p.key,c.id,r.id],[a.id+'/1',a.id,a.id])
    assert.deepEqual([+p.x,+p.z,+p.targetX,+p.targetZ],[a.x,a.z,a.x+a.dx,a.z+a.dz])
    const slots=a.mounts[0].muzzles.map(m=>m.route.at(-1)).join(',')
    assert.equal(p.muzzleSlots,slots)
    assert.equal(r.repeatingSlotOrder,slots)
    assert.equal(+c.last,+c.first+(r.fireTicks-1)*r.gaps)
    assert.equal(+c.calls,r.fireTicks*r.callsPerTick)
    assert.deepEqual([+c.births,+r.zeroInitialVelocity,+c.muzzleMismatch,+c.otherTarget],[+c.calls,+c.calls,0,0])
    assert(+c.hp198>0 && +c.hp198<7200)
    births+=+c.births
    const pose=1+a.route.length
    extra+=a.mounts.length+(2+health.length)*pose+c.calls*(3+2*pose)
  }
  assert.equal(births,432)
  assert.deepEqual(pair.map(p=>[+p.common,+p.events]),[[common,common],[common,common+extra]])
})

test('T338 regenerates the paired eight-actor pilot with the same inputs',()=>{
  const [normal,probe]=pilot.map(generate)
  assert.deepEqual([normal.job.digest,probe.job.digest],[
    '0c01dd6723e7b0e123a9490f931a8ee57475adb76704886d3db146d9065143f0',
    '6d2a6aad0b1303febfbc62844b73b3a3716be222c4d3a7543152fcadb72d7acf'
  ])
  assert.deepEqual(normal.job.actors,probe.job.actors)
  assert.deepEqual(probe.job.actors.map(a=>a.id),
    ['uel0106','url0107','ual0106','uel0202','xsl0202','uel0303','url0202','xsb2101'])
  assert.equal(probe.job.actors.reduce((n,a)=>n+a.route.length,0),49)
  assert.deepEqual(probe.job.actors[0].route,[0,1,5,9,17,6,10,18])
  assert.deepEqual(probe.job.actors[2].mounts[0].muzzles,[1,2,3].map(muzzle=>
    ({rack:1,muzzle,selector:'Turret',route:[0,2]})))
  assert.deepEqual(probe.job.actors[6].route,[0,1,2,7,6])
  assert.doesNotMatch(normal.script,/GetWeapon|GetBone|GetCurrentTarget|CreateProjectileForWeapon/)
  assert.match(probe.script,/result\(create\(self,selector,unpack\(arg\)\)\)/)
  assert.deepEqual(generate(probe.job),probe)
})

test('T338 preserves all screened mount and declaration occurrences separately from slot paths',()=>{
  const actors=data('reference/fixtures/T306/support').map(({id})=>fireActor(id))
  const guns=actors.flatMap(a=>a.mounts), muzzles=guns.flatMap(m=>m.muzzles)
  assert.deepEqual([actors.length,guns.length,muzzles.length],[675,642,876])
  assert.equal(muzzles.filter(m=>!m.route.length).length,16)
  assert.equal(muzzles.filter(m=>typeof m.selector==='number').length,37)
  assert.equal(fireActor('xrb2309').model,fireActor('xrb2308').model)
  for(const {route,mounts} of actors) {
    assert.equal(route[0],0)
    assert.equal(route.length,new Set(route).size)
    for(const {route:path} of mounts.flatMap(m=>m.muzzles))
      assert.deepEqual(route.filter(k=>path.includes(k)),path)
  }
})

test('T338 isolates automatic reach, retains manual launchers and rejects invalid sites or clocks',()=>{
  const actor={id:'uel0001',x:92,z:88}
  const c={...pilot[1],actors:[actor]}
  const {job}=generate(c)
  assert.equal(job.actors[0].mounts.length,7)
  assert.equal(job.actors[0].mounts[3].max,256)
  const variant={...c,actors:[{...actor,heading:90,dx:-7,dz:2}],start:12,health:[13,15],cap:17}
  assert.deepEqual(generate(variant),generate(generate(variant).job))
  for(const bad of [
    {actors:[]},{actors:[actor,actor]},{actors:Array(9).fill(actor)},
    {actors:[actor,{id:'uel0106',x:90,z:90}]},
    {field:'slope'},{start:5},{start:22,health:[21]},{health:[]},{health:[30,30]},
    {health:[22,21]},{health:[199]},{cap:152},{probe:1},
    ...[{id:'unknown'},{id:'uel0001|extra'},{x:NaN},{x:0},{z:145},{z:137},
      {heading:Infinity},{dx:60},{dx:0,dz:0},{x:222,z:42},{route:[0,1,1]},
      {route:[0]},{mounts:[]}].map(r=>({actors:[{...actor,...r}]}))
  ])assert.throws(()=>generate({...c,...bad}),JSON.stringify(bad))
})

test('T338 all 47 direct fire leads support isolated trials with varied arrivals and headings',()=>{
  const eligible=fixture('actors').filter(a=>['pilot','single','paired','isolated'].includes(a.decision))
  assert.equal(eligible.length,47)
  for(const [i,{id,mounts}] of eligible.entries()) {
    const heading=[0,45,90,180,270,315][i%6]
    const actor={id,x:92,z:88,heading,dx:i%2?8:-6,dz:i%2?6:-8}
    const {job}=generate({...pilot[1],actors:[actor],start:15+i%15})
    for(const n of mounts.split(',')) {
      const m=job.actors[0].mounts[n-1]
      assert(m.muzzles.length && m.muzzles.every(s=>s.route.length))
    }
  }
})

test('T342 limits XRL0403 hooks to live slots and verifies the binary32 spawn at 315 degrees',()=>{
  const c={kind:'fire',id:'fire-3840-0-7e54e5f22fb3-p',probe:true,start:15,
    actors:[{id:'xrl0403',x:92,z:88,heading:315,dx:6,dz:8}]}
  const {job,script}=generate(c)
  assert.equal(job.actors[0].mounts.length,7)
  assert.match(script,/live=row\.actor:GetWeaponCount\(\)/)
  assert.match(script,/for index=1,live do bind\(row,index\) end/)
  assert.doesNotMatch(script,/ipairs\(row\.guns\) do bind/)
  assert.match(generate({...c,id:'fire-one-xrl0403-123-p'}).script,/GetWeaponCount/)
  const ordinary=generate({...c,id:'fire-3840-0-7e54e5f22fb3-a',probe:false})
  assert.equal(ordinary.job.digest,'8cb24cc024b88ab46f972d9f8aec4d4ca88395cbdbffea7ade67ef05ea8ba4ef')
  // Synthetic inactive actor with the observed spawn precision and slot count.
  function samples(runtime) {
    const rows=[]
    const emit=(tick,marker)=>rows.push({tick:String(tick),marker})
    emit(5,'spawn|1|urb1201|1|24|16|124|1|0|0|0|1|2200')
    emit(5,'spawn|2|xrl0403|1|92|16|88|-0.92387950420379639|0|0.38268342614173889|0|2|110000')
    emit(5,'runtime|2|'+runtime)
    for(let i=1;i<=runtime;i++)emit(5,'bind|2|'+i+'|43|true')
    for(let i=runtime+1;i<=7;i++)emit(5,'unbound|2|'+i)
    for(const t of [5,14,15,...job.health]) {
      if(t===15) {
        emit(t,'spawn|1048577|xel0305|2|98|16|96|1|0|0|0|1|7200')
        continue
      }
      if(t>15)emit(t,'health|2|1048577|7200|false|false')
      emit(t,'pose|2|sample|0|92|16|88|1|0|0|0')
      for(const slot of job.actors[0].route)emit(t,'point|2|sample|0|'+slot+'|92|16|88|0|0|1')
    }
    emit(199,'end')
    return rows
  }
  const rows=samples(6)
  const events=compareEvents(job,rows,rows)
  const [a]=events.fire
  assert.equal(a.runtime,6)
  assert.deepEqual(a.unbound,[7])
  assert.equal(a.mounts[6].bound,false)
  assert(activation({job,events}).filter(x=>x.scope.includes('weapon 7')).every(x=>x.state==='unobserved'))
  for(const count of [0,8]) {
    const other=samples(count)
    assert.equal(compareEvents(job,other,other).fire[0].runtime,count)
    assert.equal(compareEvents(job,rows,other).first.field,'count')
  }
  const wrong=rows.map(r=>({...r,marker:r.marker.replace('-0.92387950420379639','-0.92387956380844116')}))
  assert.equal(compareEvents(job,rows,wrong).first.field,'w')
  for(const bad of [wrong,rows.filter(r=>!r.marker.startsWith('unbound')),
    rows.map(r=>({...r,marker:r.marker.replace('unbound|2|7','bind|2|7|43|true')}))])
    assert.throws(()=>compareEvents(job,bad,bad))
})

// Synthetic marker stream. Projectile identity may recur. The serial and
// owner determine attribution, even for repeated calls on one selector.
function trial(probe=true,{inactive=false,absent=false}={}) {
  const {job}=generate({id:'fire-small',kind:'fire',probe,actors:[{id:'ual0106',x:44,z:72}],
    start:8,health:[9,11],cap:13})
  const rows=[]
  const emit=(tick,...markers)=>rows.push(...markers.map(marker=>({tick:String(tick),marker})))
  function pose(t,phase,serial) {
    const key=['2',phase,serial].join('|')
    emit(t,'pose|'+key+'|44|16|72|1|0|0|0',
      'point|'+key+'|0|44|16|72|0|0|1','point|'+key+'|2|45|17|73|0|0|1')
  }
  emit(5,'spawn|1|urb1201|1|24|16|124|1|0|0|0|1|2200','spawn|2|ual0106|1|44|16|72|1|0|0|0|2|45')
  if(probe) {
    emit(5,'bind|2|1|11|true')
    pose(5,'sample',0)
    pose(7,'sample',0)
  }
  emit(8,'spawn|99|xel0305|2|50|16|80|1|0|0|0|1|100')
  emit(9,'health|2|99|100|false|false')
  if(probe) {
    pose(9,'sample',0)
    if(!inactive)for(const n of [1,2,3]) {
      emit(10,'launch|'+n+'|2|1|string|Turret|0|99','muzzle|'+n+'|45|17|73')
      pose(10,'before',n)
      emit(10,n===3?'no-shot|3':'birth|'+n+'|888|45|17|73|1|0|0|0|0|0|0')
      pose(10,'after',n)
    }
  }
  emit(11,'health|2|99|'+(absent?'-|true|true':inactive?'100|false|false':'82|false|false'))
  if(probe)pose(11,'sample',0)
  emit(12,'end')
  return {job,rows}
}

test('T338 distinguishes observation, invocation, birth, actual target, loss and disappearance',()=>{
  const {job,rows}=trial()
  const ordinary=trial(false)
  assert.equal(commonDifference(job,ordinary.rows,rows),null)
  const events=compareEvents(job,rows,rows)
  const [a]=events.fire
  assert.deepEqual([a.calls,a.births,a.noShots,a.intended,a.samples,a.damaged],[3,2,1,3,4,true])
  assert.equal(a.mounts[0].selectors.length,1)
  assert.equal(a.mounts[0].selectors[0].aliases.length,3)
  assert.deepEqual(events.shots.map(s=>s.projectile),['888','888',undefined])
  assert.deepEqual(events.shots[0].muzzle,events.shots[0].atSlot)
  assert.equal(events.points['ual0106/2'].rows,10)
  assert.equal(compareEvents(ordinary.job,ordinary.rows,ordinary.rows).fire[0].calls,null)
  const quiet=trial(true,{inactive:true,absent:true})
  const empty=compareEvents(quiet.job,quiet.rows,quiet.rows)
  assert.equal(empty.fire[0].damaged,false)
  assert.equal(empty.fire[0].health[1].hp,null)
  assert(activation({job,events:empty}).filter(r=>r.stage!=='point').every(r=>r.state==='unobserved'))
  const zero=quiet.rows.map(r=>({...r,marker:r.marker.replace('-|true|true','0|true|false')}))
  assert.equal(compareEvents(job,zero,zero).fire[0].health[1].hp,0)
  assert.equal(compareEvents(job,quiet.rows,zero).first.field,'health')
})

test('T338 locates the first changed invocation, target, component and sample input',()=>{
  const {job,rows}=trial()
  for(const [prefix,from,to,field] of [
    ['launch|1','|1|2|','|2|2|','serial'],['launch|1','|2|1|','|3|1|','entity'],
    ['launch|1','|2|1|','|2|2|','index'],['launch|1','Turret','turret','selector'],
    ['launch|1','string','number','kind'],['launch|1','|99','|98','target'],
    ['point|2|before|1|2','|17|','|18|','y'],['muzzle|1','|45|','|46|','x'],
    ['birth|1','|1|0|0','|0|0|0','w'],['birth|1','0|0|0|0|0|0','0|0|0|1|0|0','vx']
  ]) {
    const i=rows.findIndex(r=>r.marker.startsWith(prefix))
    const right=rows.with(i,{...rows[i],marker:rows[i].marker.replace(from,to)})
    const result=compareEvents(job,rows,right)
    const {id,entity,tick,slot,input}=result.first
    assert.deepEqual([result.first.field,id,entity,tick,slot,input.serial,input.selector],
      [field,'ual0106','2',10,2,1,'Turret'])
    assert.equal(result.different,1)
    assert(activation({job,events:result}).some(r=>r.state==='different' && r.id==='ual0106'))
    if(field==='selector')assert.equal(activation({job,events:result}).find(x=>x.stage==='birth').state,'unobserved')
  }
  const later=rows.map(r=>({...r,tick:r.tick==='10'?'11':r.tick}))
  assert.equal(compareEvents(job,rows,later).first.field,'tick')
  const missing=rows.filter(r=>!r.marker.startsWith('birth|1|'))
  assert.equal(compareEvents(job,rows,missing).first.stage,'birth')
})

test('T338 keeps unobserved or undeclared selectors open and rejects malformed references',()=>{
  const {job,rows}=trial()
  const change=(from,to)=>rows.map(r=>({...r,marker:r.marker.replace(from,to)}))
  const unknown=change('string|Turret|0|99','number|0|0|-1')
  const events=compareEvents(job,unknown,unknown)
  assert.equal(events.fire[0].unknown,3)
  const [declared,actual]=events.fire[0].mounts[0].selectors
  assert.equal(declared.calls,0)
  assert.equal(actual.selector,0)
  assert.deepEqual(actual.aliases,[])
  assert(activation({job,events}).filter(x=>x.scope.includes('string Turret')).every(x=>x.state==='unobserved'))
  for(const bad of [
    change('spawn|2|ual0106','spawn|1|ual0106'),change('spawn|99|xel0305','spawn|99|uel0106'),
    change('launch|1|','launch|3|'),change('launch|2|2','launch|2|3'),
    change('birth|2|','birth|1|'),change('bind|2|1|11|true','bind|2|1|11|false'),
    change('muzzle|1|45','muzzle|1|NaN'),change('|45|17|73','|45|Infinity|73'),
    change('health|2|99|82|false|false','health|2|99|82|true|true'),
    rows.filter(r=>!r.marker.startsWith('no-shot|')),
    rows.filter(r=>!r.marker.startsWith('point|2|before|2'))
  ])assert.throws(()=>compareEvents(job,bad,bad))
})
