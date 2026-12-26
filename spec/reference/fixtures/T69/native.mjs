import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { constants, setPriority, getPriority } from 'node:os'
import { copyFileSync, constants as fs, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { checkReceipt, advanceLimit, requireLab } from './checks.mjs'

requireLab()
const argv=process.argv.slice(2)
const expected=JSON.parse(readFileSync(join(import.meta.dirname,'summary.json'),'utf8'))
checkReceipt(expected)
const binary=argv.at(-1)?.startsWith('--binary=')?argv.pop().slice('--binary='.length):expected.tool.binary
assert.match(binary,/^[a-f0-9]{64}$/)
assert(argv.length===5||argv.length===6&&argv[5]==='A13','native.mjs PROJECT SIM29 PRIVATE_BUILD NEW_LAB_SUBDIR run|check [A13] [--binary=SHA256]')
const natural=argv[5]==='A13'
const [project,root,build,out]=argv.slice(0,4).map(p=>resolve(p))
const fresh=argv[4]==='run'
assert(fresh||argv[4]==='check')
assert.equal(process.platform,'win32')
assert.equal(process.versions.node.split('.')[0],'24')
assert.equal(dirname(out),resolve(import.meta.dirname,'..'))
assert.equal(dirname(build),dirname(out))
setPriority(constants.priority.PRIORITY_LOW)
const load=path=>import(pathToFileURL(join(project,path)))
const {checkedFile,fileMatches,freshDirectory,hashFile,sha256}=await load('tools/files.mjs')
const {recheck}=await load('tools/package.mjs')
const {matrixPlan}=await load('tools/matrix.mjs')
const {readReplay}=await load('tools/replay.mjs')
const {serverResult,roles,recording,compare,access,warnings}=await load('tools/atlas-evidence.mjs')
const {auditRegistry}=await load('tools/access.mjs')
const {diagnosePlayback,validateTrial}=await load('tools/evidence.mjs')
const {outcomeReceipt}=await load('tools/atlas-batch.mjs')
const {matchPlan}=await load('tools/match.mjs')
const {atlas}=await load('generators/map/atlas.mjs')
const {scenarios}=await load('generators/maps.mjs')
const {samples}=await load('tools/construction-evidence.mjs')

const text=(dir,f)=>readFileSync(checkedFile(dir,f),'utf8')
const json=(dir,f)=>JSON.parse(text(dir,f))
function record(dir,file,payload) {
  if(fresh) writeFileSync(join(dir,file),JSON.stringify(payload,null,2)+'\n',{flag:'wx'})
  else assert.deepEqual(json(dir,file),payload,file)
}
const directory=(dir,name)=>fresh?freshDirectory(join(dir,name)):join(dir,name)
const pins=json(project,'spec/reproduction/pins.json').tools
const manifestSha256=json(project,'spec/forms/sim-29/edition.json').manifest_sha256
assert.equal(manifestSha256,'d79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32')
const manifest=recheck(root,manifestSha256)
const experiment=json(build,'receipt.json')
const feature=hashFile(checkedFile(build,'server_x64.exe'))
assert.equal(feature.sha256,experiment.binary)
assert.equal(feature.sha256,binary,'Expected a pinned local producer')
for(const key of ['compiler','linker','source','changed','gate'])assert.deepEqual(experiment[key],expected.tool[key],key)
if(feature.sha256===expected.tool.binary)assert.deepEqual(experiment,expected.tool)
const objects=json(build,'objects.json')
assert.equal(objects.length,864)
assert.equal(sha256(JSON.stringify(objects)),experiment.objects)
assert.deepEqual(pins,expected.commandPins[0].pins)
assert.equal(experiment.changed.driver,hashFile(checkedFile(build,'SimDriver.cpp')).sha256)
assert.equal(experiment.changed.server,hashFile(checkedFile(build,'ServerMain.cpp')).sha256)
assert.equal(experiment.gate,hashFile(checkedFile(build,'T69.h')).sha256)
const caps=natural?[28000]:[49,50,51,99,100,101,575]
const variants=['pinned','off','gate']
const baseline=natural ? {profile:atlas.find(p=>p.case==='A13'),
  ...matchPlan([{scenario:'silence_ridge'}],scenarios)[0]} : matrixPlan(['matrix-base'])[0]
assert.equal(baseline.request.matchSha256,expected.commandPins[natural?1:0].match)
if(natural)assert.deepEqual([baseline.profile.id,baseline.request.seed,baseline.request.players.length],
  ['silence_ridge',4165,2])
const plan=caps.flatMap(limit=>variants.map(mode=>({limit,mode,id:mode+'-'+limit})))
if(fresh)freshDirectory(out,[root,build,project])
record(out,'plan.json',{manifestSha256,pins,feature,provider:'sim-29',plan,matchSha256:baseline.request.matchSha256})
const tools={}
for(const variant of ['pinned','private']){
  const dir=directory(out,variant)
  const list=[]
  for(const pin of pins){
    const experimental=variant==='private'&&pin.name==='server_x64.exe'
    const identity=experimental?feature:pin
    const source=checkedFile(experimental?build:join(project,'.tools-build/src'),pin.name)
    fileMatches(source,identity)
    if(fresh)copyFileSync(source,join(dir,pin.name),fs.COPYFILE_EXCL)
    list.push({name:pin.name,...identity})
  }
  tools[variant]={dir,list}
}

async function execute(exe,command,dir,env) {
  const child=spawn(exe,command,{cwd:dir,env,windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:natural?7200000:180000})
  const stdout=[],stderr=[]
  child.stdout.on('data',part=>stdout.push(part))
  child.stderr.on('data',part=>stderr.push(part))
  return await new Promise((resolve,reject)=>{
    child.once('error',reject)
    let priority
    child.once('spawn',()=>{
      try {
        setPriority(child.pid,constants.priority.PRIORITY_LOW)
        priority=getPriority(child.pid)
      } catch(error) { reject(error) }
    })
    child.once('close',(status,signal)=>{
      writeFileSync(join(dir,'stdout.txt'),Buffer.concat(stdout),{flag:'wx'})
      writeFileSync(join(dir,'stderr.txt'),Buffer.concat(stderr),{flag:'wx'})
      record(dir,'process.json',{status,signal,priority})
      resolve()
    })
  })
}

async function launch(base,role,toolDir,initial) {
  const dir=directory(base,role)
  const {SystemRoot,windir}=process.env
  const env={SystemRoot,windir,USERPROFILE:dir,TEMP:dir,TMP:dir,
    LOCALAPPDATA:directory(dir,'local'),APPDATA:directory(dir,'app'),SCFA_ONLINE_VAULT:directory(dir,'vault')}
  const exe=checkedFile(toolDir,role==='server'?'server_x64.exe':'headless_x64.exe')
  const command=[...initial,'/init',join(root,'init.lua'),'/prefs',join(dir,'empty.prefs'),
    ...(natural?['/log',join(dir,'game.log'),'/nosound','/notelemetry','/nobugreport','/nosteam']:
      ['/nosound','/nosteam','/notelemetry','/nobugreport']),
    '--digests',join(dir,'checks.txt'),'--state-digests',join(dir,'states.txt')]
  record(dir,'launch.json',{exe,command,env})
  if(fresh)await execute(exe,command,dir,env)
  const processResult=json(dir,'process.json')
  assert.deepEqual(processResult,{status:0,signal:null,priority:constants.priority.PRIORITY_LOW},role+' failed')
  return {...processResult,stdout:text(dir,'stdout.txt'),stderr:text(dir,'stderr.txt'),digests:text(dir,'checks.txt'),
    checks:text(dir,'checks.txt'),states:text(dir,'states.txt')}
}

async function trial({id,mode,limit}) {
  const {dir:toolDir,list}=tools[mode==='pinned'?'pinned':'private']
  const base=directory(out,id)
  const request={...baseline.request,limit}
  const item={...baseline,request}
  const match=join(base,'match.lua')
  if(fresh)writeFileSync(match,item.match,{flag:'wx'})
  record(base,'input.json',{...request,manifestSha256})
  const verify=()=>{
    for(const pin of list)fileMatches(checkedFile(toolDir,pin.name),pin)
    fileMatches(checkedFile(base,'match.lua'),{bytes:item.match.length,sha256:request.matchSha256})
    assert.equal(hashFile(checkedFile(root,'manifest.json')).sha256,manifestSha256)
    const stem='content'+request.map.slice(0,-6)
    for(const path of ['init.lua',...['.scmap','_scenario.lua','_script.lua','_save.lua'].map(s=>stem+s)]) {
      const pin=manifest.files.find(f=>f.path===path)
      assert(pin)
      fileMatches(checkedFile(root,path),pin)
    }
  }
  verify()
  const resultDir=join(base,natural?'server':'result')
  const server=await launch(base,'server',toolDir,['--match',match,'--out',resultDir,'--speed','10','--stop-beat',String(limit),
    ...(mode==='gate'?['--strict-local-reports']:[])])
  verify()
  const result=json(resultDir,'result.json')
  if(natural)assert.equal(result.ended,true)
  else assert(!serverResult(item,result).ended)
  const end=result.lastBeat
  const serverLog=text(resultDir,natural?'game.log':'server.log')
  const marker=[...server.stdout.matchAll(/T69 closure beat (\d+) wait ([01])/g)]
  assert.equal(marker.length,mode==='gate'?1:0,'Mode marker')
  if(marker.length) assert.equal(+marker[0][1],end)
  const archetypes=roles(serverLog,item)
  const replay=checkedFile(resultDir,'game.scfareplay')
  const capture=hashFile(replay)
  record(base,'capture.json',capture)
  const raw=readFileSync(replay)
  const stream=readReplay(raw,{profile:'advance-eof'})
  fileMatches(replay,capture)
  const reader=join(base,'reader')
  const read=await launch(base,'reader',toolDir,['--replay',replay,'--focus','-1','--disk-trace',join(reader,'access.txt'),
    '--blueprint-order',join(reader,'registry.txt'),...(natural?['--sync-dump',join(reader,'sync.bin'),
      '--lane-sizes',join(reader,'lanes.csv')]:['/log',join(reader,'reader.log')])])
  verify()
  fileMatches(replay,capture)
  const readerLog=text(reader,natural?'game.log':'reader.log')
  assert.deepEqual(roles(readerLog,item),archetypes)
  const identity={...request,manifestSha256,replaySha256:capture.sha256}
  const diagnostic=diagnosePlayback({...server,result,request:identity},{...read,request:identity},stream)
  const stats={
    id,mode,limit,capture,archetypes,wait:marker[0]?+marker[0][2]:null,
    warnings:{server:warnings([serverLog,server.stdout,server.stderr].join('\n')),
      reader:warnings([readerLog,read.stdout,read.stderr].join('\n'))},
    registry:auditRegistry(text(reader,'registry.txt')),
    access:access(text(reader,'access.txt'),{root,manifest,replay,toolDir,local:join(reader,'local')},item),
    diagnostic,advanceCount:stream.counts.Advance,
    reports:stream.reports.map(({beat,priorAdvances,digest})=>({beat,priorAdvances,digest})),
    statesSha256:sha256(samples(server.states,end+1,1).join('\n')+'\n'),
    checksSha256:sha256(samples(server.checks,end+1,50).join('\n')+'\n')
  }
  if(natural){
    record(base,'diagnostic.json',{manifestSha256,replaySha256:capture.sha256,...diagnostic,logs:stats.warnings})
    stats.outcomes=await outcomeReceipt(base,request,manifestSha256)
    stats.readerStates=sha256(read.states)
    stats.readerChecks=sha256(read.digests)
    stats.built=result.stats.map(r=>r.general.built.count)
    record(base,'outcomes.json',stats.outcomes)
  }
  try {
    const closed=natural?{advances:stream.counts.Advance,reports:stream.reports}:recording(item,raw,capture)
    const coverage=natural?validateTrial(identity,{...server,result,request:identity},{...read,request:identity},stream)
      :compare(item,closed,server,read)
    if(natural)assert.equal(coverage.commands,0)
    if(mode==='gate'){
      assert(closed.advances>=end+1&&closed.advances<=advanceLimit(end),'Gate endpoint')
      assert(closed.reports.every(r=>r.beat===r.priorAdvances),'Gate position')
    }
    return {...stats,coverage,passed:true}
  } catch(e){
    return {...stats,passed:false,reason:e.message}
  }
}

const rows=[]
for(const p of plan){
  let row
  try {
    row=await trial(p)
  } catch(e){
    if(fresh)record(out,p.id+'-exception.json',{error:e.stack})
    throw e
  }
  record(join(out,p.id),'verdict.json',row)
  rows.push(row)
  console.log(p.id,row.passed,row.advanceCount,'wait',row.wait,'missing',row.diagnostic.reports.missing,'extra',row.diagnostic.reports.extra)
}
recheck(root,manifestSha256)
record(out,'summary.json',{manifestSha256,pins,feature,rows})
for(const limit of caps){
  const trio=rows.filter(r=>r.limit===limit)
  assert.equal(trio.length,3)
  for(const key of ['statesSha256','checksSha256'])assert.equal(new Set(trio.map(r=>r[key])).size,1,key)
  if(natural){
    for(const key of ['readerStates','readerChecks','archetypes','built'])
      for(const r of trio.slice(1))assert.deepEqual(trio[0][key],r[key],key)
    for(const key of ['lastBeat','players','dump','lanes'])
      for(const r of trio.slice(1))assert.deepEqual(trio[0].outcomes[key],r.outcomes[key],key)
  }
}
const failures=rows.filter(r=>!r.passed).map(r=>r.id)
console.log('Strict failures',failures)
if(failures.length)process.exitCode=1
