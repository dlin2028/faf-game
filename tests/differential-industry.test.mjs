import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { checkLayerPaths } from '../tools/differential/candidate.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { planIndustry, screenIndustry } from '../tools/differential/industry-plan.mjs'
import { reduceIndustry } from '../tools/differential/industry.mjs'
import { activation } from '../tools/differential/report.mjs'

const all=familyCases('industry')
const pilot=familyCases('industryPilot')
const jobs=all.map(o=>generate(o).job)

test('T385 confines new clocks to positively observed industrial owners and current models',()=>{
  const added = table(new URL('../spec/reference/fixtures/T388/generated.tsv',import.meta.url))
    .filter(r=>r.file.endsWith('uab3102_aopen.sca') || r.file.endsWith('urb3202_aupgrade.sca'))
    .map(r=>[r.file,+r.bytes,r.sha256])
  assert.equal(added.length,2)
  const models = new Set(added.map(([p])=>'content'+p.replace(/_a(open|upgrade)\.sca$/,'_lod0.scm')))
  const beach = jobs.filter(j=>j.field==='beach').map(job=>({job}))
  checkLayerPaths(added,models,beach)
  for(const row of added) {
    const owner = row[0].split('/')[2]
    const active = beach.filter(({job})=>job.sites.some(s=>s.source===owner))
    assert.equal(active.length,2)
    checkLayerPaths([row],models,active)
    assert.throws(()=>checkLayerPaths([row],new Set(),active))
    assert.throws(()=>checkLayerPaths(added,models,active))
    assert.throws(()=>checkLayerPaths([row],models,beach.filter(j=>!active.includes(j))))
    assert.throws(()=>checkLayerPaths([[row[0],row[1]+1,row[2]]],models,active))
    assert.throws(()=>checkLayerPaths([[row[0],row[1],'0'.repeat(64)]],models,active))
  }
  assert.throws(()=>checkLayerPaths(added,models,[]))
  assert.throws(()=>checkLayerPaths(added,models,[...beach,generate(familyCases('sink')[0])]))
})

test('T376 maps 154 decisions to 32 distinct production and 32 upgrade routes plus a held control',()=>{
  const {decisions}=planIndustry()
  assert.equal(decisions.length,154)
  const capabilities=table(new URL('../spec/reference/fixtures/T306/capabilities.tsv',import.meta.url))
  const edges=table(new URL('../spec/reference/fixtures/T306/build-options.tsv',import.meta.url))
  const expected=capabilities.flatMap(r=>[...(r.factory==='1'?[r.id+'/factory']:[]),
    ...(r.upgradeTo!=='-'?[r.id+'/upgrade']:[])])
  assert.deepEqual(decisions.map(r=>r.id+'/'+r.mechanic).sort(),expected.sort())
  const selected=jobs.filter(j=>!j.probe&&j.batch!=='held')
  for(const mechanic of ['factory','upgrade']){
    const rows=decisions.filter(r=>r.mechanic===mechanic)
    assert.equal(rows.filter(r=>r.state==='matched').length,1)
    const sites=selected.flatMap(j=>j.sites.filter(s=>s.mechanic===mechanic))
    assert.equal(new Set(sites.map(s=>s.source)).size,32)
    assert(sites.every(s=>edges.some(r=>r.evidence==='T05'&&r.id===s.source&&r.buildId===s.target)))
    assert(sites.every(s=>rows.some(r=>r.id===s.source && r.state==='untested')))
  }
  assert.deepEqual(pilot.map(r=>r.batch),['flat-1','flat-1','beach-1','beach-1','held','held'])
  assert.deepEqual([...pilot,...familyCases('industryRest')].map(r=>r.id).sort(),all.map(r=>r.id).sort())
  assert.deepEqual(selected[0].sites.map(s=>[s.source,s.target]),[
    ['ueb0304','uel0301'],['urb0304','url0301'],['uab1103','uab1202'],['uab3101','uab3201']])
  assert(jobs.every(j=>Object.keys(j.slots).length===8))
  assert.deepEqual(jobs.at(-1).orders,jobs[0].orders.slice(0,-2))
  assert.equal(sha256(jobs.map(j=>j.digest).join('\n')),'cac9727e5d988e546c676a8c21f64e60bb9aee500c5199537eab805e0e9cf8ad')
  assert.throws(()=>generate({...all[0],field:'beach'}))
  assert.throws(()=>generate({...all[0],batch:'missing'}))
})

test('A changed build ancestor counts once, and a group witness or death action cannot promote an upgrade',()=>{
  const units=Array.from({length:675},(_,i)=>({id:String(i),structuralGroups:[]}))
  const id='1'
  const consumer={id,operation:'build-anchor',routes:[{first:'root'}]}
  const action={id,path:'/units/a/a_aupgrade.sca',pathRead:'-',read:'T246',group:'7',differing:1}
  const text=screenIndustry({units,operations:[{id,mechanic:'upgrade',state:'untested'}],
    consumers:[consumer,consumer,{...consumer,operation:'damage-effects',routes:[{first:'other'}]}],
    actions:[action,{...action,path:'/a_adeath.sca',pathRead:'T1',group:'8'},{...action,pathRead:'T2',group:'9'}]})
  assert.deepEqual(text.split('\n')[1].split('\t'),['1','upgrade','untested','1','0','9','7,9','9'])
})

test('The screened sim-93 pilot keeps normal census matches separate from the state-5 failures',()=>{
  const rows=table(new URL('../spec/reference/fixtures/T376/pilot.tsv',import.meta.url))
  assert.deepEqual(rows.map(r=>[r.job,r.script]),pilot.map(o=>[o.id,generate(o).job.digest]))
  const totals=keys=>keys.map(k=>rows.reduce((n,r)=>n+Number(r[k]),0))
  assert.deepEqual(totals(['states','checks','entries','live','ordered','strict']),[7206,150,250650,2,3,0])
  assert.deepEqual(totals(['differentStates','differentChecks','differentEntries','native','missing']),[5584,112,15268,112,0])
  assert.deepEqual(rows.map(r=>+r.differentEvents),[0,21242,0,5071,0,21673])
  for(const r of rows.filter(r=>r.live==='0'))assert.deepEqual([r.firstLive,r.firstEntry],['5','5ff00000'])
})

test('T378 retains the original lane and order times when reducing and restoring the horizon',()=>{
  const short=familyCases('industrySingle').map(o=>generate(o).job)
  assert.equal(short.length,8)
  const long=[]
  for(const [i,job] of short.entries()){
    const site=Math.floor(i/2)
    assert.equal(job.cap,100)
    assert.deepEqual(job.sites,[jobs[0].sites[site]])
    assert.deepEqual(Object.keys(job.slots),[job.only,job.sites[0].target])
    const expected=jobs[0].orders.filter(([,n])=>n===site+1).map(([t,,op])=>[t,1,op])
    assert.deepEqual(job.orders,expected)
    const options=reduceIndustry({job},job.only)
    assert.deepEqual(options,reduceIndustry({job:jobs[0]},job.only))
    const full=generate(options[+job.probe]).job
    assert.equal(full.cap,1400)
    assert.deepEqual(full.sites,job.sites)
    assert.deepEqual(full.orders,expected)
    long.push(full)
  }
  const hash=list=>sha256(list.map(j=>j.digest).join('\n'))
  assert.equal(hash(short),'0de4404cf31d01c2b98074c58cc7cc0880f2ec63b220b237cdcfc2352d0a9bc7')
  assert.equal(hash(long),'5a22e96f890a256ad9c6df1a3861c862d5b7e1e477796ed41c1aed4a12545af4')
  assert.throws(()=>reduceIndustry({job:jobs[0]},'uel0301'))
  assert.throws(()=>reduceIndustry({job:{...jobs[0],cap:100}},'ueb0304'))
  assert.throws(()=>reduceIndustry({job:{...jobs[0],digest:'fake'}},'ueb0304'))
})

// Compressed synthetic timelines with a cancellation, distinct retry and release.
const scenario=(probe=true,held=false)=>{
  const real=jobs.find(j=>j.batch===(held?'held':'flat-1') && j.probe===probe)
  const job={...real,cap:104,slots:Object.fromEntries(Object.keys(real.slots).map(k=>[k,2]))}
  const rows=[]
  const add=(t,...v)=>rows.push({tick:String(t),marker:v.join('|')})
  for(const [i,s] of job.sites.entries())add(5,'spawn',i+1,s.source,1,s.x,16,104)
  for(let t=5;t<=102;t++){
    if(t===5||t%20===0)add(t,'grant',1000,t===5?1000000:0)
    const live=[]
    function census(id,key,f,building,paused,focus,parent){
      live.push(id)
      add(t,'census',id,key,f,building,paused,focus,parent)
    }
    for(const [i,s] of job.sites.entries()){
      const actor=i+1, retry=i===3&&!held
      const product=retry&&t>76?10:5+i
      const present=t>=13 && !(retry&&t>45&&t<=76)
      const paused=i>0 && t>=31 && (t<=45 || s.role==='held')
      const done=t>=95 && !paused
      if(!done || i<2)census(actor,s.source,1,false,paused,present&&!done?product:-1,actor)
      if(present)census(product,s.target,done?1:paused?0.3:(retry&&t>76?t-76:t)/100,
        !done,false,-1,i<2&&!done?actor:product)
    }
    add(t,'frame',live.length)
    if(probe && (t===5 || t>=10&&t<=90 || t===95 || t===100 || t===102)){
      add(t,'bank',1000,1000000,0,0,0,0)
      for(const id of live){
        add(t,'pose',id,0,1,0,1,0,0,0)
        add(t,'work',id,20,0,false,false)
        add(t,'clock',id,id===4&&t===77?'unavailable':'absent',-1,-1,-1,-1)
        for(const slot of [0,1])add(t,'point',id,slot,0,1,0,0,0,1)
      }
    }
    for(const [tick,n,op] of job.orders)if(t===tick)add(t,'order',n,n,op,job.sites[n-1].target,true)
  }
  add(103,'end')
  return {job,rows}
}

function change(rows,tick,from,to){
  const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(from))
  assert(i>=0)
  return rows.with(i,{...rows[i],marker:rows[i].marker.replace(from,to)})
}

test('Completion, retry, production release and a deliberately held upgrade have separate evidence',()=>{
  const {job,rows}=scenario()
  const ordinary=scenario(false)
  assert.equal(commonDifference(job,ordinary.rows,rows),null)
  const events=compareEvents(job,rows,rows)
  assert.equal(events.different,0)
  const sites=events.industry.sites.map(s=>s.reference)
  assert(sites.every(s=>s.finished))
  assert.deepEqual(sites.map(s=>s.interrupted),[false,true,true,true])
  assert.deepEqual([sites[3].products,sites[3].heldSamples,sites[3].resumed,sites[3].complete],[['8','10'],15,77,95])
  assert.deepEqual(events.industry.reference.clocks['4'].unavailable,[77])
  const held=scenario(false,true)
  const blocked=compareEvents(held.job,held.rows,held.rows)
  const fourth=blocked.industry.sites[3].reference
  assert.deepEqual([fourth.result,fourth.finished,fourth.interrupted],['held',false,true])
  assert.deepEqual(activation({job:held.job,events:blocked}).filter(r=>r.id==='uab3101')
    .map(r=>[r.mechanic,r.state]),[['upgrade','unobserved'],['interruption','matched']])
})

test('Unequal pause, release and point values retain site, entity, order and field',()=>{
  const {job,rows}=scenario()
  const altered=change(rows,36,'census|7|uab1202|0.3|','census|7|uab1202|0.4|')
  const events=compareEvents(job,rows,altered)
  assert.equal(events.industry.sites[2].candidate.interrupted,false)
  assert.deepEqual(events.industry.sites.map(s=>s.counts.different),[0,0,1,0])
  assert.deepEqual([events.first.field,events.first.input.x,events.first.input.order],['fraction',148,[30,3,'pause']])
  const unreleased=change(rows,102,'census|5|uel0301|1|false|false|-1|5','census|5|uel0301|1|false|false|-1|1')
  assert(!compareEvents(job,rows,unreleased).industry.sites[0].candidate.finished)
  const delta=compareEvents(job,rows,change(rows,90,'point|10|1|0|1','point|10|1|0|2')).first
  assert.deepEqual([delta.id,delta.entity,delta.input.role,delta.slot,delta.field],['uab3201','10','retry',1,'y'])
})

test('Missing stages and malformed controls fail reference validation while candidate failures remain visible',()=>{
  const {job,rows}=scenario()
  const bad=[
    change(rows,76,'order|4|4|upgrade','order|4|4|clear'),
    change(rows,77,'clock|4|unavailable|-1','clock|4|unavailable|0'),
    change(rows,13,'census|5|uel0301','census|5|wrong'),
    change(rows,13,'frame|8','frame|7'),
    rows.filter(r=>!(r.tick==='95'&&r.marker.startsWith('point|5|1|'))),
  ]
  for(const invalid of bad){
    assert.throws(()=>compareEvents(job,invalid,invalid))
    const events=compareEvents(job,rows,invalid)
    assert(events.industry.invalid && events.first)
  }
})

test('An unsuccessful order or detached product does not identify completed work',()=>{
  const {job,rows}=scenario(false)
  const blocked=[]
  for(const {tick,marker} of rows){
    if(marker.startsWith('census|5|'))continue
    let m=marker
    if(+tick>=13 && marker.startsWith('frame|'))m='frame|'+(Number(marker.slice(6))-1)
    if(marker.startsWith('census|1|'))m=m.replace('|5|1','|-1|1')
    if(marker.startsWith('order|1|'))m=m.replace('|true','|false')
    blocked.push({tick,marker:m})
  }
  const events=compareEvents(job,blocked,blocked)
  assert.equal(events.industry.sites[0].reference.result,'blocked')
  assert.equal(activation({job,events}).find(a=>a.id==='ueb0304').state,'unobserved')
  const unlinked=rows.map(({tick,marker})=>({tick,marker:marker.startsWith('census|1|')?
    marker.replace('|5|1','|-1|1'):marker.startsWith('census|5|')?marker.replace('|-1|1','|-1|5'):marker}))
  const missing=compareEvents(job,rows,unlinked)
  assert.equal(missing.industry.sites[0].candidate.result,'unlinked')
  assert(missing.industry.sites.slice(1).every(s=>s.counts.different===0))
})
