import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { auditRegistry } from '../../../../tools/access.mjs'
import { access, compare, recording, roles, serverResult, warnings } from '../../../../tools/atlas-evidence.mjs'
import { summarize } from '../../../../tools/atlas-trials.mjs'
import { samples } from '../../../../tools/construction-evidence.mjs'
import { checkedFile, fileMatches, freshDirectory, sha256 } from '../../../../tools/files.mjs'
import { matrixPlan, matrixSize } from '../../../../tools/matrix.mjs'
import { recheck } from '../../../../tools/package.mjs'
import { readReplay, ReplayError } from '../../../../tools/replay.mjs'
import { engineCommit, gameRevision } from '../../../../tools/runtime.mjs'
import { markers } from '../../../atlas/trials/report.mjs'
import edition from '../../../forms/sim-29/edition.json' with {type:'json'}
import pins from '../../../reproduction/pins.json' with {type:'json'}
import settings from '../T01/settings.json' with {type:'json'}

const manifestSha256 = edition.manifest_sha256
const text = (dir,file)=>readFileSync(checkedFile(dir,file),'utf8')
const json = (dir,file)=>JSON.parse(text(dir,file))
const pilot = ['matrix-base','matrix-ai-techcheat','matrix-n1','matrix-n8','matrix-s12-1','matrix-s22-2']
const categories = ['checksum','missingMesh','selector','aiFault','preferences','discardedObject','locationLookup','otherFault','otherWarning']

export function checkLaunch(launch,{base,toolDir,root,role,limit}) {
  const dir = join(base,role)
  const server = role==='server'
  const result = join(base,'result')
  const exe = join(toolDir,server?'server_x64.exe':'headless_x64.exe')
  const command = server
    ? ['--match',join(base,'match.lua'),'--out',result,'--speed','10','--stop-beat',String(limit)]
    : ['--replay',join(result,'game.scfareplay'),'--focus','-1','--disk-trace',join(dir,'access.txt'),
      '--blueprint-order',join(dir,'registry.txt'),'/log',join(dir,'reader.log')]
  command.push('/init',join(root,'init.lua'),'/prefs',join(dir,'empty.prefs'),'/nosound','/nosteam',
    '/notelemetry','/nobugreport','--digests',join(dir,'checks.txt'),'--state-digests',join(dir,'states.txt'))
  const {SystemRoot,windir} = process.env
  const env = {SystemRoot,windir,USERPROFILE:dir,TEMP:dir,TMP:dir,LOCALAPPDATA:join(dir,'local'),
    APPDATA:join(dir,'app'),SCFA_ONLINE_VAULT:join(dir,'vault')}
  assert.deepEqual(launch,{exe,command,env},role+' launch')
}

function processEvidence(context,role) {
  const {base,trial} = context
  const dir = join(base,role)
  checkLaunch(json(dir,'launch.json'),{...context,role,limit:trial.request.limit})
  assert.deepEqual(json(dir,'process.json'),{status:0},role+' process')
  const stdout = text(dir,'stdout.txt')
  const stderr = text(dir,'stderr.txt')
  const log = text(base,role==='server'?'result/server.log':'reader/reader.log')
  const combined = [log,stdout,stderr].join('\n')
  const groups = warnings(combined)
  const counts = markers(combined)
  assert.equal(Object.values(groups).reduce((a,b)=>a+b,0),counts.warnings)
  const archetypes = roles(log,trial)
  const marker = {test:trial.label,process:role,archetypes:archetypes.join(','),...counts}
  for (const key of categories) marker[key] = groups[key] ?? 0
  return {stdout,states:text(dir,'states.txt'),checks:text(dir,'checks.txt'),archetypes,groups,marker}
}

function inspect({root,out,manifest,files,tools},trial,failed) {
  const {label,profile,request,match} = trial
  const base = join(out,label)
  const toolDir = dirname(json(base,'server/launch.json').exe)
  assert(tools.includes(toolDir),'Unknown worker')
  const inputs = ['.scmap','_scenario.lua','_save.lua','_script.lua'].map(suffix=>{
    const file = files.get('content'+request.map.slice(0,-6)+suffix)
    assert(file.source==='maps' && file.reference===profile.id)
    return file
  })
  assert.deepEqual(json(base,'input.json'),{...request,order:profile.order,inputs,manifestSha256})
  assert(readFileSync(checkedFile(base,'match.lua')).equals(match),'Changed match')
  const context = {root,base,toolDir,trial}
  const live = processEvidence(context,'server')
  const server = serverResult(trial,json(base,'result/result.json'))
  const replay = checkedFile(base,'result/game.scfareplay')
  const capture = json(base,'capture.json')
  fileMatches(replay,capture)
  const bytes = readFileSync(replay)
  assert.deepEqual(capture,{bytes:bytes.length,sha256:sha256(bytes)})
  const stream = recording(trial,bytes,capture)
  fileMatches(replay,capture)
  const issue = stream.issues?.[0]
  const diagnostic = issue ? 'raw byte '+issue.offset+' ('+issue.code+') '+issue.message : '-'
  if (issue) {
    assert.throws(()=>readReplay(bytes,{profile:'advance-eof'}),
      error=>error instanceof ReplayError && error.message===diagnostic)
  }
  const row = {case:label,scenario:profile.id,map:request.map,slots:request.players.length,
    warnings:{server:live.groups},passed:!failed,server,archetypes:live.archetypes,recording:capture}
  const cache = [live.marker]
  const tags = settings.options.filter(o=>o.default!==request.options[o.key])
  assert(tags.length<=1)
  const override = tags[0]?.key ?? '-'
  const seats = key=>request.players.map(p=>p[key]).join(',')
  const run = {test:label,field:profile.case,seed:request.seed,limit:request.limit,slots:row.slots,
    order:stream.order.join(','),factions:seats('faction'),teams:seats('team'),opponents:seats('personality'),
    archetypes:row.archetypes.join(','),override,wire_value_json:tags.length?JSON.stringify(request.options[override]):'-',
    match_sha256:request.matchSha256,recording_sha256:capture.sha256,bytes:capture.bytes,
    flag:Number(request.options.CheatsEnabled==='true'),header_diagnostic:diagnostic,
    header_issues:stream.issues?.map(r=>r.message).join('|')??'-',advances:stream.advances,
    server_status:0,reader_status:failed?'-':0,passed:row.passed}
  const reports = stream.reports.map(r=>({test:label,beat:r.beat,prior_advances:r.priorAdvances,digest:r.digest}))
  if (failed) {
    assert(issue)
    assert(!existsSync(join(base,'reader')))
    row.error = diagnostic
  } else {
    const reader = processEvidence(context,'reader')
    assert.deepEqual(reader.archetypes,live.archetypes)
    row.warnings.reader = reader.groups
    cache.push(reader.marker)
    row.stream = stream
    row.coverage = compare(trial,stream,live,reader)
    row.access = access(text(base,'reader/access.txt'),{
      root,manifest,replay,toolDir,local:join(base,'reader/local')
    },trial)
    row.registry = auditRegistry(text(base,'reader/registry.txt'))
    const {states,checks,extraStates,extraChecks} = row.coverage
    Object.assign(run,{states,checks,extra_states:extraStates,extra_checks:extraChecks,
      states_sha256:sha256(samples(live.states,states,1).join('\n')+'\n')})
  }
  assert.deepEqual(json(base,'verdict.json'),row,'Case verdict '+label)
  return {row,run,cache,reports}
}

export function verifyBatch(root,manifest,out,attempt) {
  assert(['pilot','repeat','first','full'].includes(attempt))
  const trials = matrixPlan(['pilot','repeat'].includes(attempt)?pilot:[])
  const identity = json(out,'profile.json')
  assert.match(identity.node,/^v24\.\d+\.\d+$/)
  assert.deepEqual(identity,{node:identity.node,engine:engineCommit,faf:gameRevision,manifestSha256,
    tools:pins.tools,root,mode:'matrix',cases:trials.map(t=>t.label)})
  const tools = [join(out,'tools1'),join(out,'tools2')]
  for (const toolDir of tools) for (const pin of pins.tools) fileMatches(checkedFile(toolDir,pin.name),pin)
  const files = new Map(manifest.files.map(f=>[f.path,f]))
  const failed = {pilot:'matrix-s12-1',first:'matrix-s21-1'}[attempt]
  const facts = trials.map(trial=>inspect({root,out,manifest,files,tools},trial,trial.label===failed))
  const rows = facts.map(f=>f.row)
  const summary = summarize(rows,false,matrixSize)
  summary.status = Number(!summary.passed)
  assert.deepEqual(json(out,'summary.json'),{identity,...summary,rows})
  assert.deepEqual(summary.failures,failed?[failed]:[])
  return {facts,summary,node:identity.node}
}

function tsv(rows) {
  const keys = Object.keys(rows[0])
  const lines = rows.map(row=>{
    assert.deepEqual(Object.keys(row),keys)
    const cells = Object.values(row)
    assert(cells.every(v=>v!=null && String(v).length && !/[\t\r\n]/.test(String(v))))
    return cells.join('\t')
  })
  return [keys.join('\t'),...lines].join('\n')+'\n'
}

export function report(root,first,second,previous,full,output) {
  const manifest = recheck(root,manifestSha256)
  const prior = [
    verifyBatch(root,manifest,first,'pilot'),
    verifyBatch(root,manifest,second,'repeat'),
    verifyBatch(root,manifest,previous,'first')
  ]
  const {facts,summary,node} = verifyBatch(root,manifest,full,'full')
  assert(prior.every(batch=>batch.node===node))
  const attempts = prior.flatMap(({facts},i)=>facts.map(({run,cache})=>({
    attempt:i+1,test:run.test,match_sha256:run.match_sha256,recording_sha256:run.recording_sha256,bytes:run.bytes,
    header_diagnostic:run.header_diagnostic,header_issues:run.header_issues,server_status:run.server_status,reader_status:run.reader_status,
    server_warnings:cache[0].warnings,reader_warnings:cache[1]?.warnings??'-',passed:run.passed,
    states:run.states??'-',checks:run.checks??'-'
  })))
  const tables = {
    attempts, runs:facts.map(f=>f.run), reports:facts.flatMap(f=>f.reports), markers:facts.flatMap(f=>f.cache),
    access:facts.map(({row})=>({test:row.case,registry:row.registry.registrations,generation:row.access.generation,
      content:row.access.content,models:row.access.models,commanders:row.access.commanders.join(','),...row.access.operations}))
  }
  const directory = freshDirectory(output,[root,first,second,previous,full])
  const digests = {}
  for (const [name,rows] of Object.entries(tables)) {
    const text = tsv(rows)
    digests[name] = sha256(text)
    writeFileSync(join(directory,name+'.tsv'),text,{flag:'wx'})
  }
  const evidence = {edition:'sim-29',manifestSha256,node,tools:pins.tools,attempts:prior.map(b=>b.summary),summary,digests}
  writeFileSync(join(directory,'summary.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
  return summary
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  assert.equal(args.length,6,'Use report.mjs INSTALLATION FIRST_PILOT SECOND_PILOT FIRST_FULL SECOND_FULL NEW_DIRECTORY')
  console.log(report(...args.map(arg=>resolve(arg))))
}
