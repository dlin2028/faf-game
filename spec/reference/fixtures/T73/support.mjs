import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {flag,manifestSha256,binary,placement,requireReceipt} from './policy.mjs'

export const save=(name,payload)=>writeFileSync(name,payload,{flag:'wx'})
export const record=(dir,file,value)=>save(join(dir,file+'.json'),JSON.stringify(value,null,2)+'\n')
export const reason=e=>e instanceof Error?e.message:String(e)

export async function projectApi(project) {
  const load=name=>import(pathToFileURL(join(project,name+'.mjs')))
  const {checkedFile,fileMatches,freshDirectory,hashFile,sha256}=await load('tools/files')
  const text=(dir,path)=>readFileSync(checkedFile(dir,path),'utf8')
  const json=(dir,name)=>JSON.parse(text(dir,name+'.json'))
  const {childEnv,notices}=await load('tools/trial')
  const {atlasManifest,batchPlan,batchPasses,outcomeReceipt}=await load('tools/atlas-batch')
  const {validateTrial,verifyResultBoundary,diagnosePlayback}=await load('tools/evidence')
  const {auditAccess,auditRegistry}=await load('tools/access')
  const {roles,access}=await load('tools/atlas-evidence')
  const {matchPlan}=await load('tools/match')
  const {recheck}=await load('tools/package')
  const {readReplay}=await load('tools/replay')
  const {atlas}=await load('generators/map/atlas')
  const pins=json(project,'spec/reproduction/pins').tools
  return {text,json,checkedFile,fileMatches,freshDirectory,hashFile,sha256,childEnv,notices,
    atlasManifest,batchPlan,batchPasses,outcomeReceipt,validateTrial,verifyResultBoundary,
    diagnosePlayback,auditAccess,auditRegistry,roles,access,matchPlan,recheck,readReplay,atlas,pins}
}

export function privateTools(api,build) {
  const receipt=api.json(build,'receipt')
  requireReceipt(receipt,api.json(build,'objects'))
  for (const [name,hash] of [['T69.h',receipt.gate],['SimDriver.cpp',receipt.changed.driver],
    ['ServerMain.cpp',receipt.changed.server]]) {
    assert.equal(api.hashFile(api.checkedFile(build,name)).sha256,hash,name)
  }
  const {name}=api.pins[0]
  const server=api.hashFile(api.checkedFile(build,name))
  assert.equal(server.sha256,binary)
  return [{name,...server},...api.pins.slice(1)]
}

export function identity(group) {
  return {fixture:'T73',group,binary,manifestSha256,flag}
}

export function launch(base,root,toolDir,request,role,gated) {
  const dir=join(base,role)
  const server=role==='server'
  assert.ok(server || role==='reader')
  const exe=join(toolDir,server?'server_x64.exe':'headless_x64.exe')
  const args=server
    ? ['--match',join(base,'match.lua'),'--out',dir,'--speed','10','--stop-beat',String(request.limit),...(gated?[flag]:[])]
    : ['--replay',join(base,'server','game.scfareplay'),'--focus','-1','--disk-trace',join(dir,'access.txt'),
      '--blueprint-order',join(dir,'registry.txt'),'--sync-dump',join(dir,'sync.bin'),'--lane-sizes',join(dir,'lanes.csv')]
  args.push('/init',join(root,'init.lua'),'/prefs',join(dir,'empty.prefs'),'/log',join(dir,'game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam','--digests',join(dir,'digests.txt'),
    '--state-digests',join(dir,'state.txt'))
  return {exe,args,local:join(dir,'local'),vault:join(dir,'vault')}
}

export function capture(api,base,request,fresh) {
  const replay=api.checkedFile(join(base,'server'),'game.scfareplay')
  const pin=api.hashFile(replay)
  const identity={...request,manifestSha256,replaySha256:pin.sha256}
  for (const [name,data] of [['capture',pin],['request',identity]]) {
    if (fresh) record(base,name,data)
    else assert.deepEqual(api.json(base,name),data)
  }
  const raw=readFileSync(replay)
  const stream=api.readReplay(raw,{profile:'advance-eof',expected:{sha256:pin.sha256,size:pin.bytes}})
  api.fileMatches(replay,pin)
  return {pin,replay,identity,raw,stream}
}

function processRecord(api,base,role,expected,request) {
  const dir=join(base,role)
  assert.deepEqual(api.json(dir,'launch'),expected)
  const result=api.json(dir,'process')
  assert.ok(Number.isSafeInteger(result.elapsedMs) && result.elapsedMs>=0)
  assert.deepEqual(result,{status:0,signal:null,elapsedMs:result.elapsedMs})
  return {...result,request,stdout:api.text(dir,'stdout.txt'),stderr:api.text(dir,'stderr.txt'),
    states:api.text(dir,'state.txt'),digests:api.text(dir,'digests.txt')}
}

export function assess(api,ctx,item,base,captured,fresh=false) {
  const {root,manifest,toolDir,gated}=ctx
  const {label,request}=item
  const {identity,pin,replay,raw,stream}=captured
  const load=role=>processRecord(api,base,role,launch(base,root,toolDir,request,role,gated),identity)
  const reader=join(base,'reader'), server=join(base,'server')
  const live={...load('server'),result:api.json(server,'result')}
  const playback=load('reader')
  const context={root,manifest,toolDir,replay,local:join(reader,'local'),map:request.map}
  const trace=api.text(reader,'access.txt')
  const access=api.auditAccess(trace,context)
  const registry=api.auditRegistry(api.text(reader,'registry.txt'))
  const log=[server,reader].map(dir=>api.text(dir,'game.log'))
  const logs={server:api.notices(log[0]),reader:api.notices(log[1])}
  const diagnostic={manifestSha256,replaySha256:pin.sha256,...api.diagnosePlayback(live,playback,stream),logs}
  if (fresh) record(base,'diagnostic',diagnostic)
  else assert.deepEqual(api.json(base,'diagnostic'),diagnostic)
  const data={...registry,access,logs,replaySha256:pin.sha256}
  let verdict, boundary, barrier
  try {
    verdict={label,scenario:request.map,passed:true,...api.validateTrial(identity,live,playback,stream),...data}
  } catch (e) {
    verdict={label,scenario:request.map,passed:false,error:reason(e)}
    if (stream.counts.Advance===live.result.lastBeat) {
      try {
        boundary={...api.verifyResultBoundary(identity,live,playback,raw,pin),...data,
          manifestSha256,matchSha256:request.matchSha256}
      } catch (error) {
        if (fresh) record(base,'boundary-failure',{error:reason(error)})
      }
    }
  }
  if (boundary) {
    if (fresh) record(base,'boundary',boundary)
    else assert.deepEqual(api.json(base,'boundary'),boundary)
  } else assert.equal(existsSync(join(base,'boundary.json')),false)
  const closure={label,manifestSha256,matchSha256:request.matchSha256,replaySha256:pin.sha256}
  if (gated) {
    try {
      const delivery=placement(live.stdout,live.result.lastBeat,stream,live.digests,playback.digests)
      const roles=api.roles(log[0],item)
      assert.deepEqual(api.roles(log[1],item),roles)
      const {commanders}=api.access(trace,context,item)
      barrier={...closure,passed:true,...delivery,roles,commanders}
    } catch (error) {
      barrier={...closure,passed:false,error:reason(error)}
    }
  } else assert.ok(!live.stdout.includes('T69 closure'))
  api.fileMatches(replay,pin)
  return {verdict,boundary,barrier,diagnostic,live,playback,access,registry}
}

export async function outcomes(api,base,item) {
  try {
    return {label:item.label,passed:true,...await api.outcomeReceipt(base,item.request,manifestSha256)}
  } catch (e) {
    return {label:item.label,passed:false,error:reason(e)}
  }
}
