import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { constants, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { scenarios } from '../generators/maps.mjs'
import { auditRegistry } from './access.mjs'
import { plan, serverResult, recording, compare, warnings, access, roles, t02 } from './atlas-evidence.mjs'
import { checkedFile, fileMatches, freshDirectory, hashFile } from './files.mjs'
import { matrixPlan, matrixSize } from './matrix.mjs'
import { readReplay, ReplayError } from './replay.mjs'
import pins from '../spec/reproduction/pins.json' with { type:'json' }
import { recheck } from './package.mjs'
import { engineCommit, gameRevision, inputList, mountFile, project, readTable, validateScenarios } from './runtime.mjs'

const source = join(project,'.tools-build/src')
const names = ['server_x64.exe','headless_x64.exe','scfa-lua.nx2']
const save = (path,value) => writeFileSync(path,value,{flag:'wx'})
function report(path, value) {
  const serialized = JSON.stringify(value,null,2)+'\n'
  save(path,serialized)
  return serialized
}
const text = (dir,name) => readFileSync(checkedFile(dir,name),'utf8')
const usage = 'node tools/atlas-trials.mjs [--duel | --matrix] INSTALLATION NEW_RUN_DIRECTORY MANIFEST_SHA256 [case ...]'

function prepare(root, output, sha256, trials, mode, plan) {
  const manifest = recheck(root,sha256)
  assert.equal(manifest.engine,engineCommit)
  assert.equal(manifest.faf,gameRevision)
  assert.deepEqual(manifest.scenarios,validateScenarios(scenarios))
  const files = new Map(manifest.files.map(f => [f.path,f]))
  for (const pin of inputList()) assert.deepEqual(files.get(pin.path),pin)
  assert.deepEqual(readFileSync(checkedFile(root,'init.lua')),mountFile())
  const out = freshDirectory(output,[root,source])
  const builds = readTable('fixtures/L02/builds')
  const tools = names.map(name => {
    const pin = hashFile(checkedFile(source,name))
    assert.equal(pin.sha256, builds.find(p => p.program === name)?.sha256, 'Unapproved tool ' + name)
    return {name,...pin}
  })
  if (mode==='matrix' || mode==='starts') assert.deepEqual(tools,pins.tools,'Atlas tool pins changed')
  const identity = {node:process.version, engine:manifest.engine, faf:manifest.faf, manifestSha256:sha256,
    tools, root, mode, cases:trials.map(t => t.label ?? t.profile.case), ...(plan ? {plan} : {})}
  report(join(out,'profile.json'),identity)
  return {root, out, manifest, files, identity}
}

async function launch(dir, exe, init, args, timed) {
  const {SystemRoot,windir} = process.env
  const env = {SystemRoot,windir,USERPROFILE:dir,TEMP:dir,TMP:dir,
    LOCALAPPDATA:freshDirectory(join(dir,'local')), APPDATA:freshDirectory(join(dir,'app')),
    SCFA_ONLINE_VAULT:freshDirectory(join(dir,'vault'))}
  const command = [...args,'/init',init,'/prefs',join(dir,'empty.prefs'),'/nosound','/nosteam','/notelemetry',
    '/nobugreport','--digests',join(dir,'checks.txt'),'--state-digests',join(dir,'states.txt')]
  report(join(dir,'launch.json'),{exe,command,env})
  const options = {cwd:dir,env,windowsHide:true,timeout:180000,maxBuffer:32 * 1024 * 1024}
  const start = performance.now()
  const {error,stdout,stderr} = await new Promise(done => {
    const child = execFile(exe,command,options,(error,stdout,stderr) => done({error,stdout,stderr}))
    child.stdin.end()
  })
  const timing = timed ? {elapsedMs: Math.round(performance.now() - start)} : {}
  report(join(dir,'process.json'),{status:error ? error.code : 0,signal:error?.signal,error:error?.message,...timing})
  save(join(dir,'stdout.txt'),stdout)
  save(join(dir,'stderr.txt'),stderr)
  if (error) throw error
  return {stdout,stderr,checks:text(dir,'checks.txt'),states:text(dir,'states.txt')}
}

async function runPair(context, toolDir, trial, base, row) {
  const {root,manifest,files,identity} = context
  const starts = identity.mode === 'starts'
  const {profile,request,match} = trial
  const init = checkedFile(root,'init.lua')
  const input = join(base,'match.lua')
  const map = request.map.slice(0,-6)
  const inputs = ['.scmap','_scenario.lua','_save.lua','_script.lua'].map(suffix => {
    const pin = files.get('content' + map + suffix)
    assert(pin?.source === 'maps' && pin.reference === profile.id, 'Missing atlas input ' + suffix)
    return pin
  })
  save(input,match)
  report(join(base,'input.json'),{...request,order:profile.order,inputs,manifestSha256:identity.manifestSha256})
  function verify() {
    for (const pin of identity.tools) fileMatches(checkedFile(toolDir,pin.name),pin)
    fileMatches(checkedFile(base,'match.lua'),{bytes:match.length,sha256:request.matchSha256})
    for (const pin of [...inputs,files.get('init.lua')]) fileMatches(checkedFile(root,pin.path),pin)
    assert.equal(hashFile(checkedFile(root,'manifest.json')).sha256,identity.manifestSha256)
  }
  const result = join(base,'result')
  const server = freshDirectory(join(base,'server'))
  verify()
  const live = await launch(server,join(toolDir,names[0]),init,[
    '--match',input,'--out',result,'--speed','10','--stop-beat',String(request.limit)
  ],starts)
  verify()
  const serverLog = text(result,'server.log')
  row.warnings.server = warnings([serverLog,live.stdout,live.stderr].join('\n'))
  row.server = serverResult(trial,JSON.parse(text(result,'result.json')))
  row.archetypes = roles(serverLog,trial)
  const replay = checkedFile(result,'game.scfareplay')
  row.recording = hashFile(replay)
  if (trial.mode==='matrix') report(join(base,'capture.json'),row.recording)
  const bytes = readFileSync(replay)
  const stream = recording(trial,bytes,row.recording)
  if (starts && stream.issues) {
    const issue = stream.issues[0]
    assert.throws(() => readReplay(bytes,{profile:'advance-eof'}), error =>
      error instanceof ReplayError && error.code === issue.code && error.offset === issue.offset &&
      error.message === 'raw byte ' + issue.offset + ' (' + issue.code + ') ' + issue.message)
    row.ordinaryRejection = {code:issue.code,offset:issue.offset}
  }
  fileMatches(replay,row.recording)
  row.stream = stream
  const reader = freshDirectory(join(base,'reader'))
  const playback = await launch(reader,join(toolDir,names[1]),init,[
    '--replay',replay,'--focus','-1','--disk-trace',join(reader,'access.txt'),
    '--blueprint-order',join(reader,'registry.txt'),'/log',join(reader,'reader.log')
  ],starts)
  fileMatches(checkedFile(result,'game.scfareplay'),row.recording)
  verify()
  const readerLog = text(reader,'reader.log')
  row.warnings.reader = warnings([readerLog,playback.stdout,playback.stderr].join('\n'))
  assert.deepEqual(roles(readerLog,trial),row.archetypes,'AI archetypes differ')
  row.coverage = compare(trial,stream,live,playback)
  row.access = access(text(reader,'access.txt'),{root,manifest,replay,toolDir,local:join(reader,'local')},trial)
  row.registry = auditRegistry(text(reader,'registry.txt'))
  if (trial.reference) row.t02 = t02(trial,live)
}

function comparison(rows) {
  function lane(name) {
    const totals = {expected:0, matched:0, identicalCases:0, firstDifferences:{}}
    for (const row of rows) {
      const {expected,matched,first} = row.t02[name]
      totals.expected += expected
      totals.matched += matched
      if (first) {
        const counts = totals.firstDifferences
        counts[first.index] = (counts[first.index] ?? 0) + 1
      } else totals.identicalCases++
    }
    return totals
  }
  const identicalCases = rows.filter(r=>!r.t02.states.first && !r.t02.checks.first).length
  return {compared:rows.length, identicalCases, states:lane('states'), checks:lane('checks')}
}

export function summarize(rows, duel = false, size = 54) {
  assert(rows.length > 0 && rows.every(r => typeof r.passed === 'boolean'), 'Missing or invalid trial verdict')
  const passed = rows.filter(r => r.passed)
  const total = (records,count) => records.reduce((sum,r) => sum + count(r),0)
  const warnings = {server:{}, reader:{}}
  for (const row of rows) for (const who of ['server','reader']) {
    for (const [group,n] of Object.entries(row.warnings[who] ?? {})) {
      warnings[who][group] = (warnings[who][group] ?? 0) + n
    }
  }
  return {
    scope:rows.length === size ? 'full' : 'subset', passed:passed.length === rows.length,
    requested:{cases:rows.length,slots:total(rows,r=>r.slots)},
    matched:{cases:passed.length,slots:total(passed,r=>r.slots),states:total(passed,r=>r.coverage.states),
      checks:total(passed,r=>r.coverage.checks)},
    warnings, failures:rows.filter(r=>!r.passed).map(r=>r.case),
    ...(duel ? {t02:comparison(passed)} : {})
  }
}

export function parseArgs(args) {
  const mode = args[0]==='--duel' ? 'duel' : args[0]==='--matrix' ? 'matrix' : 'capacity'
  const [installation,output,digest,...labels] = mode==='capacity' ? args : args.slice(1)
  assert(installation && output && !installation.startsWith('-') && !output.startsWith('-') &&
    /^[a-f0-9]{64}$/i.test(digest),usage)
  const trials = mode==='matrix' ? matrixPlan(labels) : plan(labels,mode==='duel')
  return {mode,installation,output,digest:digest.toLowerCase(),trials}
}

export async function runStartGroup(args) {
  const { startRequest } = await import('./start-plan.mjs')
  return runAtlas(startRequest(args))
}

async function runAtlas({mode,installation,output,digest,trials,plan}) {
  const duel = mode==='duel'
  assert.equal(process.platform,'win32')
  assert.equal(process.versions.node.split('.')[0],'24')
  const paths = [installation,output].map(p=>resolve(p))
  for (const path of paths) assert.match(path,/^[a-z]:\\[\x20-\x7e]+$/i,'Expected a local ASCII path')
  const context = prepare(...paths,digest,trials,mode,plan)
  const {root,out,identity} = context
  const rows = []
  const queue = trials.entries()
  const started = performance.now()
  async function worker(index) {
    const toolDir = freshDirectory(join(out,'tools'+index))
    for (const pin of identity.tools) {
      const target = join(toolDir,pin.name)
      copyFileSync(checkedFile(source,pin.name),target,constants.COPYFILE_EXCL)
      fileMatches(target,pin)
    }
    for (const [i,trial] of queue) {
      const {profile:p,request} = trial
      const label = identity.cases[i]
      const base = freshDirectory(join(out,label))
      const row = {case:label,scenario:p.id,map:request.map,slots:request.players.length,warnings:{},passed:false}
      try {
        await runPair(context,toolDir,trial,base,row)
        row.passed = true
        console.log(label,p.id,'through beat',row.server.lastBeat,'seats',row.stream.order.join(','),'warnings',row.warnings)
      } catch (error) {
        row.error = error.message
        console.error(label,p.id,row.error)
      }
      const serialized = report(join(base,'verdict.json'),row)
      rows[i] = mode === 'starts' ? JSON.parse(serialized) : row
    }
  }
  const workers = Math.min(2,trials.length)
  await Promise.all(Array.from({length:workers},(_,i)=>worker(i+1)))
  const summary = summarize(rows,duel,mode==='matrix' ? matrixSize : 54)
  if (mode === 'starts') {
    summary.elapsedMs = Math.round(performance.now() - started)
    summary.workers = workers
    summary.scope = plan.group === 'pilot' ? 'pilot' : 'group'
  }
  try {
    recheck(root,identity.manifestSha256)
  } catch (error) {
    summary.passed = false
    summary.installationError = error.message
  }
  summary.status = !summary.passed ? 1 : duel && summary.t02.identicalCases < trials.length ? 2 : 0
  report(join(out,'summary.json'),{identity,...summary,rows})
  console.dir(summary,{depth:null})
  return summary.status
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage + '\nOmit labels to run all 54 Atlas fields or all 265 matrix cases.' +
      '\nUse --duel for two-seat T02 comparisons or --matrix for standalone settings and AI starts.' +
      '\nExit 0 for matching results, 1 for failed trials or invalid inputs, 2 for T02 differences.')
  }
  else {
    try {
      process.exitCode = await runAtlas(parseArgs(args))
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
