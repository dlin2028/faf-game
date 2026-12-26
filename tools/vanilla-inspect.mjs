import {readLocalFile, readReplay} from './replay.mjs'
import {Reader, ReplayError, fail, scrKeys, sha256} from './replay/binary.mjs'
import {readCommands} from './replay/commands.mjs'
import {readStream} from './vanilla/stream.mjs'

const approved='dc5210132d508f3e335bfc28673613a7cfd1b787cb8ebc43e8b94eddd86050bc'
const version='v1.60.   6'
const isTable=value=>value!==null && typeof value==='object'

function compareSignature(bytes) {
  try {
    readReplay(bytes)
  } catch(error) {
    if(error instanceof ReplayError && error.code==='SIGNATURE' && error.offset===21){
      return {code:error.code,offset:error.offset}
    }
    throw error
  }
  fail('UNEXPECTED_ACCEPTANCE',0,'unexpected reader acceptance')
}

function check(condition,code,offset) {
  if(!condition)fail(code,offset,'unsupported observation')
}

function readRoster(r,scenario,name) {
  const at=r.pos
  check(r.u8()===4,'ARMIES',at)
  const standard=scenario.Configurations?.standard
  const teams=standard?.teams
  check(isTable(teams) && scrKeys(teams).length===1 && scrKeys(teams)[0]===1,'ROSTER',at)
  const starts=teams[1]?.armies
  const extra=standard?.customprops?.ExtraArmies
  check(isTable(starts) && typeof extra==='string','ROSTER',at)
  const labels=Object.values(starts)
  const civilians=extra.trim().split(/\s+/)
  check(labels.length===4 && scrKeys(starts).every(i=>Number.isInteger(i) && i>=1 && i<=4) &&
    labels.every(label=>typeof label==='string' && label) &&
    civilians.length===2 && new Set([...labels,...civilians]).size===6,'ROSTER',at)
  const seen=new Set(),spots=new Set(),armies=[]
  for(let i=0;i<4;i++){
    const offset=r.pos
    const setup=r.blob()
    const human=i===1,civilian=i>=2
    check(isTable(setup) && setup.Human===human && setup.Civilian===civilian &&
      typeof setup.AIPersonality==='string' && !!setup.AIPersonality===(i===0),'ARMY',offset)
    const label=setup.ArmyName
    check(!seen.has(label) && (civilian ? label===civilians[i-2] : labels.includes(label)),'ROSTER',offset)
    seen.add(label)
    check(Number.isInteger(setup.StartSpot) && Object.hasOwn(starts,setup.StartSpot),'START',offset)
    if(!civilian)spots.add(setup.StartSpot)
    check(typeof setup.PlayerName==='string' && !!setup.PlayerName &&
      (setup.PlayerName===name)===human,'ROSTER',offset)
    if(human)check(r.u8()===0,'AUTHORITY',r.pos-1)
    check(r.u8()===255,'AUTHORITY',r.pos-1)
    armies.push({sources:human?[0]:[]})
  }
  return {armies,distinctParticipantStarts:spots.size===2}
}

function readSetup(r) {
  r.literal('\r\n\0Replay v1.9\r\n')
  const at=r.pos
  const terrain=r.z()
  check(/^\/maps\/([a-z0-9_]+)\/\1\.scmap$/i.test(terrain),'TERRAIN',at)
  r.literal('\r\n')
  const legacy=r.bytes[r.pos]===0
  r.literal(legacy?'\0':'\x1a\0')
  const modsAt=r.pos
  const mods=r.blob(true)
  check(mods===null || isTable(mods) && !Object.keys(mods).length,'MODS',modsAt)
  const sceneAt=r.pos
  const scenario=r.blob()
  check(isTable(scenario) && scenario.map===terrain && isTable(scenario.Options),'SCENARIO',sceneAt)
  const options=scenario.Options
  const filename=terrain.slice(0,-6)
  const scenarioPath=filename+'_scenario.lua'
  const requested=options.ScenarioFile
  check(typeof requested==='string' && /^[\x20-\x7e]+$/.test(requested) &&
    requested.toLowerCase()===scenarioPath.toLowerCase(),'SCENARIO',sceneAt)
  const scenarioFilename=requested===scenarioPath?'exact':'ascii-case-only'
  for(const [path,extension] of [[scenario.script,'_script.lua'],[scenario.save,'_save.lua']]){
    check(path===filename+extension,'SCENARIO',sceneAt)
  }
  check(options.CheatsEnabled==='false','CHEATS',sceneAt)
  const timeout=options.Timeouts
  check(typeof timeout==='string' && /^-?\d+$/.test(timeout) &&
    Number(timeout)>=-2147483648 && Number(timeout)<=2147483647,'TIMEOUT',sceneAt)
  const sourcesAt=r.pos
  check(r.u8()===1,'SOURCES',sourcesAt)
  const name=r.z()
  check(name.length>0,'SOURCES',sourcesAt)
  const timeoutBudget=r.i32()
  check(r.flag()===0,'CHEATS',r.pos-1)
  const {armies,distinctParticipantStarts}=readRoster(r,scenario,name)
  r.i32()
  return {
    header:{format:'1.9',separatorBytes:legacy?3:4,scenarioFilename,commandOffset:r.pos,humans:1,computers:1,
      civilians:2,sources:1,controlledArmies:1,distinctParticipantStarts,sameTimeout:timeoutBudget===Number(timeout)},
    authority:{sources:[{timeoutBudget}],armies}
  }
}

function compareCommandPolicy(r,authority,stream) {
  const request=stream.commands.find(command=>command.kind==='self-destruct-request')
  const profile={profile:'advance-eof',producer:'skirmish'}
  try {
    readCommands(r,authority,profile,at=>fail('UNSUPPORTED',at,'unsupported record'))
  } catch(error) {
    if(error instanceof ReplayError && error.code==='UNSUPPORTED' && error.offset===request?.offset){
      return {code:error.code,offset:error.offset}
    }
    throw error
  }
  if(request)fail('UNEXPECTED_ACCEPTANCE',request.offset,'unexpected command policy acceptance')
  return null
}

export function inspectVanilla(bytes) {
  const result={playbackAuthorized:false}
  let stage='signature'
  try {
    const r=new Reader(bytes)
    r.literal('Supreme Commander '+version+'\0')
    result.version=version
    result.rejection=compareSignature(bytes)
    stage='header'
    const {header,authority}=readSetup(r)
    result.header=header
    stage='commands'
    const army=authority.armies.findIndex(entry=>entry.sources.length)
    const stream=readStream(r,army)
    const comparison=new Reader(bytes,header.commandOffset)
    result.skirmishCommandRejection=compareCommandPolicy(comparison,authority,stream)
    result.stream=stream
  } catch(error) {
    if(!(error instanceof ReplayError))throw error
    result.stopped={stage,code:error.code,offset:error.offset}
  }
  return result
}

export function inspectFile(args) {
  const rejected={playbackAuthorized:false,stopped:{stage:'input',code:'INPUT'}}
  if(args.length!==1 || args[0].startsWith('-'))return rejected
  try {
    const bytes=readLocalFile(args[0])
    if(sha256(bytes)!==approved)return rejected
    const result=inspectVanilla(bytes)
    if(sha256(bytes)!==approved || sha256(readLocalFile(args[0]))!==approved)return rejected
    return {...result,bytes:bytes.length,sha256:approved}
  } catch {
    return rejected
  }
}

if(import.meta.main){
  const result=inspectFile(process.argv.slice(2))
  console.log(JSON.stringify(result))
  if(result.stopped)process.exitCode=1
}
