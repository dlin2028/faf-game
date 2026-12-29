import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { engineerRoster } from '../tools/differential/service.mjs'
import { engineerSummary } from '../tools/differential/service-observations.mjs'

const jobs=family=>familyCases(family).map(o=>generate(o).job)
const fixture=name=>table(new URL('../spec/reference/fixtures/T416/'+name+'.tsv',import.meta.url))

test('T416 covers the three T306 commands by registration and preserves T330 inputs',()=>{
  assert.equal(engineerRoster.length,52)
  assert.deepEqual(engineerRoster.filter(r=>!r.land).map(r=>r.actor),['uea0001','uea0003','xea3204'])
  const main=jobs('engineers')
  const union=[...jobs('engineerPilot'),...jobs('engineerRest')]
  assert.equal(main.length,48)
  assert.deepEqual(new Set(union.map(j=>j.id)),new Set(main.map(j=>j.id)))
  for(const prefix of ['ual','uel','url','xsl'])for(const suffix of ['0105','0208','0309']){
    const group=main.filter(j=>j.actor===prefix+suffix)
    assert.deepEqual(group.map(j=>[!!j.clear,j.probe]),[[false,false],[false,true],[true,false],[true,true]])
  }
  assert.deepEqual(main.filter(j=>j.actor==='url0105').map(j=>j.digest),jobs('service').map(j=>j.digest))
  const all=['engineerTiming','engineerVariantsPilot','engineerCommanders','engineerPresetsA',
    'engineerPresetsB','engineerTurrets','engineerIsolated','engineerPower','engineerEarly'].flatMap(jobs).concat(union)
  assert.equal(all.length,148)
  const digests=new Map(fixture('pins').map(r=>[r.id,r.scriptSHA256]))
  assert.equal(digests.size,148)
  for(const j of all)assert.equal(j.digest,digests.get(j.id),j.id)
  assert.equal(new Set(all.map(j=>j.id)).size,148)
  assert.equal(new Set(all.map(j=>j.actor)).size,49)
  assert(all.filter(j=>j.actor.includes('_')).every(j=>j.observeRate))
  assert.deepEqual(jobs('engineerTiming').map(j=>[j.clear,j.resume]),[[20,54],[20,54]])
  assert(jobs('engineerEarly').every(j=>j.clear===18&&j.resume===52))
  for(const option of familyCases('engineerIsolated')){
    const {job,script}=generate(option)
    assert.equal(job.spacing,36)
    assert.equal(job.start,6)
    assert(!job.clear)
    assert.equal(script.match(/24\+36\*i/g).length,3)
  }
  for(const extra of [{actor:'uea0001'},{isolated:true},{pauseAfter:1},{start:5},{idleTicks:1}]){
    assert.throws(()=>generate({...familyCases('engineerPilot')[0],...extra}))
  }
})

test('T416 visits all inherited parent slots once and keeps unresolved emission paths open',()=>{
  const controls=table(new URL('../spec/v2/attachments/controls.tsv',import.meta.url))
  const land=engineerRoster.filter(r=>r.land)
  for(const {base,route,chains,emissions} of land){
    const model=controls.filter(c=>c.key===base)
    assert.deepEqual([...new Set(route)],chains.map(c=>c.slot))
    for(const {slot,path,selector} of chains){
      assert.equal(path.at(-1),slot)
      assert.equal(model.find(c=>+c.slot===slot).selector,selector)
      assert.deepEqual(path.map(n=>+model.find(c=>+c.slot===n).parent),[-1,...path.slice(0,-1)])
      assert.deepEqual(route.filter(n=>path.includes(n)),path)
    }
    assert(emissions.every(s=>route.includes(s)))
  }
  assert.deepEqual(land.filter(r=>r.regular&&!r.emissions.length).map(r=>r.actor),['ual0105','ual0208','ual0309'])
  assert.deepEqual(land.find(r=>r.actor==='xel0209').route,[0,6,8,14])
  assert.deepEqual(land.find(r=>r.actor==='uel0309').route,[0,3,4,5,6,15,14,13])
})

test('T416 power controls preserve the original six placements, actor ID, clock and commands',()=>{
  const presets=[...familyCases('engineerPresetsA'),...familyCases('engineerPresetsB')]
  const powered=familyCases('engineerPower')
  assert(powered.length>=4)
  for(const options of powered){
    const control=presets.find(p=>p.actor===options.actor&&p.probe===options.probe)
    const grid=generate(control)
    const generator=generate(options)
    assert.equal(generator.job.powered,true)
    assert.equal(generator.script.replace("\n    place('urb1301',1,48,96)\n    place('urb1301',1,48,116)",''),grid.script)
    assert.notEqual(generator.job.digest,grid.job.digest)
    assert.throws(()=>generate({...options,idleTicks:32}))
  }
  assert.throws(()=>generate({...familyCases('engineerPilot')[0],powered:true}))
})

test('T416 keeps measured stalls, early completion and unresolved stops distinct',()=>{
  const actors=fixture('actors')
  assert.equal(actors.length,52)
  assert.equal(actors.filter(a=>a.completed.split(',').length===3).length,49)
  const rows=fixture('work')
  const failed=rows.filter(r=>r.stalled==='1')
  assert.equal(failed.length,4)
  for(const r of failed){
    assert.deepEqual([r.op,r.condition,r.army,r.complete],['capture','grid','2','0'])
    const powered=rows.find(p=>p.actor===r.actor&&p.op===r.op&&p.condition==='two-generators')
    assert.deepEqual([powered.restart,powered.interrupted,powered.army,powered.complete],['56','1','1','1'])
  }
  const capture=rows.filter(r=>r.actor==='ual0301_engineer'&&r.op==='capture')
  assert.deepEqual(capture.map(r=>[r.clear,r.reissued,r.interrupted]),[['18','1','1'],['20','0','0']])
  const cloak=actors.find(a=>a.actor==='url0301_cloak')
  assert.equal(cloak.interrupted,'-')
  assert.equal(cloak.stoppedAndResumed,'repair,reclaim,capture')
})

test('T416 diagnostic corrections retain the installed point differences',()=>{
  const baseline=fixture('sim-96')
  assert(baseline.every(r=>r.live==='1'&&r.neutral==='1'))
  assert.deepEqual(baseline.filter(r=>r.missing!=='-').map(r=>r.id),['service-416-uel0208-resume-a'])
  const sum=(rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)
  for(const [name,n,diff] of [['open',96924,10918],['arm',39006,3546]]){
    const after=fixture(name)
    const before=baseline.filter(r=>after.some(p=>p.id===r.id))
    assert.equal(sum(before,'pointDiff'),diff)
    assert.equal(sum(before,'points'),n)
    assert.equal(sum(after,'points'),n)
    assert(after.every(r=>r.live==='1'&&r.neutral==='1'&&r.eventDiff==='0'))
  }
})

// Short independent marker streams exercise the comparator without a native installation.
const job={...jobs('engineers').find(j=>j.actor==='uel0105'&&j.clear&&j.probe),start:7,clear:11,resume:16,cap:26}
function sample({idle=false,late=false,skip=false,automatic=false,owner=1}={}){
  const rows=[]
  let t=5
  const push=(...args)=>rows.push({tick:String(t),marker:args.join('|')})
  const lanes=[1,2,3]
  for(const i of lanes)push('spawn',i,job.actor,1,96,16,56+20*i)
  for(const i of lanes)push('spawn',i+3,job.target,i===3?2:1,100,16,56+20*i)
  push('damage',4,300)
  push('space',150,500)
  for(;t<25;t++){
    if(t===7||t===16)for(const i of lanes){
      if(t===16&&i===1&&skip)push('skip',i,i)
      else push('order',i,i,i+3)
    }
    if(t===11)for(const i of lanes)push('clear',i,i)
    const done=t>=21,active=t>=8&&t<11||t>=17&&!done
    const hp=t<(late?11:9)?300:t<18?350:done?600:500
    if([5,15,17,24].includes(t)){
      push('site',4,1,1,hp)
      push('site',done?-1:5,2,done?-1:1,done?-1:600)
      push('site',done?7:6,3,done?owner:2,600)
    }
    push('eco',500,1000,1,2,0,0)
    for(const i of lanes){
      const auto=automatic&&(i===2&&t<8||t===12)
      const work=active&&!(i===1&&idle)
      const h=i===1?hp:done?-1:i===3?600:t<9?600:t<18?500:400
      push('work',i,i,auto?4:work?i+3:-1,auto||work&&i===1,work&&i===2,work&&i===3,
        work?(t<11?t-8:t-17)/4:0,h,h<0?-1:0,h<0?-1:i===3?2:1)
      push('pose',i,96,16,56+20*i,1,0,0,0)
      for(const s of job.route)push('point',i,s,96,17,56+20*i,0,0,1)
    }
  }
  push('end')
  return rows
}

test('T416 requires active progress, completion and a real restart on each lane',()=>{
  const rows=sample()
  const facts=opts=>{
    const ref=sample(opts)
    const events=compareEvents(job,ref,ref)
    return {lanes:events.engineer.reference.lanes,items:activation({job,events})}
  }
  assert(facts().lanes.every(l=>l.outcome.complete&&l.interrupted))
  const idle=facts({idle:true})
  assert.equal(idle.items.find(x=>x.mechanic==='repair').state,'unobserved')
  const [late]=facts({late:true}).lanes
  assert.deepEqual([late.before,late.atClear,late.firstProgress,late.interrupted],[false,true,18,false])
  assert.equal(facts({skip:true}).lanes[0].interrupted,false)
  const wrong=sample({owner:2})
  const events=compareEvents(job,rows,wrong)
  assert.equal(events.first.field,'army')
  assert.equal(events.engineer.candidate.lanes[2].outcome.complete,false)
  assert.equal(activation({job,events}).find(x=>x.mechanic==='capture').state,'different')
})

test('T416 records automatic work against the actual focused site without granting idle intervals',()=>{
  const rows=sample({automatic:true})
  const {reference}=compareEvents(job,rows,rows).engineer
  assert.deepEqual(reference.extra[0],{entity:'2',operation:'repair',focus:'4',reason:'pre-order',
    first:5,last:7,initialHP:300,finalHP:300})
  assert(reference.extra.some(s=>s.reason==='gap'&&s.entity==='3'&&s.initialHP===350))
  assert(reference.lanes.every(l=>!l.idle&&!l.interrupted))
})

test('T416 excludes pre-existing focus, automatic gap repairs and work after a skipped order',()=>{
  const rows=sample({skip:true}).map(r=>{
    if(!r.marker.startsWith('work|1|'))return r
    const t=+r.tick
    if(t===6||t===7)return {...r,marker:'work|1|1|4|true|false|false|0.5|300|0|1'}
    if(t===12)return {...r,marker:'work|1|1|4|true|false|false|0.65|390|0|1'}
    return r
  })
  const events=compareEvents(job,rows,rows)
  const {lanes,extra}=events.engineer.reference
  assert.deepEqual([lanes[0].continuing,lanes[0].progressTicks,lanes[0].reissued],[true,0,false])
  assert.deepEqual(extra.map(s=>s.reason),['pre-order','gap','skipped'])
  assert.equal(activation({job,events}).find(x=>x.mechanic==='repair').state,'unobserved')
})

test('T416 distinguishes sustained active capture with no restart progress from a skipped or completed order',()=>{
  const rows=sample().map(r=>{
    if(+r.tick<=16)return r
    if(r.marker.startsWith('work|3|'))return {...r,marker:'work|3|3|6|false|false|true|0|600|0|2'}
    if(r.marker.startsWith('site|7|'))return {...r,marker:'site|6|3|2|600'}
    return r
  })
  const events=compareEvents(job,rows,rows)
  const {lanes,power}=events.engineer.reference
  assert.deepEqual(power.map(s=>s.tick),[5,7,11,16,24])
  assert.deepEqual(lanes.map(l=>l.stalled),[false,false,true])
  assert.deepEqual([lanes[2].interrupted,lanes[2].finalProgress,lanes[2].outcome.complete],[false,0,false])
  assert.equal(activation({job,events}).find(x=>x.mechanic==='capture').state,'unobserved')
  const index=rows.findIndex(r=>r.tick==='16'&&r.marker==='order|3|3|6')
  const skipped=rows.with(index,{tick:'16',marker:'skip|3|3'})
  assert.equal(compareEvents(job,skipped,skipped).engineer.reference.lanes[2].stalled,false)
})

test('T416 shared progress on first focus or during a service stop cannot prove strict interruption',()=>{
  const rows=sample().map(r=>{
    if(!r.marker.startsWith('work|3|'))return r
    const field={7:'0.30',8:'0.35',12:'0.75'}[r.tick]
    return !field?r:{...r,marker:r.marker.split('|').with(7,field).join('|')}
  })
  const lane=compareEvents(job,rows,rows).engineer.reference.lanes[2]
  assert.equal(lane.firstProgress,10)
  assert.deepEqual([lane.stopped,lane.unfocusedTicks,lane.idle,lane.interrupted],[true,1,false,false])
  assert.equal(lane.stoppedAndResumed,true)
  assert.equal(lane.outcome.complete,true)
})

test('T416 identifies the exact parent chain, body, signed component and command at a point difference',()=>{
  const ref=sample()
  const i=ref.findIndex(r=>r.tick==='9'&&r.marker.startsWith('point|1|12|'))
  const candidate=ref.with(i,{tick:'9',marker:ref[i].marker.replace(/0\|1$/,'-0|1')})
  const events=compareEvents(job,ref,candidate)
  const {tick,field,input,selector,path}=events.first
  assert.deepEqual([tick,field,input.focus,selector,path],[9,'forwardY','4','Turret_Muzzle',job.route])
  assert.deepEqual(input.body,[96,16,76,1,0,0,0])
  assert.equal(events.points['uel0105/12'].different,1)
  assert.throws(()=>compareEvents(job,ref,ref.toSpliced(i,1)))
})

test('T416 requires paired live agreement and counts actor operations separately from point differences',()=>{
  const ref=sample()
  const common=ref.filter(r=>!/^(eco|work|pose|point)\|/.test(r.marker))
  const ordinary={...job,probe:false,id:'service-test-a'}
  const a={job:ordinary,live:true,scheduled:{missing:[400]},events:compareEvents(ordinary,common,common)}
  const p={job,live:true,scheduled:{missing:[]},events:compareEvents(job,ref,ref)}
  const pair={ordinary:a.job.id,probe:job.id,sameLiveBehavior:true}
  const score=(jobs,pair)=>engineerSummary(jobs,[pair]).actors.find(r=>r.actor===job.actor)
  const actor=score([a,p],pair)
  assert.deepEqual(actor.completed,['repair','reclaim','capture'])
  assert.deepEqual(actor.completed,actor.interrupted)
  assert.equal(actor.missingReports,1)
  assert.equal(score([p],pair).missingArm,1)
  assert.equal(score([a,p],{...pair,sameLiveBehavior:false}).probeEffects,1)
  assert.equal(score([a,{...p,live:false}],pair).completed.length,0)
  const i=ref.findIndex(r=>r.marker.startsWith('point|'))
  const candidate=ref.with(i,{tick:ref[i].tick,marker:ref[i].marker.replace(/0\|1$/,'-0|1')})
  const mismatch=score([a,{...p,events:compareEvents(job,ref,candidate)}],pair)
  assert.equal(mismatch.status,'marker-difference')
  assert.equal(mismatch.pointDifferences,1)
  assert.deepEqual(mismatch.completed,actor.completed)
})
