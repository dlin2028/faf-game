import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { familyCases, generate, table } from './cases.mjs'
import { readBatch, report } from './report.mjs'

const wanted=new Map(familyCases('indirect').map(item=>[item.id,generate(item).job]))
const sum=(items,key)=>items.reduce((n,r)=>n+r[key],0)

function bits(values) {
  if(!values)return '-'
  const b=Buffer.alloc(4)
  return values.map(value=>{
    assert(Number.isFinite(+value))
    b.writeFloatBE(+value)
    return b.toString('hex')
  }).join(' ')
}

export function summarizeIndirect({trials,pairs}) {
  const jobs=[],weapons=[],shots=[]
  const byId=new Map()
  for(const t of trials) {
    const {job,streams,events}=t
    assert(!byId.has(job.id))
    assert.deepEqual(job,wanted.get(job.id),'indirect inputs drifted for '+job.id)
    assert.equal(t.candidate,trials[0].candidate)
    assert.equal(t.overlay,trials[0].overlay)
    byId.set(job.id,t)
    const first=events.first
    const row={job:job.id,manifest:t.manifest,recording:t.replay,script:job.digest,
      pin:t.candidate,layer:t.overlay,live:+t.live,ordered:+!events.different,strict:+t.strict,
      native:t.native,reports:t.scheduled.received,missing:t.scheduled.missing.join(',')||'-'}
    for(const name of ['state','checks','views','entries']){
      const {live,tail}=streams[name]
      row[name]=live.reference
      row[name+'Differences']=live.rows
      row[name+'Tail']=tail.rows
    }
    jobs.push({...row,markers:events.reference,different:events.different,firstState:t.first?.tick,
      firstMarker:first?.tick,stage:first?.stage,entity:first?.entity,field:first?.field,slot:first?.slot})
  }
  assert.equal(trials.length,pairs.length*2,'both recordings needed for each attacker')
  const seen=new Set()
  for(const pair of pairs){
    const probe=byId.get(pair.probe),ordinary=byId.get(pair.ordinary)
    assert(probe?.job.probe && ordinary && !ordinary.job.probe)
    const {job,events}=probe,actor=job.actors[0]
    assert.equal(actor.id,ordinary.job.actors[0].id)
    assert(!seen.has(actor.id))
    seen.add(actor.id)
    const owner=events.fire[0]
    assert.equal(owner.id,actor.id)
    assert.equal(owner.calls,events.shots.length)
    const points=events.byStage.point??{rows:0,different:0}
    const read=(t,side)=>t.reads[side].some(r=>r.path===actor.model && +r.reads>0)
    const observed=[probe,ordinary].every(t=>read(t,'reference') && read(t,'candidate'))
    const neutral=pair.sameLiveBehavior
    const exact=neutral && ordinary.live && probe.live && !ordinary.events.different && !probe.events.different
    // Firing coverage requires the actual intended target and a returned projectile.
    const intended=events.shots.filter(s=>s.input.target===owner.target && s.birth).length
    const tapped=observed && intended>0
    weapons.push({actor:actor.id,ordinary:pair.ordinary,probe:pair.probe,spawn:job.start,
      heading:actor.heading,dx:actor.dx,dz:actor.dz,route:actor.route.join('>'),
      modelRead:+observed,neutral:+neutral,live:+(ordinary.live && probe.live),ordered:+exact,
      calls:owner.calls,intended:owner.intended,other:owner.other,unknown:owner.unknown,
      births:owner.births,intendedBirths:intended,unresolved:owner.unresolved,
      lowerHealth:+owner.health.some(h=>h.hp!==null && h.hp<owner.initialHealth),
      lost:+owner.health.some(h=>h.dead || h.gone),points:points.rows,unequal:points.different,
      firing:tapped?(exact?'matched':'observed'):'unobserved'})
    for(const s of events.shots)shots.push({actor:s.id,tick:s.tick,serial:s.serial,
      entity:s.entity,weapon:s.input.weapon,kind:s.input.kind,selector:s.selector,slot:s.slot,
      target:s.input.target,intended:s.input.expected,projectile:s.projectile,
      muzzleXYZ:bits(s.muzzle),pointXYZ:bits(s.atSlot),birthXYZ_WXYZ_VXYZ:bits(s.birth),
      eventDifferences:s.events.different})
  }
  const total={jobs:jobs.length,pairs:weapons.length,neutral:sum(weapons,'neutral'),
    live:sum(jobs,'live'),ordered:sum(jobs,'ordered'),reports:sum(jobs,'reports'),
    calls:shots.length,births:sum(weapons,'births'),intendedBirths:sum(weapons,'intendedBirths'),
    points:sum(weapons,'points'),unequal:sum(weapons,'unequal'),
    fired:weapons.filter(w=>w.intendedBirths).length,
    matched:weapons.filter(w=>w.firing==='matched').length,
    silent:weapons.filter(w=>!w.calls).map(w=>w.actor)}
  return {jobs,weapons,shots,total}
}

function pointDifferences(batch) {
  const rows=[]
  for(const {record,ref,dir} of batch) {
    if(!record.job.probe)continue
    const a=table(join(ref,'events.tsv')),b=table(join(dir,'events.tsv'))
    for(const [i,r] of a.entries()) {
      if(!r.marker.startsWith('point|') || r.tick!==b[i]?.tick || r.marker===b[i].marker)continue
      const x=r.marker.split('|'),y=b[i].marker.split('|')
      if(!x.slice(0,5).every((v,j)=>y[j]===v))continue
      const [,entity,phase,serial,slot]=x
      rows.push({actor:record.job.actors[0].id,row:i,tick:r.tick,entity,phase,serial,slot,
        referenceXYZForward:bits(x.slice(5)),candidateXYZForward:bits(y.slice(5))})
    }
  }
  return rows
}

function write(out,name,rows) {
  if(!rows.length)return
  const keys=Object.keys(rows[0]),lines=[keys.join('\t')]
  for(const r of rows){
    assert.deepEqual(Object.keys(r),keys)
    const fields=keys.map(k=>String(r[k]??'-'))
    assert(fields.every(s=>s.length>0 && !/[\r\n\t]/.test(s)))
    lines.push(fields.join('\t'))
  }
  writeFileSync(join(out,name+'.tsv'),lines.join('\n')+'\n',{flag:'wx'})
}

if(process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  const [out,...paths]=process.argv.slice(2)
  assert(out && paths.length && paths.length%2===0,
    'indirect-report.mjs OUTPUT BATCH WORK [BATCH WORK ...]')
  const batch=[]
  for(let i=0;i<paths.length;i+=2)batch.push(...readBatch(paths[i],paths[i+1]))
  const {jobs,weapons,shots,total}=summarizeIndirect(report(batch))
  const differences=pointDifferences(batch)
  mkdirSync(out)
  for(const [file,rows] of Object.entries({jobs,weapons,shots,differences}))write(out,file,rows)
  console.log(JSON.stringify(total))
}
