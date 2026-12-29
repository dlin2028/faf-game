import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { mechanics } from '../tools/differential/coverage.mjs'
import { dockBlocked } from '../tools/differential/dock.mjs'
import { dockSummary } from '../tools/differential/dock-observations.mjs'
import { activation } from '../tools/differential/report.mjs'
import { gradeActor } from '../spec/reference/fixtures/T410/results.mjs'
import { sha256 } from '../tools/files.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const families=['dockPilot','dockVariants','dockProviders','dockClasses','dockRosterA','dockRosterB']
const tasks=families.flatMap(familyCases)
const active=familyCases('dockComplete')
const scheduled=[...active,...familyCases('dockApproach'),...familyCases('dockPower'),...familyCases('dockFundedRest')]
const jobFor=(rider,probe=true)=>generate(tasks.find(r=>r.rider===rider&&r.probe===probe)).job

test('T410 preserves six measured visits, per-actor counts and both script digests',()=>{
  const native=fixture('T410/native'),bindings=fixture('T410/bindings'),stages=fixture('T410/stages')
  const visits=fixture('T410/visits')
  assert.equal(visits.length,6)
  for(const task of tasks.slice(0,12)){
    const {job}=generate(task)
    const receipt=native.find(n=>n.id===job.id)
    assert.equal(job.digest,receipt.scriptSHA256)
    assert.equal(receipt.changedStates,'0')
    assert.equal(receipt.changedChecks,'0')
    const view=visits.find(v=>v.id===job.id.slice(0,-1)+'p')
    const actors=bindings.filter(r=>r.job===job.id)
    assert.deepEqual(actors.map(r=>r.actor),[job.unit,job.rider])
    for(const a of actors){
      const slots=a.actor===job.unit?job.padSlots:job.airSlots
      assert.equal(a.observedSlots,job.probe?slots.join(','):'-')
      assert.equal(+a.poses,job.probe?445:0)
      assert.equal(+a.points,+a.poses*slots.length)
      assert.equal(a.seat,view.selector)
      assert.equal(a.attachTick,view.attachment)
      assert.equal(a.detachTick,view.detach)
    }
    assert.equal(job.berths[0],+view.slot)
    const readings=stages.filter(s=>s.id===view.id)
    assert(readings.length&&readings.every(s=>s.cargo==='0'))
    const first=readings.find(s=>s.riderXYZ_WXYZ.split(' ').slice(0,3).join(' ')===
      s.seatXYZ_Forward.split(' ').slice(0,3).join(' '))
    assert.equal(first.tick,view.firstMatch)
    assert.equal(+first.tick,+view.attachment+1)
  }
})

test('T410 covers every registered docking actor or records the specific blocked order',()=>{
  const registry=fixture('T306/capabilities').filter(u=>mechanics(u).includes('docking'))
  const riders=fixture('T410/riders'),pools=fixture('T410/class-seats')
  const actors=new Set(),seen=new Set()
  assert.equal(registry.length,48)
  assert.deepEqual(dockBlocked.map(r=>r.id),['xsc9011'])
  assert.match(dockBlocked[0].traits,/INVULNERABLE,UNSELECTABLE/)
  assert.throws(()=>generate({...tasks[0],rider:'xsc9011'}))
  assert.deepEqual(families.map(f=>familyCases(f).length),[2,10,12,22,24,24])
  assert.equal(new Set(tasks.map(j=>j.id)).size,tasks.length)
  for(let i=0;i<tasks.length;i+=2){
    const {job:a,script}=generate(tasks[i]),{job:p}=generate(tasks[i+1])
    assert.deepEqual({...a,id:p.id,probe:true,digest:p.digest},p)
    assert.equal(a.probe,false)
    const r=riders.find(r=>r.id===a.rider)
    const pool=pools.find(k=>k.id===a.unit&&k.class===r.class)
    actors.add(a.unit).add(a.rider)
    seen.add(a.unit+'/'+r.class)
    assert.equal(a.berths.join(','),pool.physicalOrder)
    assert.equal(a.berths[0],+r[a.unit])
    assert.equal(a.damage,+r.maxHP<100?10:100)
    assert.equal(script.includes("mark('empty',air,table.getn(plane:GetCargo()))"),a.rider==='uea0203')
    assert.equal(a.layer,a.unit==='urs0202'?'Water':'Land')
    assert.deepEqual(a.airSlots,[0])
    assert.equal(new Set(a.padSlots).size,a.padSlots.length)
  }
  assert.deepEqual([...actors,...dockBlocked.map(r=>r.id)].sort(),registry.map(u=>u.id).sort())
  assert.equal(seen.size,18)
  assert.deepEqual(jobFor('uea0304').padSlots,[0,58,59,60,1,11,39,76])
  assert.deepEqual(jobFor('xsa0103').padSlots,[0,1,8,2,11,3,14,5,17])
})

test('The 900-tick UEL0401 jobs replace only that provider and leave old jobs reproducible',()=>{
  const complete=families.slice(2).flatMap(name=>familyCases(name+'Complete'))
  assert.deepEqual(complete,tasks.slice(12).filter(t=>t.unit!=='uel0401'))
  const long=['dockLongPilot','dockLongRest'].flatMap(familyCases)
  assert.equal(long.length,16)
  assert.deepEqual(active,[...tasks.slice(0,12),...complete,...long])
  const short=tasks.filter(t=>t.unit==='uel0401')
  const [blocked]=fixture('T410/blocked')
  const first=generate(short[0]).job
  assert.equal(first.id,blocked.id)
  assert.equal(first.digest,blocked.scriptSHA256)
  assert.equal(+blocked.retainedThrough,first.cap-1)
  assert(+blocked.afterCapWriterDetach>first.cap)
  assert.equal(blocked.readerDetach,'-')
  assert(!active.some(t=>t.id===blocked.id))
  for(const [i,task] of long.entries()){
    const {job,script}=generate(task)
    const old=generate(short[i]).job
    assert.equal(old.cap,450)
    assert.equal(job.cap,900)
    assert.equal(job.id.replace('-long-','-'),old.id)
    assert.deepEqual({...job,id:old.id,digest:old.digest,cap:old.cap},old)
    assert.equal(script.match(/if not observing then return end/g).length,2)
    assert.match(script,/if tick==899 then break end[\s\S]+observing=false\s+mark\('end'\)/)
  }
})

test('Screened expansions keep the observed slots and signed body, root and seat coordinates distinct',()=>{
  const receipts=fixture('T410/native')
  const contacts=fixture('T410/contact'),visits=fixture('T410/expanded-visits')
  const bindings=fixture('T410/bindings'),ancestors=fixture('T410/ancestors')
  const caps=fixture('T410/cap')
  assert.equal(receipts.length,116)
  assert.equal(receipts.length,scheduled.length)
  assert.deepEqual(caps.map(r=>r.pair),visits.map(r=>r.id.slice(0,-2)))
  for(const cap of caps){
    assert.equal(+cap.writerReachableStates,+cap.through+1)
    assert.equal(+cap.computedChecks,+cap.through/50+1)
    assert.equal(cap.unequalThroughCap,'-')
  }
  assert.equal(receipts.find(r=>r.id==='dock-410-ueb5202-uea0103-p').missing,'400,450')
  for(const r of receipts){
    const {job}=generate(scheduled.find(t=>t.id===r.id))
    assert.equal(job.digest,r.scriptSHA256)
    assert.equal(+r.writerStates,job.cap+1)
    const absent=r.missing==='-'?[]:r.missing.split(',').map(Number)
    assert.equal(+r.writerChecks,job.cap/50+1)
    assert.equal(+r.distinct+absent.length,+r.writerChecks)
    assert.equal(+r.reports,+r.distinct)
    assert(absent.every(t=>t%50===0&&t<=job.cap))
    assert.equal(+r.changedStates+Number(r.changedChecks)+Number(r.wrong),0)
    const actors=bindings.filter(b=>b.job===r.id)
    assert.deepEqual(actors.map(a=>a.actor),[job.unit,job.rider])
    for(const [i,a] of actors.entries()){
      const slots=i===0?job.padSlots:job.airSlots
      assert.equal(a.observedSlots,job.probe?slots.join(','):'-')
      assert.equal(+a.points,job.probe?slots.length*(job.cap-5):0)
      if(!job.probe||tasks.slice(0,12).some(t=>t.id===r.id))continue
      const readings=ancestors.filter(m=>m.id===r.id&&m.actor===a.actor)
      assert.deepEqual(readings.map(m=>+m.slot).sort((a,b)=>a-b),slots.toSorted((a,b)=>a-b))
      assert(readings.every(m=>+m.readings===job.cap-5))
    }
  }
  const c=contacts.find(r=>r.id==='dock-410-ueb5202-uea0203-p')
  const v=visits.find(r=>r.id===c.id)
  assert.equal(c.callback,'Attachpoint01')
  assert.equal(c.firstFollowing,'67')
  assert.equal(c.seatXYZ,'42fe7b7b 418ac542 42be7af2')
  assert.equal(c.bodyXYZ,'42fe7a01 418a47c2 42be7979')
  assert.equal(c.rootXYZ,'42fe7b7b 418ac542 42be7af3')
  assert.equal(v.exactRootTicks,'0')
  assert.equal(v.exactBodyTicks,'0')
})

test('The byte-identical UEB5202 repeat supplies new native reports while preserving the first incomplete recording',()=>{
  const prior=fixture('T410/native'),repeat=fixture('T410/repeat-native')
  for(const task of familyCases('dockReportRepeat')){
    const {job}=generate(task)
    const r=fixture('T410/repeat').find(row=>row.id===task.id)
    assert.equal(r.jobSHA256,sha256(JSON.stringify(job,null,2)+'\n'))
    assert.equal(r.scriptSHA256,job.digest)
    assert.equal(r.priorReplaySHA256,prior.find(x=>x.id===task.id).nativeSHA256)
    assert.equal(r.repeatReplaySHA256,repeat.find(x=>x.id===task.id).nativeSHA256)
    assert.notEqual(r.priorReplaySHA256,r.repeatReplaySHA256)
    assert.equal(r.priorMissing,task.probe?'400,450':'-')
    assert.equal(r.repeatMissing,'-')
    assert.equal(repeat.find(x=>x.id===task.id).reports,'10')
    for(const key of ['States','ComputedChecks','Views','Entries','Events'])assert.equal(r['changed'+key],'0')
  }
})

// Short synthetic streams keep the marker clock independent of the native captures.
function sample(job){
  const {unit,rider,padSlots,probe,cap}=job
  const seat=unit==='uel0401'?'Attachpoint03':'Attachpoint01'
  const maximum={uea0102:295,uea0304:4000,uea0203:700}[rider]
  const rows=[]
  const mark=(t,marker)=>rows.push({tick:String(t),marker})
  mark(5,'spawn|1|'+unit+'|Land|128|16|96')
  mark(5,'spawn|2|'+rider+'|Air|128|30|66')
  if(job.power==='generator')mark(5,'spawn|3|urb1301|Land|48|16|96')
  for(let t=5;t<cap;t++){
    if(t===9)mark(t,'damage|2|'+maximum+'|'+maximum+'|100')
    if(t===10){
      if(rider==='uea0203')mark(t,'empty|2|0')
      mark(t,'load|2|1')
    }
    if(t===11)mark(t,'attach|2|1|'+seat)
    if(t===14)mark(t,'detach|2|1|'+seat)
    const hp=t>=9&&t<13?maximum-100:maximum
    const attached=t>=11&&t<14
    mark(t,['service',2,hp,maximum,t<12?0.9:1,attached,t>=10&&t<15,0,'Air'].join('|'))
    if(job.power)mark(t,'supply|1|250|252|90|90')
    if(!probe)continue
    mark(t,'pose|1|128|16|96|1|0|0|0')
    for(const slot of padSlots)mark(t,'point|1|'+slot+'|128|17|'+(96+slot)+'|0|0|1')
    const z=t>=12&&t<=14?96+job.berths[0]:66
    mark(t,'pose|2|128|17|'+z+'|1|0|0|0')
    mark(t,'point|2|0|128|17|'+z+'|0|0|1')
  }
  mark(cap-1,'end')
  return rows
}
const job={...jobFor('uea0102'),cap:16}
const altered=(rows,t,prefix,marker)=>{
  const index=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
  assert(index>=0)
  return marker?rows.with(index,{tick:String(t),marker}):rows.toSpliced(index,1)
}

test('Callback order, physical slot, repair and subsequent seat pose have distinct clocks',()=>{
  const a=sample(job)
  const ordinary={...job,probe:false}
  assert.equal(commonDifference(job,sample(ordinary),a),null)
  const events=compareEvents(job,a,a)
  assert.equal(events.different,0)
  assert.deepEqual(events.dock.reference.matches,[{slot:3,first:12,last:14,samples:3}])
  assert.deepEqual(events.dock.reference.rootMatches,events.dock.reference.matches)
  const shifted=altered(a,12,'point|2|0|','point|2|0|128|17|99.000007629394531|0|0|1')
  const offset=compareEvents(job,a,shifted).dock.candidate
  assert.deepEqual(offset.matches,events.dock.reference.matches)
  assert.deepEqual(offset.rootMatches,[{slot:3,first:13,last:14,samples:2}])
  const shiftedRoot=a.map(r=>({...r,marker:r.marker.replace('point|2|0|128|17|99|','point|2|0|128|17|99.000007629394531|')}))
  const probes=dockSummary([{job,events:compareEvents(job,a,shiftedRoot)}])
  assert.deepEqual(probes.candidate.noRootMatch,[job.id])
  assert.deepEqual(probes.candidate.noBodyMatch,[])
  assert.deepEqual(events.dock.reference.gains,[[13,195,295]])
  assert.equal(events.dock.reference.last.cargo,0)
  assert.equal(activation({job,events}).find(r=>r.mechanic==='repair').state,'matched')
  const wrong=compareEvents(job,a,altered(a,11,'attach|','attach|2|1|Attachpoint04'))
  assert.equal(wrong.first.field,'selector')
  assert.equal(wrong.first.slot,3)
  assert.equal(wrong.dock.candidate.visits[0].slot,4)
  const missing=altered(a,11,'attach|')
  const changed=compareEvents(job,a,missing)
  assert.equal(changed.alignedStages.attach.referenceOnly,1)
  assert.equal(changed.alignedStages.detach.different,0)
  assert.equal(changed.alignedStages.point.different,0)
  const absent=compareEvents(job,missing,missing)
  assert(activation({job,events:absent}).filter(r=>r.stage==='attach').every(r=>r.state==='unobserved'))
  const base=sample(ordinary)
  const summary=dockSummary([{job:ordinary,events:compareEvents(ordinary,base,altered(base,11,'attach|'))}])
  assert.equal(summary.reference.attached,1)
  assert.equal(summary.candidate.attached,0)
  assert.deepEqual(summary.candidate.missingCallbacks,[ordinary.id])
})

test('Report a wrong world component at its actual parent path and reject dropped observations',()=>{
  const deep={...jobFor('uea0304'),cap:16}
  const a=sample(deep),b=altered(a,12,'point|1|76|','point|1|76|128|17.125|172|0|0|1')
  const events=compareEvents(deep,a,b)
  const diff=events.points['uel0401/76'].first
  assert.equal(diff.tick,12)
  assert.equal(diff.field,'y')
  assert.equal(diff.selector,'Build_Attachpoint')
  assert.deepEqual(diff.path,[0,1,11,39,76])
  assert.throws(()=>compareEvents(deep,a,altered(a,12,'point|1|39|')))
  assert.throws(()=>compareEvents(deep,a,altered(a,13,'service|')))
  assert.throws(()=>compareEvents(deep,a,altered(a,14,'service|','service|2|NaN|4000|1|false|true|0|Air')))
})

test('Do not credit refueling, undocked health gains or a full health reading as a repair',()=>{
  const a=sample(job)
  const free=a.filter(r=>!/^attach\||^detach\|/.test(r.marker)).map(r=>({
    ...r,marker:r.marker.replace('|true|true|0|Air','|false|true|0|Air')
  }))
  const full=a.map(r=>({...r,marker:r.marker.replace('service|2|195|','service|2|295|')}))
  for(const rows of [free,full]){
    const events=compareEvents(job,rows,rows)
    assert.deepEqual(events.dock.reference.gains,[])
    assert.equal(activation({job,events}).find(r=>r.mechanic==='repair').state,'unobserved')
    const changed=compareEvents(job,a,rows)
    assert.equal(activation({job,events:changed}).find(r=>r.mechanic==='repair').state,'different')
  }
  const transport={...jobFor('uea0203'),cap:16}
  const empty=sample(transport)
  assert.equal(compareEvents(transport,empty,empty).dock.reference.riderCargo,0)
  assert.throws(()=>compareEvents(transport,empty,altered(empty,10,'empty|','empty|2|1')))
  assert.throws(()=>compareEvents(transport,altered(empty,10,'empty|'),empty))
})

test('An attached aircraft with full fuel and persistent damage leaves repair and departure open',()=>{
  const carrier={...jobFor('uea0304',false),cap:16}
  const rows=sample(carrier).filter(r=>!r.marker.startsWith('detach|')).map(r=>+r.tick<13?r:
    {...r,marker:r.marker.replace(/^service\|.*/,'service|2|3900|4000|1|true|true|0|Land')})
  const events=compareEvents(carrier,rows,rows)
  const exercises=activation({job:carrier,events})
  assert.equal(exercises.find(r=>r.stage==='attach').state,'matched')
  assert.equal(exercises.find(r=>r.stage==='detach').state,'unobserved')
  assert.equal(exercises.find(r=>r.mechanic==='repair').state,'unobserved')
  const result=dockSummary([{job:carrier,events}]).reference
  assert.equal(result.fueled,1)
  assert.equal(result.repaired,0)
  assert.equal(result.released,0)
  assert.deepEqual(result.missingCallbacks,[carrier.id])
  assert.throws(()=>compareEvents(carrier,rows,[...rows,{tick:'17',marker:'detach|2|1|Attachpoint03'}]))
})

test('A second platform changes the approach while retaining the earlier unobserved jobs',()=>{
  assert.equal(new Set(scheduled.map(t=>t.id)).size,scheduled.length)
  const pairs=familyCases('dockApproach')
  assert.equal(pairs.length,4)
  for(const t of pairs){
    const {job}=generate(t),prior=jobFor(t.rider,t.probe)
    assert.equal(prior.unit,'xsb5202')
    assert.equal(job.unit,'urs0202')
    assert.equal(job.berths[0],10)
    assert.deepEqual([job.x,job.y,job.z],[128,12,192])
    for(const key of ['seed','field','cap','load','damage'])assert.equal(job[key],prior[key])
  }
})

test('URA0302 retains its signed non-identity root through the first unequal attachment',()=>{
  const root=fixture('T410/aircraft-roots').find(r=>r.id==='ura0302')
  assert.equal(root.scaledXYZ_WXYZ,'00000000 00000000 00000000 3f7fffff 33b504f3 00000000 00000000')
  const stages=fixture('T410/root-stages').filter(r=>r.actor==='ura0302')
  const at=tick=>stages.find(r=>+r.tick===tick)
  assert.equal(at(5).measuredXYZ_Forward,'43000000 41d00000 43220000 00000000 b43504f2 3f800000')
  assert.equal(at(92).measuredXYZ_Forward,'43000000 414e787a 433c834c ae927964 baf5227c 3f7fffe3')
  assert.equal(at(92).predictedRestWorldXYZ_WXYZ,'43000000 414e787a 433c834c 3f7ffff9 3a752283 ae355fa8 3211c8f6')
  assert.equal(at(93).measuredXYZ_Forward,at(92).measuredXYZ_Forward)
  assert.equal(at(94).actualBodyXYZ_WXYZ,'43000000 414e3182 433d47fa 3f800000 b5fda7d8 2180196d 25d6e2fe')
  const path=fixture('T410/ancestors').find(r=>r.actor==='ura0302'&&r.slot==='0')
  assert.equal(path.exactXYZFromRest,'445')
  assert.equal(path.exactForwardFromRest,'445')
  const diagnostic=fixture('T410/root-diagnostic')
  assert.deepEqual(diagnostic.map(r=>r.id),familyCases('dockRosterAComplete').map(c=>c.id))
  assert(diagnostic.every(r=>r.live==='1'&&r.events==='1'&&r.pointUnequal==='0'))
  assert.equal(diagnostic.reduce((sum,r)=>sum+Number(r.points),0),28925)
})

test('Held carrier paths use the active local frame from tick 6 while funding determines the observed health steps',()=>{
  const keys=fixture('T410/activation'),intervals=fixture('T410/held-poses')
  assert.equal(keys.length,8)
  for(const key of keys){
    assert.equal(key.frames,'432')
    const [rest,active]=intervals.filter(r=>r.slot===key.slot)
    assert.equal(rest.scaledLocalXYZ_WXYZ,key.scaledRestXYZ_WXYZ)
    assert.equal(rest.lastScriptTick,'5')
    assert.equal(active.firstScriptTick,'6')
    assert.equal(active.readings,'894')
    assert.equal(active.lastScriptTick,'899')
    assert.equal(active.exact,'1')
  }
  const power=fixture('T410/power')
  const visits=fixture('T410/expanded-visits')
  for(const task of familyCases('dockFundedRest').filter(t=>t.probe)){
    const first=visits.find(r=>r.id===task.id.replace('-generator-','-long-'))
    const funded=visits.find(r=>r.id===task.id)
    assert.equal(first.detach,'-')
    assert.equal(first.health.split(',').length,1)
    assert.equal(first.attachment,funded.attachment)
    assert.equal(+funded.detach,+funded.attachment+10)
    const hp=funded.health.split(',').map(step=>Number(step.split('/')[1]))
    assert.deepEqual(hp,[hp[0],hp[0]+50,hp[0]+100])
  }
  for(const arm of ['a','p']){
    const readings=(condition,tick)=>power.find(r=>r.id==='dock-410-uel0401-uea0304-'+condition+'-'+arm&&+r.tick===tick)
    const grid=readings('grid',96),generator=readings('generator',96)
    assert.deepEqual([grid.stored,grid.income,grid.requested],['0','2','90'])
    assert.deepEqual([generator.stored,generator.income,generator.requested],['5000','252','90'])
    assert.deepEqual([97,98].map(t=>readings('generator',t).hp),['3950','4000'])
    assert.equal(readings('generator',105).callback,'detach')
    assert.equal(readings('grid',899).hp,'3900')
  }
})

test('Power controls retain two original spawns and require the correct generator and complete energy history',()=>{
  const pairs=familyCases('dockPower')
  assert.deepEqual(pairs.map(t=>t.power),['grid','grid','generator','generator'])
  assert.throws(()=>generate({...pairs[0],power:'unknown'}))
  const funded=familyCases('dockFundedRest')
  assert.equal(funded.length,14)
  for(const [i,task] of funded.entries()){
    const {job:baseline}=generate(familyCases('dockLongRest')[i])
    const {job,script}=generate(task)
    assert.deepEqual(job,{...baseline,id:baseline.id.replace('-long-','-generator-'),digest:job.digest,power:'generator'})
    assert(script.includes("spawn('urb1301',48,16,96,'Land')"))
  }
  for(const task of pairs){
    const {job:full,script}=generate(task)
    assert.equal(full.cap,900)
    assert.equal(script.includes("spawn('urb1301',48,16,96,'Land')"),task.power==='generator')
    const trial={...full,cap:16}
    const rows=sample(trial)
    const changed=altered(rows,11,'supply|','supply|1|249|252|90|90')
    const result=compareEvents(trial,rows,changed)
    assert.equal(result.first.field,'stored')
    assert.equal(result.first.input.power,trial.power)
    assert.equal(result.dock.reference.supply.attachment.stored,250)
    assert.equal(result.dock.candidate.supply.attachment.stored,249)
    assert.equal(result.dock.reference.supply.firstGain.tick,13)
    assert.equal(result.dock.reference.supply.last.tick,15)
    assert.throws(()=>compareEvents(trial,rows,altered(rows,12,'supply|')))
    const wrong=trial.power==='grid'?rows.toSpliced(2,0,{tick:'5',marker:'spawn|3|urb1301|Land|48|16|96'}):
      altered(rows,5,'spawn|3|')
    assert.throws(()=>compareEvents(trial,wrong,rows))
  }
})

test('Actor grades preserve a failed approach after a successful visit and never erase a different arm',()=>{
  const rows=sample(job)
  function attempt(source,target=source){
    const ordinary={live:true,events:compareEvents(job,source,target),scheduled:{missing:[]}}
    const probe={...ordinary,scheduled:{missing:[400,450]}}
    return {ordinary,probe,pair:{sameLiveBehavior:true}}
  }
  const good=attempt(rows)
  const pending=attempt(rows.filter(r=>!/^attach\||^detach\|/.test(r.marker)))
  const noRelease=attempt(altered(rows,14,'detach|'))
  const wrong=attempt(rows,altered(rows,14,'detach|','detach|2|1|Attachpoint04'))
  const grade=(...attempts)=>gradeActor('uea0102','aircraft',attempts)
  assert.equal(gradeActor('xsc9011','aircraft',[]).state,'blocked')
  assert.equal(grade().state,'untested')
  assert.equal(grade(pending).state,'no-attachment')
  assert.equal(grade(noRelease).state,'attached-only')
  const recovered=grade(pending,good)
  assert.equal(recovered.state,'matched-visit')
  assert.equal(recovered.noAttachment,1)
  assert.equal(recovered.visits,1)
  assert.equal(recovered.missingReports,4)
  assert.equal(grade(good,wrong).state,'different')
  assert.equal(grade({...good,pair:{sameLiveBehavior:false}}).state,'probe-effect')
})

test('The installed roster preserves the two URA0302 failures, blocked order and independent repeat',()=>{
  const rows=fixture('T410/sim-96'),actors=fixture('T410/actors-96')
  const receipts=fixture('T410/paired')
  assert.deepEqual(rows.map(r=>r.id),scheduled.map(t=>t.id))
  for(const r of rows){
    const pair=receipts.find(p=>p.id===r.id.slice(0,-2))
    assert.equal(r.manifestSHA256,r.id.endsWith('-p')?pair.probeSHA256:pair.ordinarySHA256)
  }
  const total=field=>rows.reduce((sum,r)=>sum+Number(r[field]),0)
  assert.equal(total('states'),67616)
  assert.equal(total('stateUnequal'),716)
  assert.equal(total('checks'),1466)
  assert.equal(total('checkUnequal'),16)
  assert.equal(total('reports'),1464)
  assert.equal(total('points'),248185)
  assert.equal(total('pointUnequal'),445)
  assert.deepEqual(rows.filter(r=>r.live==='0').map(r=>[r.id,+r.firstBeat]),[
    ['dock-410-urs0202-ura0302-a',93],['dock-410-urs0202-ura0302-p',93]
  ])
  assert.equal(actors.length,48)
  assert.equal(actors.filter(a=>a.state==='matched-visit').length,45)
  assert.deepEqual(actors.filter(a=>a.state==='different').map(a=>a.id),['ura0302','urs0202'])
  assert.deepEqual(actors.filter(a=>a.state==='blocked').map(a=>a.id),['xsc9011'])
  const repeat=fixture('T410/repeat-96')
  assert.equal(repeat.length,2)
  assert(repeat.every(r=>r.live==='1'&&r.events==='1'&&r.reports==='10'&&r.missing==='-'))
})
