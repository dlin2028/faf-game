import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { scoutLimit } from './water.mjs'
import { sha256 } from '../files.mjs'
import { generate, lines, table, writeCases } from './cases.mjs'

const rows=file=>table(new URL('../../spec/'+file+'.tsv',import.meta.url))
const naval=new Set(rows('reference/fixtures/T306/capabilities')
  .filter(u=>u.naval==='1' && u.motion!=='RULEUMT_None').map(u=>u.id))
const declared=rows('v2/attachments/actions').filter(t=>naval.has(t.id))
const moving=new Set(rows('v2/attachments/channels')
  .filter(t=>t.slot==='0' && t.reference==='moving').map(t=>t.group))
const role=(t,name)=>t.roles.split(',').includes('Display.'+name+'AnimationDeath.Animation')
const waterOnly=new Set(declared.filter(t=>role(t,'Water')).map(t=>t.id))
const scope=t=>role(t,'Water')?'water':role(t,'Land')?'land':!role(t,'')?'other':
  waterOnly.has(t.id)?'fallback':'water'
const identity=(t,path)=>[t.id,t.group,path].join('|')

export function feedback(dir) {
  const read=file=>JSON.parse(readFileSync(join(dir,file)))
  return {coverage:read('coverage.json'),report:read('report.json'),
    actions:lines(join(dir,'actions.jsonl')).map(s=>JSON.parse(s))}
}

function evidence(inputs) {
  const pin=inputs[0]?.coverage.pin
  assert.match(pin,/^[0-9a-f]{64}$/)
  const trials=new Map(), pairs=[], paths=new Map(), seen=new Set()
  const completed=new Set(),conflicts=[]
  for(const {coverage,actions,report} of inputs) {
    assert(coverage.pin===pin && coverage.ids===675 && coverage.actions.entries===actions.length)
    const sea=actions.filter(t=>naval.has(t.id))
    const records=new Map(sea.map(t=>[identity(t,t.path),t]))
    assert.equal(records.size,sea.length)
    assert.equal(records.size,declared.length)
    for(const t of declared) {
      const key=identity(t,t.clip),a=records.get(key)
      assert(a,'missing action '+key)
      const root=a.groups.find(g=>g.slot===0)?.comparison ?? null
      const staticInfo={group:t.group,path:t.clip,provider:t.provider,scope:scope(t),timing:a.timing,
        differing:a.differing,root,moving:moving.has(t.group)}
      if(paths.has(key))assert.deepEqual(paths.get(key).staticInfo,staticInfo)
      else paths.set(key,{id:t.id,staticInfo,reference:[],candidate:[],paired:[]})
    }
    const local=new Set()
    for(const trial of report.trials) {
      const {job}=trial
      assert(trial.candidate===pin && trial.overlay===null,'provider changed')
      assert(!seen.has(job.id),'duplicate trial '+job.id)
      seen.add(job.id)
      if(job.kind!=='sink' || !job.water || job.subject!=='ship')continue
      assert.deepEqual(generate(job).job,job)
      const hits={reference:[],candidate:[]}
      for(const [key,a] of records) {
        if(a.id!==job.unit)continue
        const path=paths.get(key)
        for(const side of ['reference','candidate']) {
          const provider=side==='reference' || a.timing==='retained'?path.staticInfo.provider:'content'
          const opened=trial.reads[side].filter(r=>r.path===a.path && +r.reads>0)
          if(!opened.length)continue
          const indexed=a[side+'Reads'].includes(job.id)
          // Check unexpected opens before filtering the trace to credited paths.
          for(const r of opened) {
            if(indexed && r.provider===provider)continue
            conflicts.push({job:job.id,side,path:r.path,provider:r.provider,
              reason:!indexed?'unindexed-read':'wrong-provider'})
            if(path.staticInfo.scope!=='other')hits[side].push(null)
          }
          if(!indexed || !opened.some(r=>r.provider===provider))continue
          path[side].push(job.id)
          if(path.staticInfo.scope!=='other')hits[side].push(key)
        }
      }
      trials.set(job.id,{...trial,hits})
      local.add(job.id)
    }
    for(const p of report.pairs) {
      if(!local.has(p.ordinary) || !local.has(p.probe))continue
      assert(!completed.has(p.ordinary) && !completed.has(p.probe),'reused ship partner')
      completed.add(p.ordinary)
      completed.add(p.probe)
      const a=trials.get(p.ordinary), b=trials.get(p.probe)
      assert(a.job.probe===false && b.job.probe===true)
      assert.deepEqual(generate({...a.job,id:p.probe,probe:true}).job,b.job)
      const reads=[a.hits.reference,a.hits.candidate,b.hits.reference,b.hits.candidate]
      const key=reads[0][0]
      const isolated=key!=null && p.sameLiveBehavior && b.events.callbacks.SeabedWatcher?.rows>0 &&
        reads.every(hit=>hit.length===1 && hit[0]===key)
      if(isolated)paths.get(key).paired.push(p.ordinary)
      pairs.push({ordinary:p.ordinary,probe:p.probe,group:isolated?paths.get(key).staticInfo.group:null,
        sameLiveBehavior:p.sameLiveBehavior,confirmed:p.confirmedDivergence,
        referenceGone:a.events.water.gone,firstLive:a.first,firstOrdinary:a.events.first,firstProbe:b.events.first})
    }
  }
  const incomplete=[...trials.keys()].filter(id=>!completed.has(id)).sort()
  return {pin,pairs,trials,completed,conflicts,incomplete,byUnit:Map.groupBy([...paths.values()],a=>a.id)}
}

export function planVariants(inputs,{seed=395,offset=0,batches=2,scouts=3}={}) {
  assert(Number.isInteger(seed) && seed>=0 && seed<=0xffffffff && seed!==3840,'invalid variant seed')
  assert(Number.isInteger(offset) && offset>=0 && offset<naval.size)
  assert(Number.isInteger(batches) && batches>=1 && batches<=naval.size)
  assert(Number.isInteger(scouts) && scouts>=1 && scouts<=scoutLimit,'invalid scout limit')
  const counts=Array.from({length:scouts},(_,i)=>i+1)
  const {pin,pairs,trials,completed,conflicts,incomplete,byUnit}=evidence(inputs)
  const decisions=[...naval].map(unit=>{
    const actions=(byUnit.get(unit)??[]).map(({staticInfo,reference,candidate,paired})=>({
      ...staticInfo,reference,candidate,paired,
      state:paired.length?'paired-read':reference.length||candidate.length?'partial':'unobserved'
    }))
    const water=actions.filter(t=>t.scope==='water')
    const pending=water.filter(t=>!t.paired.length)
    const tried=new Set([...trials.values()].filter(t=>completed.has(t.job.id) && t.job.unit===unit).map(t=>t.job.prelude))
    const prelude=counts.find(n=>!tried.has(n))
    const priority=Math.min(...pending.map(t=>t.group==='272'?0:t.group==='345'?1:t.group==='344'?2:
      t.moving && t.root?3:t.differing || t.timing==='missing'?4:5))
    const state=!water.length?'no-water-declaration':!pending.length?'no-pending':!prelude?'exhausted':'eligible'
    return {unit,actions,state,priority:pending.length?priority:null,prelude,tie:sha256(seed+'/'+unit)}
  })
  const ranked=decisions.filter(d=>d.state==='eligible')
    .sort((a,b)=>a.priority-b.priority || (a.tie<b.tie?-1:1))
  ranked.forEach((d,i)=>{d.offset=i})
  const cases=ranked.slice(offset,offset+batches).flatMap(d=>{
    d.state='scheduled'
    const {unit,prelude}=d
    const base='water395-'+seed+'-'+prelude+'-'+unit
    let name=base, retry=0
    while(trials.has(name+'-a') || trials.has(name+'-p'))name=base+'-r'+(++retry)
    return [false,true].map(probe=>({
      id:name+'-'+(probe?'p':'a'),
      kind:'sink',water:true,unit,seed,field:'beach',prelude,probe
    }))
  })
  const actions=decisions.flatMap(d=>d.actions), water=actions.filter(t=>t.scope==='water')
  const pending=water.filter(t=>!t.paired.length)
  const totals={naval:naval.size,actions:actions.length,water:water.length,paired:water.length-pending.length,
    pending:pending.length,movingRootGaps:pending.filter(t=>t.moving && t.root).length,
    eligible:ranked.length,scheduled:cases.length/2}
  return {cases,selection:{pin,seed,offset,batches,scouts,totals,decisions,pairs,incomplete,conflicts}}
}

if(import.meta.main) {
  const {values}=parseArgs({options:{feedback:{type:'string',multiple:true},out:{type:'string'},
    seed:{type:'string'},scouts:{type:'string'},offset:{type:'string'},batches:{type:'string'}}})
  assert(values.feedback && values.out,'supply --feedback BATCH [--feedback MORE] --out NEW')
  const number=key=>{
    if(values[key]===undefined)return
    assert(/^\d+$/.test(values[key]),'integer required for --'+key)
    return Number(values[key])
  }
  const {cases,selection}=planVariants(values.feedback.map(feedback),
    {seed:number('seed'),scouts:number('scouts'),offset:number('offset'),batches:number('batches')})
  if(cases.length)writeCases(values.out,cases)
  else mkdirSync(values.out)
  writeFileSync(join(values.out,'selection.json'),JSON.stringify(selection,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({...selection.totals,jobs:cases.map(t=>t.id)}))
}
