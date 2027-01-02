import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { freshDirectory } from '../files.mjs'
import { standard, generate, writeCases, familyCases } from './cases.mjs'
import { guide, loadCases, reduceWalk } from './plan.mjs'
import { runBatch, diagnoseRiderFault } from './candidate.mjs'
import { repeat } from './repeat.mjs'
import { readBatch, report } from './report.mjs'
import { auditInstallation } from './coverage.mjs'
import { operationCoverage, workRoots } from './batches.mjs'
import { planInjury } from './injury-plan.mjs'
import { planFire, reduceFire } from './fire-plan.mjs'
import { planWater } from './water.mjs'
import { reduceIndustry } from './industry.mjs'
import { planTravel, reduceTravel } from './travel.mjs'
import { mutation, sensitivity } from './sensitivity.mjs'

const save = (p,data) => writeFileSync(p,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const read = p => JSON.parse(readFileSync(p,'utf8'))
const strings = ['out','cases','work','bin','kit','pin','game','faf','seed','feedback','reduce',
  'layer','digest','change','control','mutation','family','offset','batches','actor','plan','operations','only','except']
const options = Object.fromEntries(strings.map(key=>[key,{type:'string'}]))
options.work.multiple = true
options.bounded={type:'boolean'}
options.grouped={type:'boolean'}
options.logsync={type:'boolean'}
const { values, positionals } = parseArgs({ options, allowPositionals:true })
const [mode,...dirs] = positionals
if(values.grouped)assert.equal(mode,'rerun','use --grouped with rerun')
if(values.logsync)assert(mode==='run'||mode==='rerun','use --logsync with run or rerun')
if (values.plan!==undefined) assert(['rerun','delta'].includes(mode),'use --plan with rerun or delta')
const rosterPlan = mode==='plan' && ['injury','injuryGaps','fire','travel','water'].includes(values.family) && values.seed!==undefined
if (values.only!==undefined || values.except!==undefined)
  assert(rosterPlan&&values.family==='injuryGaps','use --only or --except with a seeded injuryGaps plan')
if(values.bounded)assert(rosterPlan&&values.family==='injuryGaps','use --bounded with a seeded injuryGaps plan')
if(values.operations!==undefined)assert(rosterPlan&&values.family==='injuryGaps','use --operations with a seeded injuryGaps plan')
if(['travel','water','injuryGaps'].includes(values.family))assert(rosterPlan,values.family+' requires --seed')
if (values.actor!==undefined && mode!=='mutate')
  assert(mode==='plan' && values.feedback && values.reduce,'use --actor with mutate or a firing, travel or industry case in --feedback and --reduce')
if (values.offset!==undefined || values.batches!==undefined)
  assert(rosterPlan,'use --offset and --batches on a seeded injury, injuryGaps, fire, travel or water plan')
if (values.family !== undefined) {
  assert(mode==='plan' && !values.feedback && !values.reduce && (rosterPlan || values.seed===undefined),
    'use --family on a fixed plan, or --family injury, injuryGaps, fire, travel or water with a roster seed')
}
function required(key) {
  assert(values[key],'missing --'+key)
  return values[key]
}
const root = key => key==='work' ? workRoots(values.work,1)[0] : resolve(required(key))

function settings() {
  return { kit:root('kit'), pin:required('pin') }
}
function layer() {
  if (!values.layer && !values.digest) return
  return {path:root('layer'),digest:required('digest')}
}
function writeReport(out, data) {
  save(join(out,'report.json'),data)
  console.log(JSON.stringify(data.summary))
}
function writeCoverage(dir, trials) {
  const {kit,pin} = settings()
  const {summary,...groups} = auditInstallation(kit,pin,trials)
  const { pairs, counts, totals } = operationCoverage(groups.units)
  groups.operations = pairs
  summary.operations = {counts,totals}
  save(join(dir,'coverage.json'),{pin,...summary})
  for (const [key,rows] of Object.entries(groups)) {
    writeFileSync(join(dir,key+'.jsonl'),rows.map(row=>JSON.stringify(row)+'\n').join(''),{flag:'wx'})
  }
  console.log(JSON.stringify(summary))
}

if (rosterPlan) {
  const {kit,pin}=settings()
  const number=key=>{
    if (values[key]===undefined) return
    assert(/^\d+$/.test(values[key]),'integer required for --'+key)
    return Number(values[key])
  }
  const select={injury:planInjury,injuryGaps:planInjury,fire:planFire,travel:planTravel,water:planWater}[values.family]
  const {cases,selection}=select(auditInstallation(kit,pin,[]),pin,number('seed'),{
    offset:number('offset'),batches:number('batches'),
    ...(values.family==='injuryGaps'?{
      operations:readFileSync(root('operations')),bounded:values.bounded,only:values.only,except:values.except
    }:{})
  })
  const out=root('out')
  writeCases(out,cases)
  save(join(out,'selection.json'),selection)
  console.log(cases.length+' '+values.family+' cases for '+selection.scheduled+' actors')
} else if (mode==='plan') {
  const previous = values.feedback ? read(root('feedback')).trials : []
  assert(!values.reduce || !values.seed)
  const prior = values.reduce && previous.find(t=>t.job.id===values.reduce)
  if (values.reduce) assert(prior,'unknown trial')
  if (values.actor!==undefined) assert(['fire','industry'].includes(prior.job.kind) || prior.job.subject==='travel')
  const tasks = values.family !== undefined ? familyCases(values.family) :
    values.reduce ? (prior.job.kind==='fire' ? reduceFire(prior,required('actor')) :
      prior.job.kind==='industry' ? reduceIndustry(prior,required('actor')) :
      prior.job.subject==='travel' ? reduceTravel(prior,required('actor')) : reduceWalk(prior)) :
    values.seed ? guide(Number(values.seed),previous) : standard
  writeCases(root('out'),tasks)
  console.log(tasks.length+' cases generated')
} else if (mode==='reference') {
  // Specification reviewer only. Do not load the reference archives in the candidate.
  const cases = root('cases')
  const runner = join(import.meta.dirname,'reference.mjs')
  for (const input of loadCases(cases)) {
    const { job } = generate(input)
    const args = [runner,job.id,join(cases,job.id+'.lua'),job.digest,String(job.cap),job.field,
      '--out',root('work'),'--game',root('game'),'--faf',root('faf'),'--bin',root('bin')]
    const child = spawnSync(process.execPath,args,{stdio:'inherit',windowsHide:true})
    if (child.error) throw child.error
    assert.equal(child.status,0,'reference failed on '+job.id)
  }
} else if (mode==='rerun' || mode==='delta') {
  const allowed=['plan','kit','pin','out']
  if (mode==='rerun') allowed.push('bin','grouped','logsync')
  assert(!dirs.length && Object.keys(values).every(k=>allowed.includes(k)),'unexpected batch option')
  const out=root('out')
  const {data,delta}=await repeat({ ...settings(), out, plan:root('plan'),
    bin:mode==='rerun' ? root('bin') : undefined, grouped:values.grouped, logsync:values.logsync })
  writeReport(out,data)
  writeCoverage(out,data.trials)
  save(join(out,'delta.json'),delta)
  console.log(JSON.stringify(delta.totals))
} else if (mode==='rider-fault') {
  const out = root('out')
  const data = await diagnoseRiderFault({ ...settings(), out, bin:root('bin'), work:root('work'),
    cases:loadCases(root('cases')),layer:layer() })
  save(join(out,'quarantine.json'),data)
  console.log('Quarantined T540 pair',JSON.stringify(data.summary))
} else if (mode==='run') {
  const out = root('out')
  const data = await runBatch({ ...settings(), out, bin:root('bin'), work:root('work'), logsync:values.logsync,
    cases:loadCases(root('cases')),layer:layer() })
  writeReport(out,data)
  if (!values.layer) writeCoverage(out,data.trials)
} else if (mode==='compare') {
  assert(dirs.length,'supply one or more completed candidate batches')
  const roots = workRoots(values.work,dirs.length)
  const batch = dirs.flatMap((dir,i)=>readBatch(resolve(dir),roots[i]))
  const data = report(batch)
  const out = freshDirectory(root('out'),[...roots,...dirs.map(dir=>resolve(dir))])
  writeReport(out,data)
  if (values.kit) writeCoverage(out,data.trials)
} else if (mode==='audit') {
  writeCoverage(freshDirectory(root('out'),[root('kit')]),[])
} else if (mode==='mutate') {
  const out = root('out')
  const change = mutation({...settings(),path:out,actor:values.actor,slot:Number(required('mutation')),base:layer()})
  save(out+'-change.json',change)
  console.log(JSON.stringify(change))
} else if (mode==='sensitivity') {
  const change = read(root('change')), control = read(root('control'))
  assert.equal(dirs.length,1,'supply the variant report')
  const rows = read(resolve(dirs[0])).trials.map(t=>sensitivity(control.trials.find(c=>c.job.id===t.job.id),t,change))
  save(root('out'),rows)
  console.log(JSON.stringify(rows))
} else {
  throw Error('Choose plan, reference, run, compare, audit, mutate or sensitivity. See tools/differential/README.md')
}
