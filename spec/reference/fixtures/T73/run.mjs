import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {constants,copyFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {combined,flag,manifestSha256,schedule} from './policy.mjs'
import {assess,capture,identity,launch,outcomes,privateTools,projectApi,reason,record,save} from './support.mjs'

export function options(args) {
  assert.ok(args.length===6 && args[5]===flag && /^[1-8]$/.test(args[4]),
    'run.mjs PROJECT SIM30 PRIVATE_T69_BUILD NEW_BATCH_DIR 1..8 --strict-local-reports')
  const paths=args.slice(0,4).map(path=>{
    assert.match(path,/^[a-z]:[\\/][ -~]+$/i,'Use absolute local Windows paths')
    return resolve(path)
  })
  assert.equal(new Set(paths.map(v=>v.toLowerCase())).size,4)
  return {project:paths[0],root:paths[1],build:paths[2],output:paths[3],group:args[4]}
}

function execute(api,ctx,item,base,role) {
  const {root,toolDir,timeoutSeconds}=ctx
  const dir=api.freshDirectory(join(base,role))
  const spec=launch(base,root,toolDir,item.request,role,true)
  const env=api.childEnv(dir)
  for (const name of ['local','roaming','vault','temp']) api.freshDirectory(join(dir,name))
  record(dir,'launch',spec)
  const start=Date.now()
  const {status,signal,error,stdout,stderr}=spawnSync(spec.exe,spec.args,{cwd:dir,env,windowsHide:true,
    encoding:'utf8',timeout:timeoutSeconds*1000,maxBuffer:32*1024*1024})
  record(dir,'process',{status,signal,error:error?.message,elapsedMs:Date.now()-start})
  save(join(dir,'stdout.txt'),stdout??'')
  save(join(dir,'stderr.txt'),stderr??'')
  if (status!==0 || signal || error) {
    const policy=[0xc0000428,0xc0000361,0xc0000362,0xc0000363,0xc0000364].includes(status>>>0)
    const failure=Error(role+' failed '+(error?.message??signal??status))
    failure.abort=policy || (error!==undefined && !['ETIMEDOUT','ENOBUFS'].includes(error.code))
    throw failure
  }
}

function controls(api,ctx,item,base) {
  const verify=()=>{
    for (const pin of ctx.tools) api.fileMatches(api.checkedFile(ctx.toolDir,pin.name),pin)
    api.fileMatches(api.checkedFile(base,'match.lua'),{bytes:item.match.length,sha256:item.request.matchSha256})
    api.recheck(ctx.root,manifestSha256)
  }
  verify()
  try {
    execute(api,ctx,item,base,'server')
  } finally {
    verify()
  }
  let captured
  try {
    captured=capture(api,base,item.request,true)
  } catch (error) {
    error.abort=false
    throw error
  }
  try {
    execute(api,ctx,item,base,'reader')
  } finally {
    verify()
    api.fileMatches(captured.replay,captured.pin)
  }
  try {
    return assess(api,ctx,item,base,captured,true)
  } catch (error) {
    error.abort=false
    throw error
  }
}

async function run({project,root,build,output,group}) {
  assert.equal(process.platform,'win32')
  assert.equal(process.versions.node.split('.')[0],'24')
  const api=await projectApi(project)
  const manifest=api.recheck(root,manifestSha256)
  const {plan,timeoutSeconds,cases}=schedule(api,group,manifest.scenarios)
  const tools=privateTools(api,build)
  const paths=tools.map((p,i)=>{
    const source=api.checkedFile(i===0?build:join(project,'.tools-build','src'),p.name)
    api.fileMatches(source,p)
    return source
  })
  const run=api.freshDirectory(output,[root,project,build,import.meta.dirname])
  const toolDir=api.freshDirectory(join(run,'tools'))
  const experiment=identity(group)
  record(run,'experiment',experiment)
  record(run,'plan',plan)
  record(run,'timing',{timeoutSeconds})
  for (const [i,pin] of tools.entries()) {
    const target=join(toolDir,pin.name)
    copyFileSync(paths[i],target,constants.COPYFILE_EXCL)
    api.fileMatches(target,pin)
  }
  record(run,'tools',tools)
  const ctx={root,manifest,timeoutSeconds,tools,toolDir,gated:true}
  const records=[], placements=[], receipts=[]
  let interruption
  for (const item of cases) {
    const {label,request,profile}=item
    const base=api.freshDirectory(join(run,label))
    save(join(base,'match.lua'),item.match)
    record(base,'input',{...request,manifestSha256})
    console.log(group,label,profile.case,'running')
    let verdict,barrier
    try {
      const attempt=controls(api,ctx,item,base)
      verdict=attempt.verdict
      barrier=attempt.barrier
    } catch (error) {
      const cause=reason(error)
      verdict={label,scenario:request.map,passed:false,error:cause}
      barrier={label,passed:false,error:cause}
      record(base,'exception',{cause})
      if (error.abort!==false) interruption={label,cause}
    }
    record(base,'verdict',verdict)
    record(base,'placement',barrier)
    const outcome=await outcomes(api,base,item)
    record(base,'outcomes',outcome)
    records.push(verdict)
    placements.push(barrier)
    receipts.push(outcome)
    console.log(profile.case,'strict',verdict.passed,'outcomes',outcome.passed,'placement',barrier.passed)
    if (interruption) break
  }
  try {
    api.recheck(root,manifestSha256)
    for (const pin of tools) api.fileMatches(api.checkedFile(toolDir,pin.name),pin)
  } catch (error) {
    interruption??={cause:reason(error)}
  }
  const passed=!interruption && api.batchPasses(records,receipts) &&
    combined(records,receipts,placements,cases.map(row=>row.label))
  record(run,'summary',{experiment,manifestSha256,records,outcomes:receipts,placements,interruption,passed})
  return passed
}

if (import.meta.main) {
  try {
    if (!await run(options(process.argv.slice(2)))) process.exitCode=1
  } catch (error) {
    console.error(reason(error))
    process.exitCode=1
  }
}
