import { spawnSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import pins from '../spec/reproduction/pins.json' with { type:'json' }
import { constants, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, fileMatches, freshDirectory, hashFile, requireFact } from './files.mjs'
import { generators, recheck, verify } from './package.mjs'
import { project } from './runtime.mjs'
import { selection } from '../spec/inventory/edition.mjs'
import { auditAccess, auditRegistry } from './access.mjs'
import { arsenicPeer, checkArsenicPlan, diagnosePlayback, relayPair, validateTrial, verifyResultBoundary } from './evidence.mjs'
import { matchPlan } from './match.mjs'
import { atlas } from '../generators/map/atlas.mjs'
import { atlasTrialPlan, atlasManifest, batchPasses, outcomeReceipt } from './atlas-batch.mjs'
import { readReplay } from './replay.mjs'

const toolNames = ['server_x64.exe','headless_x64.exe','scfa-lua.nx2']
const source = join(project,'.tools-build/src')
const write = (file,value)=>writeFileSync(file,value,{flag:'wx'})
const json = (file,value)=>write(file,JSON.stringify(value,null,2)+'\n')
const text = (dir,name)=>readFileSync(checkedFile(dir,name),'utf8')
const failure = cause=>cause instanceof Error ? cause.message : String(cause)

function checkLead(leadMs) {
  requireFact(leadMs === undefined || Number.isInteger(leadMs) && leadMs >= 0 && leadMs <= 150,
    'Expected a server lead of 0 to 150 ms')
}

const defaultTimeout = 900
function checkTimeout(timeoutSeconds) {
  requireFact(Number.isInteger(timeoutSeconds) && timeoutSeconds>=1 && timeoutSeconds<=7200,
    'Expected a timeout of 1 to 7200 seconds')
}

export function parseArgs(input) {
  const { edition, args } = selection(input)
  const options = new Map()
  const switches = new Set(['--outcomes','--local-launcher'])
  while (switches.has(args.at(-1)) || ['--lead-ms','--timeout-seconds'].includes(args.at(-2))) {
    if (switches.has(args.at(-1))) {
      requireFact(!options.has(args.at(-1)),'Repeated option '+args.at(-1))
      options.set(args.pop(),true)
      continue
    }
    const [name,value]=args.splice(-2)
    requireFact(!options.has(name),'Repeated option '+name)
    requireFact(/^(?:0|[1-9]\d*)$/.test(value),'Expected a whole number after '+name)
    options.set(name,Number(value))
  }
  const leadMs=options.get('--lead-ms')
  const timeoutSeconds=options.get('--timeout-seconds') ?? defaultTimeout
  checkTimeout(timeoutSeconds)
  checkLead(leadMs)
  requireFact((args.length === 2 || args.length === 3) && args.every(x=>x && !x.startsWith('-')),
    'Use node tools/trial.mjs [--edition sim-32|sim-33|sim-34|sim-35|sim-36|sim-37|sim-38|sim-39|sim-40|sim-41|sim-42|sim-43|sim-44|sim-45|sim-46|sim-47|sim-48|sim-49|sim-50|sim-51|sim-52|sim-53|sim-54|sim-55|sim-56|sim-57|sim-58|sim-59|sim-60|sim-61|sim-62|sim-63|sim-64|sim-65|sim-66|sim-67|sim-68|sim-69|sim-70|sim-71|sim-72|sim-73|sim-74|sim-75|sim-76|sim-77|sim-78|sim-79|sim-80|sim-81|sim-82|sim-83|sim-84|sim-85|sim-86|sim-87|sim-88|sim-89|sim-90|sim-91|sim-92|sim-93|sim-94|sim-95|sim-96|sim-97|sim-98|sim-99|sim-100|sim-101|sim-102|sim-103|sim-104|sim-105|sim-106|sim-107|sim-108|sim-109|sim-110|sim-111|sim-112|sim-113|sim-114|sim-115|sim-116|sim-117|sim-118|sim-119|sim-120|sim-121|sim-122|sim-123|sim-124|sim-125|sim-126|sim-127|sim-128|sim-129|sim-130|sim-131|sim-132] <installation> <new-run-folder> [plan.json] [--lead-ms N] [--timeout-seconds N] [--outcomes] [--local-launcher]')
  const [root,output,plan] = args
  return {root:resolve(root),output:resolve(output),plan:plan ? JSON.parse(readFileSync(plan,'utf8')) : [{}],
    leadMs, timeoutSeconds,...(input[0] === '--edition'?{edition}:{}),
    ...(options.has('--local-launcher')?{localLauncher:true}:{}),
    ...(options.has('--outcomes')?{measure:true}:{})}
}

export function childEnv(dir,parents=process.env) {
  const env = Object.fromEntries(Object.entries(parents)
    .filter(([key])=>!/^SCFA_|^(HOME|USERPROFILE|HOMEDRIVE|HOMEPATH|LOCALAPPDATA|APPDATA|TEMP|TMP)$/i.test(key)))
  const temp = join(dir,'temp')
  const home = join(dir,'home')
  return { ...env, HOME:home, USERPROFILE:home, LOCALAPPDATA:join(dir,'local'), APPDATA:join(dir,'roaming'),
    SCFA_ONLINE_VAULT:join(dir,'vault'), TEMP:temp, TMP:temp }
}

function stage(run) {
  const toolDir = freshDirectory(join(run,'tools'))
  const tools = toolNames.map(name=>{
    const path = checkedFile(source,name)
    const pin = {name,...hashFile(path)}
    const target = join(toolDir,name)
    copyFileSync(path,target,constants.COPYFILE_EXCL)
    fileMatches(target,pin)
    return pin
  })
  json(join(run,'tools.json'),tools)
  return {toolDir,tools}
}

function launch(dir,exe,init,timeoutSeconds,params) {
  const env = childEnv(dir)
  for (const name of ['home','local','roaming','vault','temp']) freshDirectory(join(dir,name))
  const args = [...params, '/init',init, '/prefs',join(dir,'empty.prefs'), '/log',join(dir,'game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam','--digests',join(dir,'digests.txt'),
    '--state-digests',join(dir,'state.txt')]
  json(join(dir,'launch.json'),{exe,args,local:env.LOCALAPPDATA,vault:env.SCFA_ONLINE_VAULT})
  const start = Date.now()
  const {status,signal,error,stdout,stderr} = spawnSync(exe,args,{
    cwd:dir, env, windowsHide:true, encoding:'utf8', timeout:timeoutSeconds * 1000, maxBuffer:32 * 1024 * 1024
  })
  const result = {status,signal,error:error?.message,elapsedMs:Date.now()-start}
  json(join(dir,'process.json'),result)
  write(join(dir,'stdout.txt'),stdout ?? '')
  write(join(dir,'stderr.txt'),stderr ?? '')
  requireFact(status === 0 && !signal && !error, 'Native process failed in ' + dir + ' ' + (error?.message ?? status))
  return { ...result,stdout,stderr,digests:text(dir,'digests.txt'),states:text(dir,'state.txt') }
}

export function reopenOnPeer({root,output,replay,receipt,manifestSha256}) {
  requireFact(manifestSha256===pins.production || manifestSha256===pins.reproduction, 'Unrecognized transfer installation')
  return reopen({root,output,replay,receipt,manifestSha256},false)
}

export function reopenRelay(input) {
  relayPair(input.manifestSha256)
  return reopen(input,true)
}

export function reopenArsenic(input) {
  arsenicPeer(input.manifestSha256)
  return reopen(input,true)
}

function reopen({root,output,replay,receipt,manifestSha256},measure) {
  const manifest = recheck(root,manifestSha256)
  fileMatches(replay,receipt)
  const dir = freshDirectory(output,[root,source])
  const {tools,toolDir} = stage(dir)
  requireFact(isDeepStrictEqual(tools,pins.tools), 'Reproduction tools changed')
  const reader = freshDirectory(join(dir,'reader'))
  const playback = launch(reader,join(toolDir,toolNames[1]),checkedFile(root,'init.lua'),7200,[
    '--replay',replay,'--focus','-1','--disk-trace',join(reader,'access.txt'),
    '--blueprint-order',join(reader,'registry.txt'),
    ...(measure?['--sync-dump',join(reader,'sync.bin'),'--lane-sizes',join(reader,'lanes.csv')]:[])
  ])
  for (const tool of tools) fileMatches(checkedFile(toolDir,tool.name),tool)
  fileMatches(replay,receipt)
  recheck(root,manifestSha256)
  return {playback,reader,manifest,toolDir}
}

export function notices(log) {
  const counts = {}
  const lines = log.split(/\r?\n/)
  for (const [index,row] of lines.entries()) {
    requireFact(!/^\s*(?:error:|fatal:|exception:)/i.test(row), 'Engine reported ' + row.slice(0,180))
    if (!/^warning:/i.test(row)) continue
    let trace = row
    if (/Fault running lua script/i.test(row)) {
      for (let i=index+1;i<lines.length && /^[ \t]/.test(lines[i]);i++) trace+='\n'+lines[i]
    }
    const group = /checksum does not match/i.test(row) ? 'checksum' :
      /Could not load mesh|SetMesh gave error/i.test(row) ? 'missingMesh' :
      /misses bone|Bone name .*unknown|bone .*not found/i.test(row) ? 'selector' :
      /GetThreatAtPosition|Invalid location - MAIN|No .* unit found for template|PlatoonDisband/i.test(trace) ? 'aiFault' :
      row.includes("GetPreference'") ? 'preferences' :
      row.includes("Game object has been discarded") ? 'discardedObject' :
      row.includes("GetLocationCoords'") ? 'locationLookup' :
      /Fault |Error running/i.test(row) ? 'otherFault' : 'otherWarning'
    counts[group] = (counts[group] ?? 0) + 1
  }
  return counts
}

function runPair(base,{request,match},{root,manifest,manifestSha256,toolDir,tools,leadMs,timeoutSeconds,measure}) {
  const path = join(base,'match.lua')
  const init = checkedFile(root,'init.lua')
  const pin = {sha256:request.matchSha256,bytes:match.length}
  const verifyInputs = ()=>{
    fileMatches(path,pin)
    for (const tool of tools) fileMatches(checkedFile(toolDir,tool.name),tool)
    recheck(root,manifestSha256)
  }
  write(path,match)
  verifyInputs()
  json(join(base,'input.json'),{...request,manifestSha256})
  const server = freshDirectory(join(base,'server'))
  const live = launch(server,join(toolDir,toolNames[0]),init,timeoutSeconds,[
    '--match',path,'--out',server,'--speed','10','--stop-beat',String(request.limit),
    ...(leadMs === undefined ? [] : ['--lead-ms',String(leadMs)])
  ])
  const replay = checkedFile(server,'game.scfareplay')
  const recording = hashFile(replay)
  json(join(base,'capture.json'),recording)
  const identity = {...request,manifestSha256,replaySha256:recording.sha256}
  json(join(base,'request.json'),identity)
  const result = JSON.parse(text(server,'result.json'))
  const bytes = readFileSync(replay)
  const stream = readReplay(bytes,{profile:'advance-eof'})
  fileMatches(replay,recording)
  verifyInputs()
  const reader = freshDirectory(join(base,'reader'))
  const playback = launch(reader,join(toolDir,toolNames[1]),init,timeoutSeconds,[
    '--replay',replay,'--focus','-1','--disk-trace',join(reader,'access.txt'),
    '--blueprint-order',join(reader,'registry.txt'),
    ...(measure?['--sync-dump',join(reader,'sync.bin'),'--lane-sizes',join(reader,'lanes.csv')]:[])
  ])
  fileMatches(replay,recording)
  verifyInputs()
  const access = auditAccess(text(reader,'access.txt'),{
    root,replay,toolDir,local:join(reader,'local'),manifest,map:request.map
  })
  const registry = auditRegistry(text(reader,'registry.txt'))
  const logs = {server:notices(text(server,'game.log')), reader:notices(text(reader,'game.log'))}
  const run = {...live,request:identity,result}
  const read = {...playback,request:identity}
  const diagnostic = diagnosePlayback(run,read,stream)
  json(join(base,'diagnostic.json'),{manifestSha256,replaySha256:identity.replaySha256,...diagnostic,logs})
  const evidence = {...registry,access,logs,replaySha256:identity.replaySha256}
  try {
    return {...validateTrial(identity,run,read,stream),...evidence}
  } catch (error) {
    if (stream.counts.Advance === result.lastBeat) {
      try {
        const observation = verifyResultBoundary(identity,run,read,bytes,recording)
        json(join(base,'boundary.json'),{...observation,...evidence,manifestSha256,matchSha256:identity.matchSha256})
      } catch (reason) {
        console.error('Result boundary unavailable',failure(reason))
      }
    }
    throw error
  }
}

export async function runPlan({root,output,plan,leadMs,timeoutSeconds=defaultTimeout,measure=false,edition,localLauncher=false}) {
  requireFact(typeof localLauncher==='boolean','Expected boolean local launcher option')
  requireFact(typeof measure==='boolean','Expected boolean measure option')
  checkTimeout(timeoutSeconds)
  checkLead(leadMs)
  const recipe = await generators(edition,false,localLauncher)
  const cases = matchPlan(plan,recipe.scenarios)
  const run = prepareRun(root,output,plan,leadMs,timeoutSeconds)
  const {manifest:manifestSha256} = verify(root,recipe)
  const manifest = JSON.parse(text(root,'manifest.json'))
  return executeTrials(run,cases,{root,manifest,manifestSha256,leadMs,timeoutSeconds,measure})
}

export async function runReproductionPlan({root,output,plan,leadMs,timeoutSeconds=defaultTimeout,edition}) {
  requireFact(edition === undefined, 'The historical reproduction trial is pinned to sim-24')
  checkTimeout(timeoutSeconds)
  checkLead(leadMs)
  const {verifyReconstruction} = await import('./reconstruction.mjs')
  const {manifest,identity:manifestSha256} = verifyReconstruction(root)
  const cases = matchPlan(plan,manifest.scenarios)
  const run = prepareRun(root,output,plan,leadMs,timeoutSeconds)
  return executeTrials(run,cases,{root,manifest,manifestSha256,leadMs,timeoutSeconds})
}

export async function runArsenic(root,output,manifestSha256) {
  arsenicPeer(manifestSha256)
  const manifest=recheck(root,manifestSha256)
  const plan=[{scenario:'arsenic_ford'}]
  const cases=matchPlan(plan,manifest.scenarios)
  checkArsenicPlan(cases[0].request)
  const timeoutSeconds=1800
  const run=prepareRun(root,output,plan,undefined,timeoutSeconds)
  return executeTrials(run,cases,{root,manifest,manifestSha256,timeoutSeconds,measure:true})
}

function prepareRun(root,output,plan,leadMs,timeoutSeconds) {
  const run = freshDirectory(output,[root,source])
  json(join(run,'plan.json'),plan)
  json(join(run,'timing.json'),{timeoutSeconds,leadMs})
  return run
}

export async function runAtlasBatch(root,output,label,edition) {
  const {plan,timeoutSeconds,leadMs}=atlasTrialPlan(label)
  const manifestSha256=atlasManifest(label,edition)
  const manifest=recheck(root,manifestSha256)
  const cases=matchPlan(plan,manifest.scenarios)
  for (const [i,{request}] of cases.entries()) {
    const field=atlas.find(r=>r.id===plan[i].scenario)
    requireFact(request.map==='/maps/'+field.id+'.v0001/'+field.id+'.scmap' &&
      request.players.length===field.slots && request.seed===4165,'Unexpected Atlas match')
  }
  const run=prepareRun(root,output,plan,leadMs,timeoutSeconds)
  return executeTrials(run,cases,{root,manifest,manifestSha256,leadMs,timeoutSeconds,measure:true})
}

async function executeTrials(run,cases,{root,manifest,manifestSha256,leadMs,timeoutSeconds,measure=false}) {
  const env = {root,manifest,manifestSha256,leadMs,timeoutSeconds,measure,...stage(run)}
  if(measure) requireFact(isDeepStrictEqual(env.tools,pins.tools),'Atlas tool pins changed')
  const records = [],outcomes = []
  for (const [i,item] of cases.entries()) {
    const label = String(i+1).padStart(3,'0')
    const scenario = item.request.map
    const base = freshDirectory(join(run,label))
    console.log(label,scenario,'seed',item.request.seed,'seats',item.request.players.length)
    let row
    try {
      row = {label,scenario,passed:true,...runPair(base,item,env)}
      console.log('Replay matched through beat',row.lastBeat,'for team',row.winner,'with',row.samples,'scheduled checks')
      if (Object.keys(row.logs.server).length || Object.keys(row.logs.reader).length) console.log('Engine warnings',row.logs)
    } catch (error) {
      row = {label,scenario,passed:false,error:failure(error)}
      console.error(label,row.error)
    }
    json(join(base,'verdict.json'),row)
    records.push(row)
    if (measure) {
      let receipt
      try {
        receipt={label,passed:true,...await outcomeReceipt(base,item.request,manifestSha256)}
        console.log(label,'verified outcomes for',receipt.players.length,'armies')
      } catch (error) {
        receipt={label,passed:false,error:failure(error)}
        console.error(label,'outcome check failed',receipt.error)
      }
      json(join(base,'outcomes.json'),receipt)
      outcomes.push(receipt)
    }
  }
  const summary=measure ? {manifestSha256,records,outcomes,passed:batchPasses(records,outcomes)} :
    {manifestSha256,records,passed:records.every(row=>row.passed)}
  json(join(run,'summary.json'),summary)
  return summary
}

if (import.meta.main) {
  try {
    const result = await runPlan(parseArgs(process.argv.slice(2)))
    if (!result.passed) process.exitCode = 1
  } catch (error) {
    console.error(failure(error))
    process.exitCode = 1
  }
}
