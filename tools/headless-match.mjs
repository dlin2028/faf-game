import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { constants,copyFileSync,existsSync,readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import pins from '../spec/reproduction/pins.json' with { type: 'json' }
import { auditAccess,auditRegistry } from './access.mjs'
import { diagnosePlayback,validateSyrtisTransfer,validateTrial } from './evidence.mjs'
import { checkedFile,fileMatches,freshDirectory,hashFile } from './files.mjs'
import { readReplay } from './replay.mjs'
import { verifyReplayOutcomes } from './replay/outcomes.mjs'
import { checkGeneration,checkMounts,command,folders } from './replay/reader.mjs'
import { generatedField } from './neroxis-field.mjs'
import { project } from './runtime.mjs'
import { auditMounts } from './stock-entry/loading.mjs'
import { notices } from './trial.mjs'

const tools=pins.tools
const source=join(project,'.tools-build/src')
const write=(path,data)=>writeFileSync(path,data,{flag:'wx'})
const json=(dir,name,data)=>write(join(dir,name+'.json'),JSON.stringify(data,null,2)+'\n')
const read=(dir,name)=>readFileSync(checkedFile(dir,name),'utf8')
const optional=(dir,name)=>existsSync(join(dir,name))?read(dir,name):''
const txt=(dir,name)=>JSON.parse(read(dir,name+'.json'))

export function stage(output) {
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

export function launch(kit,base,role,input,timeoutSeconds) {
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


// Wall time only. Every writer still receives the original simulation limit.
export function matchTimeoutSeconds({map,scenarioFile,players}) {
  const field=generatedField(map)
  if (!field || field.slots<=8 || field.scenarioFile!==scenarioFile) return 900
  return Array.isArray(players) && players.length>8 && players.length<=field.slots ? 3600 : 900
}

export function runHeadlessWriter(kit,dir,{request,match},row) {
  const {manifestSha256}=kit
  const path=join(dir,'match.lua')
  if (kit.review) {
    assert.deepEqual(txt(dir,'input'),{request,manifestSha256})
    assert(readFileSync(checkedFile(dir,'match.lua')).equals(match),'Match input differs')
  } else {
    write(path,match)
    json(dir,'input',{request,manifestSha256})
  }
  const matchInput={match:path,limit:request.limit,pin:{bytes:match.length,sha256:request.matchSha256}}
  const live=launch(kit,dir,'server',matchInput,matchTimeoutSeconds(request))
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
  row.serverMounts=auditMounts(live.game,{...kit,local:live.local})
  assert(row.serverMounts.complete,'Incomplete server mounts')
  return {live,stream,identity,replay,pin}
}

export async function runHeadlessReader(kit,dir,writer,row) {
  const {live,stream,identity,replay,pin}=writer
  const reader=launch(kit,dir,'reader',{pin,replay},matchTimeoutSeconds(identity))
  reader.request={...identity,manifestSha256:kit.manifestSha256}
  row.reader=reader.process
  assert.equal(reader.status,0,'Replay reader failed')
  row.diagnostic=diagnosePlayback(live,reader,stream)
  row.mounts=checkMounts(reader.game,kit.root,reader.local)
  row.access=checkGeneration(auditAccess(read(reader.cwd,'disk.txt'),{...kit,replay,map:identity.map,local:reader.local}))
  row.registry=auditRegistry(reader.blueprint)
  row.logs={server:notices(live.game),reader:notices(reader.game)}
  row.outcomes=await verifyReplayOutcomes(checkedFile(reader.cwd,'sync.bin'),checkedFile(reader.cwd,'lanes.csv'),live.result)
  fileMatches(replay,pin)
  const verify=kit.manifestSha256===identity.manifestSha256 ? validateTrial : validateSyrtisTransfer
  row.verified=verify(identity,live,reader,stream)
  row.passed=true
}

export async function runHeadlessMatch(kit,dir,plan,row) {
  const writer=runHeadlessWriter(kit,dir,plan,row)
  await runHeadlessReader(kit,dir,writer,row)
  return writer.identity
}
