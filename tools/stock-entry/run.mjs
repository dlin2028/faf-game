import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { constants,copyFileSync,existsSync,readFileSync,writeFileSync } from 'node:fs'
import { basename,dirname,join,resolve } from 'node:path'
import { auditAccess,auditRegistry } from '../access.mjs'
import { diagnosePlayback,validateTrial } from '../evidence.mjs'
import { checkedFile,fileMatches,freshDirectory,hashFile,isWithin } from '../files.mjs'
import { matchPlan } from '../match.mjs'
import { recheck } from '../package.mjs'
import { readReplay } from '../replay.mjs'
import { verifyReplayOutcomes } from '../replay/outcomes.mjs'
import { checkGeneration,checkMounts,command,folders } from '../replay/reader.mjs'
import { engineCommit,gameRevision,inputList,mountFile,project,readTable } from '../runtime.mjs'
import { notices } from '../trial.mjs'
import { auditMounts,auditStock,classify } from './loading.mjs'

const ids=['S09','S11','S29','S30','S50','S52']
const reference=readTable('fixtures/T289/stock-results')
const tools=readTable('fixtures/T289/providers').filter(row=>row.role==='tool')
  .map(({input,bytes,sha256})=>({name:input,bytes:Number(bytes),sha256}))
const dependencies=inputList()
const packages=dependencies.filter(row=>row.source==='faf').map(row=>row.path)
const source=join(project,'.tools-build/src')
const write=(path,data)=>writeFileSync(path,data,{flag:'wx'})
const json=(dir,name,data)=>write(join(dir,name+'.json'),JSON.stringify(data,null,2)+'\n')
const read=(dir,name)=>readFileSync(checkedFile(dir,name),'utf8')
const optional=(dir,name)=>existsSync(join(dir,name))?read(dir,name):''
const txt=(dir,name)=>JSON.parse(read(dir,name+'.json'))
const errorText=e=>String(e.message).slice(0,512)

export function argumentsFor(args) {
  const [edition,kit,folder,run,...rest]=args
  assert(/^sim-\d+$/.test(edition) && kit && folder && run && /^[A-Za-z0-9_-]+$/.test(run) &&
    (!rest.length || rest.length===2 && rest[0]==='--review' && rest[1]),
    'Usage: node <project>/tools/stock-entry/run.mjs sim-91 <relocated-kit> <recording-directory> <new-run-name> [--review <closed-run>]')
  return {edition,root:resolve(kit),folder:resolve(folder),output:resolve(run),
    review:rest.length ? resolve(rest[1]) : undefined}
}

function localFile(path) {
  assert(typeof path==='string' && /^[a-z]:\\/i.test(path) && /\.scfareplay$/i.test(path) &&
    resolve(path)===path,'Expected a canonical absolute local .scfareplay path')
  return checkedFile(dirname(path),basename(path))
}
export function handles(folder,root) {
  const paths=existsSync(join(folder,'paths.json')) ? txt(folder,'paths') : undefined
  if (paths!==undefined) assert.deepEqual(Object.keys(paths).sort(),ids,'Expected six explicit replay handles')
  return ids.map(id=>{
    const row=reference.find(r=>r.case===id)
    const pin={bytes:Number(row.bytes),sha256:row.replaySHA256}
    const files=paths ? [paths[id]] :
      [id+'.scfareplay',id+'/game.scfareplay',id+'/server/game.scfareplay']
      .map(file=>join(folder,file)).filter(file=>existsSync(file))
    assert.equal(files.length,1,'Expected one recording for '+id)
    const replay=localFile(files[0])
    assert(!isWithin(root,replay),'Recordings must be outside the installation')
    fileMatches(replay,pin)
    return {id,field:row.field,referenceEnd:Number(row.last),replay,pin}
  })
}

function installation(root,edition) {
  const pin=txt(join(project,'spec/forms',edition),'edition')
  assert.equal(pin.name,edition)
  const manifestSha256=pin.manifest_sha256
  const manifest=recheck(root,manifestSha256)
  assert.equal(manifest.engine,engineCommit)
  assert.equal(manifest.faf,gameRevision)
  assert(readFileSync(checkedFile(root,'init.lua')).equals(mountFile()),'Unexpected kit mounts')
  const files=new Map(manifest.files.map(f=>[f.path,f]))
  for (const dep of dependencies) assert.deepEqual(files.get(dep.path),dep)
  assert(!manifest.files.some(f=>/^content\/maps\/(?:scmp|x1mp)_\d+\//i.test(f.path)),'Unexpected stock field')
  return {root,manifest,manifestSha256,packages}
}

function stage(output) {
  const toolDir=freshDirectory(join(output,'tools'))
  assert.deepEqual(tools.map(t=>t.name),['server_x64.exe','headless_x64.exe','scfa-lua.nx2'])
  for (const tool of tools) {
    const file=checkedFile(source,tool.name)
    fileMatches(file,tool)
    copyFileSync(file,join(toolDir,tool.name),constants.COPYFILE_EXCL)
    fileMatches(checkedFile(toolDir,tool.name),tool)
  }
  return toolDir
}

export function fingerprints(cwd) {
  const files={}
  for (const file of ['launch.json','process.json','stdout.txt','stderr.txt','game.log','result.json','disk.txt',
    'blueprint.txt','state.txt','checks.txt','lanes.csv','sync.bin']) {
    if (existsSync(join(cwd,file))) files[file]=hashFile(checkedFile(cwd,file))
  }
  return files
}

export function verifyCapture(cwd,launch) {
  const files=fingerprints(cwd)
  for (const key of ['launch.json','process.json','stdout.txt','stderr.txt','game.log']) assert(files[key],key)
  assert.deepEqual(files,txt(cwd,'files'),'Changed or unindexed observations')
  assert.deepEqual(txt(cwd,'launch'),launch,'Launch differs')
}

function launch(kit,base,role,input,timeoutSeconds) {
  const server=role==='server'
  const {root,toolDir}=kit
  const {cwd,env,args:readerArgs}=command({root,replay:input.replay,role,output:base},process.env.SystemRoot)
  const exe=checkedFile(toolDir,tools[server?0:1].name)
  const args=server ?
    ['--match',input.match,'--out',cwd,'--speed','10','--stop-beat',String(input.limit),
      ...readerArgs.slice(readerArgs.indexOf('/init'),readerArgs.indexOf('--sync-dump'))] : readerArgs
  const launch={cwd,exe,env,args,timeoutSeconds}
  for (const tool of tools) fileMatches(checkedFile(toolDir,tool.name),tool)
  const checked=()=>server ? fileMatches(input.match,input.pin) : fileMatches(input.replay,input.pin)
  checked()
  if (kit.review) {
    verifyCapture(cwd,launch)
  } else {
    freshDirectory(cwd)
    for (const name of folders.filter(name=>name!=='tools')) freshDirectory(join(cwd,name))
    json(cwd,'launch',launch)
    const start=Date.now()
    const result=spawnSync(exe,args,{env,cwd,windowsHide:true,encoding:'utf8',
      timeout:timeoutSeconds*1000,maxBuffer:32*1024*1024})
    json(cwd,'process',{status:result.status,signal:result.signal,error:result.error?.message,elapsedMs:Date.now()-start})
    write(join(cwd,'stdout.txt'),result.stdout ?? '')
    write(join(cwd,'stderr.txt'),result.stderr ?? '')
    checked()
    json(cwd,'files',fingerprints(cwd))
  }
  const child=txt(cwd,'process')
  return {cwd,local:env.LOCALAPPDATA,process:child,...child,stdout:read(cwd,'stdout.txt'),
    stderr:read(cwd,'stderr.txt'),game:optional(cwd,'game.log'),
    states:optional(cwd,'state.txt'),digests:optional(cwd,'checks.txt'),blueprint:optional(cwd,'blueprint.txt')}
}

async function control(kit,dir,row) {
  const {manifest,manifestSha256}=kit
  const [{request,match}]=matchPlan([{}],manifest.scenarios)
  assert.equal(request.seed,4165)
  assert.equal(request.limit,28000)
  assert.equal(request.players.length,2)
  assert.match(request.map,/^\/maps\/relay_plain\./)
  const path=join(dir,'match.lua')
  if (kit.review) {
    assert.deepEqual(txt(dir,'input'),{request,manifestSha256})
    checkedFile(dir,'match.lua')
  } else {
    write(path,match)
    json(dir,'input',{request,manifestSha256})
  }
  const matchInput={match:path,limit:request.limit,pin:{bytes:match.length,sha256:request.matchSha256}}
  const live=launch(kit,dir,'server',matchInput,900)
  row.server=live.process
  assert.equal(live.status,0,'Control server failed')
  const replay=checkedFile(live.cwd,'game.scfareplay')
  const pin=hashFile(replay)
  row.capture=pin
  if (kit.review) assert.deepEqual(txt(dir,'capture'),pin)
  else json(dir,'capture',pin)
  const stream=readReplay(readFileSync(replay),{profile:'advance-eof',expected:{size:pin.bytes,sha256:pin.sha256}})
  const identity={...request,manifestSha256,replaySha256:pin.sha256}
  live.request=identity
  live.result=txt(live.cwd,'result')
  const reader=launch(kit,dir,'reader',{pin,replay},900)
  reader.request=identity
  row.reader=reader.process
  row.diagnostic=diagnosePlayback(live,reader,stream)
  row.serverMounts=auditMounts(live.game,{...kit,local:live.local})
  assert(row.serverMounts.complete,'Incomplete server mounts')
  row.mounts=checkMounts(reader.game,kit.root,reader.local)
  row.access=checkGeneration(auditAccess(read(reader.cwd,'disk.txt'),{...kit,replay,map:request.map,local:reader.local}))
  row.registry=auditRegistry(reader.blueprint)
  row.logs={server:notices(live.game),reader:notices(reader.game)}
  row.outcomes=await verifyReplayOutcomes(checkedFile(reader.cwd,'sync.bin'),checkedFile(reader.cwd,'lanes.csv'),live.result)
  fileMatches(replay,pin)
  row.verified=validateTrial(identity,live,reader,stream)
  row.passed=true
}

function stock(kit,dir,input,row) {
  const reader=launch(kit,dir,'reader',input,120)
  row.process=reader.process
  const env={...kit,...input,local:reader.local}
  row.mounts=auditMounts(reader.game,env)
  row.access=auditStock(optional(reader.cwd,'disk.txt'),env)
  row.result=classify({...reader,...row,replay:input.replay,checks:reader.digests})
  if (row.result.registrationRows) {
    try { row.registry=auditRegistry(reader.blueprint) }
    catch (e) { row.registryError=errorText(e) }
  }
  row.opened=row.result.stage==='opened or reached simulation'
  row.observedFailure=row.result.stage==='stock map load failed'
}

function table(rows) {
  const fields=Object.keys(rows[0])
  assert(rows.every(row=>Object.keys(row).join()===fields.join()))
  return [fields,...rows.map(row=>fields.map(key=>{
    const value=row[key]
    assert(Number.isSafeInteger(value) || typeof value==='string' && /^[A-Za-z0-9 _-]+$/.test(value))
    return value
  }))].map(row=>row.join('\t')).join('\n')+'\n'
}

// Export only fixed fields from a fully rechecked negative diagnostic.
// Raw traces, path strings and messages stay with the private execution.
export function screened(summary) {
  const {edition,control,stock}=summary
  assert(summary.verifiedInputsAfterReading && summary.diagnosticComplete && control.passed)
  assert.deepEqual(stock.map(row=>row.id),ids)
  const {verified,diagnostic,access,logs}=control
  const relay=table([{edition,manifestSHA256:summary.manifestSha256,files:summary.files,
    replayBytes:control.capture.bytes,replaySHA256:control.capture.sha256,
    liveStates:verified.states,readerStates:verified.replayStates,tail:diagnostic.states.tail,
    changedStates:diagnostic.states.differences,checks:verified.samples,readerChecks:verified.replaySamples,
    changedChecks:diagnostic.checks.differences,reports:diagnostic.reports.total,lastBeat:verified.lastBeat,
    resultMatches:control.outcomes.players.length,commands:verified.commands,
    serverMounts:control.serverMounts.count,readerMounts:control.mounts.length,
    registrations:control.registry.registrations,models:access.models,
    serverAIFaults:logs.server.aiFault ?? 0,readerAIFaults:logs.reader.aiFault ?? 0}])
  const failures=table(stock.map(({id,field,referenceEnd,pin,access,mounts,result})=>{
    assert.equal(result.stage,'stock map load failed')
    return {edition,case:id,field,referenceEnd,replaySHA256:pin.sha256,exit:result.status,
      stage:'map-load-failed',mounts:mounts.count,rows:access.rows,...access.operations,
      unresolvedOpenRow:access.unresolvedOpenRow,namedData:access.namedDataOperations,
      namedMapFiles:access.maps.length,allPhysicalPathsKnown:Number(access.allPhysicalPathsKnown),
      mapStartRow:result.startRow,pathErrorRow:result.pathErrorRow,mapAbortRow:result.abortRow,
      stdoutErrorRow:result.firstMapError.line,registryRows:result.registrationRows,
      stateRows:result.stateRows,checkRows:result.checkRows}
  }))
  return {relay,failures}
}

async function main({root,edition,output,folder,review}) {
  const recordings=handles(folder,root)
  const kit=installation(root,edition)
  freshDirectory(output,[root,folder,project,...(review?[review]:[])])
  kit.review=review
  kit.toolDir=review ? join(review,'tools') : stage(output)
  const summary={edition,manifestSha256:kit.manifestSha256,engine:engineCommit,faf:gameRevision,
    files:kit.manifest.files.length,tools,packages,control:{passed:false},stock:[]}
  const inputs={root,recordings,...summary}
  if (review) {
    assert.deepEqual(txt(review,'inputs'),inputs,'Changed trial inputs')
    assert.equal(txt(review,'summary').verifiedInputsAfterReading,true,'Missing post-run verification')
  }
  json(output,'inputs',inputs)
  const controlDir=freshDirectory(join(output,'relay'))
  try { await control(kit,join(review ?? output,'relay'),summary.control) }
  catch (e) { summary.control.error=errorText(e) }
  json(controlDir,'verdict',summary.control)
  console.log('relay',summary.control.verified ?? summary.control.error)
  for (const input of recordings) {
    const dir=freshDirectory(join(output,input.id))
    const {id,field,referenceEnd,pin}=input
    const row={id,field,referenceEnd,pin}
    try { stock(kit,join(review ?? output,id),input,row) }
    catch (e) { row.error=errorText(e) }
    json(dir,'verdict',row)
    summary.stock.push(row)
    console.log(id,row.result?.stage ?? row.error,row.result?.firstMapError?.message ?? '')
  }
  for (const {replay,pin} of recordings) fileMatches(replay,pin)
  for (const tool of tools) fileMatches(checkedFile(kit.toolDir,tool.name),tool)
  recheck(root,kit.manifestSha256)
  summary.verifiedInputsAfterReading=true
  summary.confirmedLoadFailures=summary.stock.filter(r=>r.observedFailure).length
  summary.unresolvedOpens=summary.stock.filter(r=>r.access?.unresolvedOpenRow).length
  summary.diagnosticComplete=summary.control.passed && summary.confirmedLoadFailures===ids.length
  json(output,'summary',summary)
  if (summary.diagnosticComplete) {
    const {relay,failures}=screened(summary)
    write(join(output,'relay.tsv'),relay)
    write(join(output,'stock.tsv'),failures)
  }
  console.log('Control pass',summary.control.passed,'confirmed load failures',summary.confirmedLoadFailures,'of',ids.length)
  // A completed negative diagnostic remains a failed stock compatibility test.
  process.exitCode=summary.diagnosticComplete ? 2 : 1
}

if (import.meta.main) {
  try { await main(argumentsFor(process.argv.slice(2))) }
  catch (e) { console.error(errorText(e)); process.exitCode=1 }
}
