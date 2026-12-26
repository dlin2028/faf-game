import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import pins from '../spec/reproduction/pins.json' with {type:'json'}
import {auditAccess,auditRegistry} from './access.mjs'
import {validateTransfer,validateTrial} from './evidence.mjs'
import {checkedFile,fileMatches,hashFile,isWithin} from './files.mjs'
import {matchPlan} from './match.mjs'
import {recheck} from './package.mjs'
import {readReplay} from './replay.mjs'
import {notices,reopenOnPeer} from './trial.mjs'

const text=(dir,name)=>readFileSync(checkedFile(dir,name),'utf8')
const json=(dir,name)=>JSON.parse(text(dir,name+'.json'))
const write=(dir,name,data)=>writeFileSync(join(dir,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const tool=(root,i)=>checkedFile(root,pins.tools[i].name)

function audit(root,manifest,replay,toolDir,reader,map) {
  const registry=auditRegistry(text(reader,'registry.txt'))
  const access=auditAccess(text(reader,'access.txt'),{
    root,manifest,replay,toolDir,local:join(reader,'local'),map
  })
  return {...registry,access}
}

function captured(dir,toolDir,role,args,root,request) {
  const local=join(dir,'local')
  const vault=join(dir,'vault')
  const launch=json(dir,'launch')
  const exe=tool(toolDir,role==='server'?0:1)
  assert.deepEqual(launch,{exe,local,vault,args:[
    ...args,'/init',join(root,'init.lua'),'/prefs',join(dir,'empty.prefs'),'/log',join(dir,'game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam','--digests',join(dir,'digests.txt'),
    '--state-digests',join(dir,'state.txt')
  ]})
  return {...json(dir,'process'),request,stdout:text(dir,'stdout.txt'),stderr:text(dir,'stderr.txt'),
    states:text(dir,'state.txt'),digests:text(dir,'digests.txt')}
}

export function targetFor(source) {
  if(source===pins.production)return pins.reproduction
  assert.equal(source,pins.reproduction,'Unknown installation')
  return pins.production
}

export function validatedCapture(root,dir) {
  const request=json(dir,'request')
  const {manifestSha256,replaySha256,map}=request
  const target=targetFor(manifestSha256)
  const manifest=recheck(root,manifestSha256)
  const field=manifest.scenarios.find(f=>f.scenarioFile===request.scenarioFile)
  assert.ok(field && ['arsenic_ford','albatross_cut'].includes(field.id),'Unexpected reconstruction scenario')
  const [item]=matchPlan([{scenario:field.id}],manifest.scenarios)
  const match=checkedFile(dir,'match.lua')
  assert.ok(item.match.equals(readFileSync(match)),'Match bytes changed')
  assert.deepEqual(json(dir,'input'),{...item.request,manifestSha256})
  assert.deepEqual(request,{...item.request,manifestSha256,replaySha256})
  const run=dirname(dir)
  const toolDir=join(run,'tools')
  assert.deepEqual(json(run,'tools'),pins.tools)
  for (const pin of pins.tools)fileMatches(checkedFile(toolDir,pin.name),pin)
  const server=join(dir,'server'),reader=join(dir,'reader')
  const replay=checkedFile(server,'game.scfareplay')
  const receipt=json(dir,'capture')
  assert.deepEqual(receipt,hashFile(replay))
  assert.equal(receipt.sha256,replaySha256)
  const bytes=readFileSync(replay)
  const recording=readReplay(bytes,{profile:'advance-eof'})
  const live=captured(server,toolDir,'server',[
    '--match',match,'--out',server,'--speed','10','--stop-beat','28000'
  ],root,request)
  live.result=json(server,'result')
  const own=captured(reader,toolDir,'reader',[
    '--replay',replay,'--focus','-1','--disk-trace',join(reader,'access.txt'),
    '--blueprint-order',join(reader,'registry.txt')
  ],root,request)
  const evidence=audit(root,manifest,replay,toolDir,reader,map)
  const result=validateTrial(request,live,own,recording)
  const logs={server:notices(text(server,'game.log')),reader:notices(text(reader,'game.log'))}
  const original=json(dir,'verdict')
  const common={label:basename(dir),scenario:map}
  if (original.passed) {
    assert.deepEqual(original,{...common,passed:true,...result,...evidence,logs,replaySha256})
  } else {
    assert.equal(manifestSha256,pins.reproduction)
    assert.deepEqual(original,{...common,passed:false,error:'Missing generated SCM data'})
  }
  return {request,replay,receipt,recording,live,own,target,source:{result,...evidence,logs,original}}
}

export function transfer(root,dir,other,output) {
  for (const path of [root,dir,other]) assert.ok(!isWithin(path,output),'Overlapping output')
  const {request,replay,receipt,recording,live,own,target,source}=validatedCapture(root,dir)
  const {playback,reader,manifest,toolDir}=reopenOnPeer({
    root:other,output,replay,receipt,manifestSha256:target
  })
  const consumer={...request,manifestSha256:target}
  write(output,'identities',{request,consumer,receipt})
  const {map}=request
  const log=notices(text(reader,'game.log'))
  const evidence=audit(other,manifest,replay,toolDir,reader,map)
  const result=validateTransfer(request,live,{...playback,request:consumer},recording)
  const complete={states:own.states===playback.states,checks:own.digests===playback.digests}
  const equal=Object.entries(source.result).every(([k,v])=>isDeepStrictEqual(v,result[k]))
  assert.ok(equal,'Reopened result differs from source')
  fileMatches(replay,receipt)
  recheck(root,request.manifestSha256)
  const report={source,other:{result,...evidence,log},includingShutdown:complete}
  write(output,'report',report)
  return report
}

if(import.meta.main) {
  const args=process.argv.slice(2)
  assert.equal(args.length,4,'Expected <producer tree> <saved case> <other tree> <new output>')
  const report=transfer(...args.map(name=>resolve(name)))
  console.log(report.other.result,report.includingShutdown)
}
