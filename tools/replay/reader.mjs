import { readFileSync } from 'node:fs'
import { win32 } from 'node:path'
import { isDeepStrictEqual as equal } from 'node:util'
import { auditAccess, auditRegistry } from '../access.mjs'
import { checkedFile, hashFile, requireFact } from '../files.mjs'
import { inputList } from '../runtime.mjs'
import { isLaunchProfile } from './header.mjs'
import { isSyrtisPeer } from './syrtis.mjs'
import { notices } from '../trial.mjs'
import { nativeSummary, isNativeCounterLine, samples, coverage } from './comparison.mjs'
import { readReplayResults } from './outcomes.mjs'

const {join} = win32
const generation = '606cdcc464c9d167'
export const folders = ['home','local','roaming','temp','vault','tools']
const files = ['process.json','launch.json','stdout.txt','stderr.txt','game.log','disk.txt',
  'blueprint.txt','state.txt','checks.txt','sync.bin','lanes.csv']

export function command({root,replay,role,output}, windows) {
  const cwd = join(output,role)
  const home = join(cwd,'home')
  const temp = join(cwd,'temp')
  const env = {
    WINDIR:windows,SystemRoot:windows,PATH:join(windows,'System32')+';'+windows,
    HOME:home,USERPROFILE:home,HOMEDRIVE:home.slice(0,2),HOMEPATH:home.slice(2),
    LOCALAPPDATA:join(cwd,'local'),APPDATA:join(cwd,'roaming'),TEMP:temp,TMP:temp,
    SCFA_NET_LOCAL_ADDRESS:'127.0.0.1',SCFA_ONLINE_VAULT:join(cwd,'vault')
  }
  const exe = join(cwd,'tools','headless_x64.exe')
  const args = ['--replay',replay,'--focus','-1','--disk-trace',join(cwd,'disk.txt'),
    '--blueprint-order',join(cwd,'blueprint.txt'),'/init',join(root,'init.lua'),
    '/prefs',join(cwd,'empty.prefs'),'/log',join(cwd,'game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam',
    '--digests',join(cwd,'checks.txt'),'--state-digests',join(cwd,'state.txt'),
    '--sync-dump',join(cwd,'sync.bin'),'--lane-sizes',join(cwd,'lanes.csv')]
  return {cwd,exe,env,args}
}

export function checkMounts(game, root, local, producer) {
  const origin = isSyrtisPeer(producer) && !isLaunchProfile(producer) ? 'game version' : "the launch's record"
  const lines = game.split(/\r?\n/)
  const packages = inputList().filter(file=>file.source==='faf').map(file=>file.path)
  const expected = [...packages,'content'].map(path=>
    "info: DISK: AddSearchPath: '"+join(root,path).toLowerCase()+"', exposed as '/'")
  const hook = join(local,'scfa-re/scfa-'+generation+'/scfa.nx2')
  expected.push("info: DISK: AddSearchPath: '"+hook.toLowerCase()+"', exposed as '/scfa/'")
  requireFact(equal(lines.filter(line=>line.includes('AddSearchPath:')),expected),'Unexpected replay mounts')
  for (const [prefix,exact] of [
    ['info: Engine build:', 'info: Engine build: 3478e16 x64 Release (master, 2026.12.004-522-g3478e16)'],
    ['info: FAF game version ', 'info: FAF game version 3840 (replay), sim fixes 0x1F (' + origin + ')'],
    ['debug: Lua sim environment initialized', 'debug: Lua sim environment initialized with game version 3840, '+
      'game type FAF and at commit hash d0f37b8a19aa1e6986edbe009a43652a25b37ab6']
  ]) requireFact(equal(lines.filter(line=>line.startsWith(prefix)),[exact]),'Incorrect '+prefix)
  return expected
}

export function checkMessages(game, stdout, count, input) {
  const mismatches = game.split(/\r?\n/).filter(line=>/checksum does not match/i.test(line))
  const reported = stdout.split(/\r?\n/).filter(line=>line.includes('DESYNC-LINE'))
  const messages = mismatches.map(line=>{
    const fields = /^warning: Beat (\d+) checksum does not match: ([a-f0-9]{32}) \(sim\) != ([a-f0-9]{32}) \(([^\x00-\x1f\x7f]+)\)\.$/.exec(line)
    requireFact(fields && fields[2]!==fields[3], 'Malformed mismatch warning')
    const beat = Number(fields[1])
    const [, ,computed,stored,source] = fields
    if (source!=='server') {
      const match = input?.recording.producer==='skirmish' && input.reports.some(r=>
        r.beat===beat && r.digest===stored && input.header.sources[r.source]?.name===source)
      requireFact(match,'Unexpected checksum authority')
    }
    return {beat,computed,stored}
  })
  const expected = mismatches.map(line=>line.replace('warning: ','[headless] DESYNC-LINE '))
  requireFact(messages.length===count && equal(reported,expected),'Inconsistent mismatch messages')
  return messages
}

export function checkGeneration(access) {
  requireFact(access.generation===generation,'Simulation resource differs from mounted generation')
  return access
}

export function checkDiagnostics(stdout, stderr) {
  const fatal = /^(?:\s*\[[^\]]+\])*\s*\[?(?:fatal|error|exception|desync(?!-reports\b)|mismatch|crash|timeout|timed out|setup fail(?:ed|ure))\b(?!\s*[:=]\s*(?:false|0+)\b)/i
  const positive = /\b(?:errors?|desync-reports|desyncs?|mismatch(?:es)?|crash|timeout)\s*[:=]\s*(?:0*[1-9]\d*|true)\b|\b0*[1-9]\d*\s+(?:errors?|desyncs?|mismatch(?:es)?)\b/i
  const control = /\[headless\]\s*(?:loaded in\b|GAME-ENDED\b|beats\s*=|VERDICT\b|DESYNC-LINE\b)/i
  for (const [stream, text] of [['stdout',stdout],['stderr',stderr]]) {
    for (const line of text.split(/\r?\n/)) {
      if (control.test(line)) {
        requireFact(stream==='stdout' && line.startsWith('[headless] '),'Unexpected native record on '+stream)
        if (line.startsWith('[headless] DESYNC-LINE ') || isNativeCounterLine(line)) continue
      }
      requireFact(!fatal.test(line) && !positive.test(line),'Native reader error '+line.slice(0,160))
    }
  }
}

function attempt(side, read) {
  try { return read() }
  catch (error) { side.issues.push(error.message) }
}

export async function collect(side, manifest, input) {
  const {cwd,root,replay,env} = side.launch
  const {recording,reports} = input
  const path = name=>checkedFile(cwd,name)
  const text = name=>readFileSync(path(name),'utf8')
  side.files = Object.fromEntries(files.map(name=>[name,attempt(side,()=>hashFile(path(name)))]))
  side.registry = attempt(side,()=>auditRegistry(text('blueprint.txt')))
  side.access = attempt(side,()=>checkGeneration(auditAccess(text('disk.txt'),{
    root,replay,manifest,map:recording.terrain,local:env.LOCALAPPDATA,toolDir:join(cwd,'tools')
  })))
  const game = attempt(side,()=>text('game.log')) ?? ''
  const stdout = attempt(side,()=>text('stdout.txt')) ?? ''
  side.mounts = attempt(side,()=>checkMounts(game,root,env.LOCALAPPDATA,recording.producer))
  side.warnings = attempt(side,()=>notices(game))
  attempt(side,()=>checkDiagnostics(stdout,text('stderr.txt')))
  side.native = attempt(side,()=>nativeSummary(stdout,side.process.exit,recording.armies,recording.advances))
  if (!side.native) return
  const {end,beats,desyncs,mismatches} = side.native
  side.messages = attempt(side,()=>checkMessages(game,stdout,mismatches,input))
  for (const [lane,file,interval] of [['states','state.txt',1],['checks','checks.txt',50]]) {
    side[lane] = attempt(side,()=>samples(text(file),interval,beats))
    if (!side[lane]?.complete) side.issues.push('Incomplete or malformed '+lane)
  }
  if (end===null) side.issues.push('No verified end')
  if (recording.control && end!==recording.control.end) side.issues.push('Reader end differs from declared control end')
  side.reports = coverage(reports,recording.sources,end ?? beats-3,side.checks?.values ?? [],end===null)
  try {
    const armies = recording.playerArmies ?? input.header.armies.map(a=>a.id+1)
    side.results = await readReplayResults(path('sync.bin'),path('lanes.csv'),{armies,readerBeats:beats,end})
    requireFact(side.results.totalDesyncs===desyncs,'Desync lanes disagree with native summary')
    if (side.results.missing.length) side.issues.push('Missing final result for armies '+side.results.missing.join(', '))
  } catch (error) {
    side.issues.push(error.message)
  }
}
