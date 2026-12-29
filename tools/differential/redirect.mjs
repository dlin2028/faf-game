import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { clip } from '../../spec/v2/evaluate.mjs'
import { writeSCA } from '../../generators/model/format.mjs'
import { checkedFile, freshDirectory, sha256 } from '../files.mjs'
import { table } from './cases.mjs'
import { runBatch } from './candidate.mjs'
import { loadCases } from './plan.mjs'

const action='/units/urs0303/urs0303_asink03.sca'
const oldPin='582f636320a8602f167ff04eab0e9fc8d6c22df693eb7b9812616d288452cc43'
const newPin='11ad6b7d3195376b96e8df9df9105c69948137112f562fefd199dc2abc804524'
const observedPin='1a650085995d4bb86c1e196de06210e914b287621130fce92d77d9dac9cc7964'
const observed=[0,3,4,5,8,9,15,31,33]

// Compose only the requested changes between two independent generated
// actions. Off means the old binding, including a genuinely absent track.
export function selectTracks(before,after,selected) {
  const a=clip(before),b=clip(after)
  assert.deepEqual([a.frames,a.seconds],[b.frames,b.seconds])
  assert.deepEqual(a.tracks,b.tracks.filter(name=>a.tracks.includes(name)))
  const names=new Set(selected)
  assert.equal(names.size,selected.length)
  for (const name of names) assert(b.tracks.includes(name),'no such binding '+name)
  const tracks=b.tracks.filter(name=>a.tracks.includes(name)||names.has(name)).map(name=>{
    const file=names.has(name)?b:a
    const index=file.tracks.indexOf(name)
    return {name,sample:t=>file.key(index,Math.round(t*(file.frames-1)))}
  })
  return writeSCA(a.frames,a.seconds,tracks)
}

export function redirectChanges(before,after) {
  assert.equal(sha256(before),oldPin)
  assert.equal(sha256(after),newPin)
  const points=table(new URL('../../spec/reference/fixtures/T371/bindings.tsv',import.meta.url))
    .filter(r=>r.group==='284' && r.id==='urs0303')
  assert.equal(points.length,37)
  for(const [i,p] of points.entries())assert.equal(+p.slot,i)
  assert.deepEqual([points[20].selector,+points[20].parent,points[1].selector,+points[1].parent],
    ['Zapper_Muzzle',1,'Zapper_Turret',0])
  assert(selectTracks(before,after,[]).equals(before))
  assert(selectTracks(before,after,clip(after).tracks).equals(after))
  const arms=Object.entries({observed:[],turret:[1],muzzle:[20],both:[1,20]}).map(([label,extra])=>{
    const slots=[...observed,...extra].sort((a,b)=>a-b)
    const data=selectTracks(before,after,slots.map(i=>points[i].selector))
    return {label,slots,data}
  })
  assert.equal(sha256(arms[0].data),observedPin)
  return [...arms,{label:'full',slots:clip(after).tracks.map(name=>points.find(p=>p.selector===name).slot).map(Number),data:after}]
}

const save=(p,v)=>writeFileSync(p,JSON.stringify(v)+'\n',{flag:'wx'})

export function classifyRedirect(pair,trials) {
  assert.equal(trials.length,2)
  if(!pair?.sameLiveBehavior)return 'observer-effect'
  if(trials.some(t=>t.scheduled.missing.length))return 'missing-report'
  if(trials.some(t=>t.events.different))return 'marker-change'
  if(trials.every(t=>t.live))return 'matched'
  const same=trials.every(t=>{
    const first=t.streams.entries.live.first
    return t.first?.tick===14 && first?.tick===14 && first.entity==='5ff00000' &&
      first.reference.split(' ')[1]==='e' && first.candidate.split(' ')[1]==='e'
  })
  return same?'reproduced':'other-failure'
}

async function main() {
  const args=['kit','pin','source','cases','work','bin','out']
  const {values:v}=parseArgs({options:Object.fromEntries(args.map(k=>[k,{type:'string'}]))})
  for (const key of args) assert(v[key],'missing --'+key)
  const {pin}=v
  const [kit,source,dir,work,bin,out]=args.filter(k=>k!=='pin').map(k=>resolve(v[k]))
  const cases=loadCases(dir).filter(c=>c.unit==='urs0303'&&c.water&&c.seed===3840)
  assert.deepEqual(cases.map(c=>c.id),['water-3840-urs0303-a','water-3840-urs0303-p'])
  const read=root=>readFileSync(checkedFile(root,action.slice(1)))
  const arms=redirectChanges(read(join(kit,'content')),read(source))
  freshDirectory(out,[kit,source,dir,work,bin])
  const result=[]
  for(const {label,slots,data} of arms) {
    const path=join(out,'layer-'+label),dest=join(path,action.slice(1))
    mkdirSync(dirname(dest),{recursive:true})
    writeFileSync(dest,data,{flag:'wx'})
    save(path+'.json',[[action,data.length,sha256(data)]])
    const layer={path,digest:sha256(readFileSync(path+'.json'))}
    const root=join(out,label)
    const report=await runBatch({kit,pin,bin,work,cases,out:root,layer})
    save(join(root,'report.json'),report)
    const {trials,pairs,summary}=report
    for(const row of trials)assert(row.reads.candidate.some(r=>r.provider==='diagnostic'&&r.path===action))
    const state=classifyRedirect(pairs[0],trials)
    result.push({label,slots,digest:layer.digest,action:sha256(data),state,
      states:summary.metrics.state.differentRows,entries:summary.metrics.entries.differentRows,
      checks:summary.metrics.checks.differentRows,native:summary.nativeMismatches,
      first:trials.map(t=>t.streams.entries.live.first??null)})
    console.log(label,state)
  }
  save(join(out,'comparison.json'),result)
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
