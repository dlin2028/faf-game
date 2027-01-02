import { execFileSync, spawnSync } from 'node:child_process'
import {
  closeSync, constants, copyFileSync, lstatSync, mkdirSync, openSync, readdirSync,
  realpathSync, writeFileSync
} from 'node:fs'
import { basename, dirname, join, parse, relative, sep } from 'node:path'
import { performance } from 'node:perf_hooks'
import pins from '../spec/reproduction/pins.json' with {type:'json'}
import { checkedFile, fileMatches, freshDirectory, hashFile, requireFact } from './files.mjs'
import { arsenicProfile } from './evidence.mjs'
import { recheck } from './package.mjs'
import { readLocalFile } from './replay.mjs'
import { isOrderProfile } from './replay/syrtis.mjs'
import { compareReadings } from './replay/comparison.mjs'
import { collect, command, folders } from './replay/reader.mjs'
import { edition, fieldIdentity, readRecording, resolvePaths, usage } from './replay/selection.mjs'
import { project } from './runtime.mjs'
import { syrtisProvider } from './neroxis-field.mjs'

const save = (path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const bin = 'headless_x64.exe'
const lua = 'scfa-lua.nx2'
const tools = [bin,lua].map(name=>pins.tools.find(row=>row.name===name))
const windows = process.env.SystemRoot

function localDrives() {
  requireFact(/^[a-z]:\\/i.test(windows),'Expected a local Windows system directory')
  const app = join(windows,'System32/WindowsPowerShell/v1.0/powershell.exe')
  const script = 'foreach ($d in [IO.DriveInfo]::GetDrives()) { if ($d.DriveType -in 2,3,6) { $d.Name.Substring(0,2) } }'
  const drives = execFileSync(app,['-NoLogo','-NonInteractive','-NoProfile','-Command',script],
    {encoding:'utf8',windowsHide:true,timeout:15000})
  return drives.trim().split(/\r?\n/)
}

function location(path, kind) {
  const {root} = parse(path)
  const parts = relative(root,path).split(sep)
  let folder = root
  for (const [i,part] of parts.entries()) {
    folder = join(folder,part)
    const stat = lstatSync(folder,{throwIfNoEntry:false})
    if (!stat && kind==='new') return
    const file = kind==='file' && i===parts.length-1
    requireFact(stat && !stat.isSymbolicLink() &&
      (file ? stat.isFile() && stat.nlink===1 : stat.isDirectory()) &&
      realpathSync.native(folder).toLowerCase()===folder.toLowerCase(), 'Missing or redirected path '+folder)
  }
  requireFact(kind!=='new','Choose a fresh output directory')
}

function checkTools(folder, copied=false) {
  location(folder,'directory')
  for (const tool of tools) {
    const path = join(folder,tool.name)
    location(path,'file')
    fileMatches(path,tool)
  }
  if (copied) {
    for (const entry of readdirSync(folder)) {
      if (entry==='scfa_diag.log') location(join(folder,entry),'file')
      else requireFact(entry===bin || entry===lua,'Unexpected reader file '+entry)
    }
  }
}

function checkRecording(path, expected) {
  location(path,'file')
  fileMatches(path,expected)
}

function checkInstall(root, hash) {
  location(root,'directory')
  location(join(root,'manifest.json'),'file')
  const manifest = recheck(root,hash)
  for (const row of manifest.files) {
    requireFact(lstatSync(join(root,row.path)).nlink===1,'Linked installation file '+row.path)
  }
  const log = join(root,'bin/scfa_diag.log')
  if (lstatSync(log,{throwIfNoEntry:false})) location(log,'file')
  return manifest
}

export function readerEdition(hash) {
  const field = syrtisProvider(hash)
  if (field) {
    const build = field.revision.slice('reproduction-'.length, -'-syrtis'.length)
    return { build, launcher: hash === field.pins.player ? 'Neroxis Player' : 'Neroxis Independent' }
  }
  for (const build of ['sim-107','sim-108']) {
    if (hash === arsenicProfile(build).pins.independent) return {build,launcher:'Independent'}
  }
  return edition(hash)
}

function installed(paths, role, input) {
  const root = paths[role]
  location(root,'directory')
  const file = checkedFile(root,'manifest.json')
  location(file,'file')
  const hash = hashFile(file).sha256
  const installation = {...readerEdition(hash),manifest:hash}
  const manifest = checkInstall(root,hash)
  const field = fieldIdentity(manifest,input.header,input.recording.producer)
  return {role,root,installation,field,issues:[]}
}

function directories(paths, side) {
  const cfg = command({...paths,...side},windows)
  const {cwd} = cfg
  mkdirSync(cwd)
  for (const name of folders) mkdirSync(join(cwd,name))
  checkTools(paths.tools)
  for (const {name} of tools) {
    copyFileSync(join(paths.tools,name),join(cwd,'tools',name),constants.COPYFILE_EXCL)
  }
  return cfg
}

function execute({exe,cwd,args,env}) {
  const opened = []
  function sink(name) {
    const fd = openSync(join(cwd,name),'wx')
    opened.push(fd)
    return fd
  }
  try {
    const stdio = ['ignore',sink('stdout.txt'),sink('stderr.txt')]
    const start = performance.now()
    const run = spawnSync(exe,args,{env,cwd,stdio,timeout:7200000,windowsHide:true})
    return {pid:run.pid ?? null,exit:run.status,signal:run.signal,error:run.error?.message ?? null,
      elapsedMs:Math.round(performance.now()-start)}
  } finally {
    for (const fd of opened) closeSync(fd)
  }
}

async function readSide(paths, input, side) {
  const {replay} = paths
  const {role,root,installation} = side
  const {manifest} = installation
  let cfg
  function inputs() {
    checkTools(paths.tools)
    checkTools(dirname(cfg.exe),true)
    checkRecording(replay,input.recording.file)
    return checkInstall(root,manifest)
  }
  try {
    cfg = directories(paths,side)
    inputs()
    side.launch = {role,root,replay,manifest,...cfg,tools,started:new Date().toISOString()}
    save(join(cfg.cwd,'launch.json'),side.launch)
    side.process = execute(cfg)
    save(join(cfg.cwd,'process.json'),side.process)
    if (side.process.error || side.process.signal) side.issues.push(side.process.error ?? side.process.signal)
    const installed = inputs()
    await collect(side,installed,input)
  } catch (error) {
    side.issues.push(error.message)
  }
}

function receiptSide({states,checks,...result}) {
  const lane = x=>x && {samples:x.values.length,complete:x.complete}
  return {...result,states:lane(states),checks:lane(checks)}
}

export async function run(args) {
  requireFact(args.length===(isOrderProfile(args[0])?8:5),usage)
  requireFact(process.platform==='win32' && process.arch==='x64' && parseInt(process.versions.node)>=24,
    'Requires Windows x64 with Node 24 or later')
  const paths = resolvePaths(args,join(project,'.tools-build/src'),process.cwd(),localDrives())
  const {output,replay,producer} = paths
  location(output,'new')
  location(replay,'file')
  const input = readRecording(readLocalFile(replay),producer,paths.control)
  checkTools(paths.tools)
  const first = installed(paths,'first',input)
  const second = installed(paths,'second',input)
  checkRecording(replay,input.recording.file)
  freshDirectory(output,[first.root,second.root,paths.tools])
  for (const side of [first,second]) {
    console.log('Reading',basename(replay),'on',side.installation.build,side.installation.launcher)
    await readSide(paths,input,side)
  }
  const comparison = compareReadings(first,second)
  const receipt = {format:1,recording:input.recording,first:receiptSide(first),second:receiptSide(second),comparison}
  save(join(output,'comparison.json'),receipt)
  return receipt
}

export function describe({first,second,comparison}) {
  const lines = [comparison.verdict]
  for (const [i,side] of [first,second].entries()) {
    const {build,launcher} = side.installation
    const results = comparison.results[i]?.map(p=>p.army+' '+p.result).join(', ') ?? 'unknown'
    lines.push([side.role,build,launcher,'end',side.native?.end ?? 'unknown','outcomes',results].join(' '))
    const r = side.reports
    lines.push('  Desyncs '+(side.native?.desyncs ?? 'unknown')+(r ?
      (r.bounded ? ', bounded reports checked ' : ', reports covered ')+r.covered+', missing '+r.missing.length+', different '+r.different+
      ', extra '+r.extra+', position errors '+r.invalid+', order errors '+r.unordered+', unchecked '+r.unknown :
      ', report coverage unknown'))
    if (r?.firstFailure != null) lines.push('  first report failure '+r.firstFailure)
    if (r?.firstUnverified != null) lines.push('  first unverified report '+r.firstUnverified)
    for (const problem of side.issues) lines.push('  '+problem)
  }
  for (const lane of ['states','checks']) {
    const data = comparison[lane]
    if (!data) lines.push(lane+' unavailable')
    else lines.push(lane+' unequal '+data.different+', first '+(data.first?.beat ?? 'none')+
      ', last '+(data.last ?? 'none')+', only on each side '+data.only.join('/')+
      (data.firstTail ? ', first unequal later sample '+data.firstTail.beat : ''))
  }
  const status = value=>value===null?'unknown':value?'equal':'different'
  lines.push('Fields '+status(comparison.fieldsEqual)+', events '+status(comparison.eventsEqual)+
    ', later samples '+status(comparison.tailsEqual))
  return lines.join('\n')
}

if (import.meta.main) {
  try {
    const result = await run(process.argv.slice(2))
    console.log(describe(result))
    process.exitCode = result.comparison.exit
  } catch (error) {
    console.error(error.message)
    if (error.message!==usage) console.error(usage)
    process.exitCode = 1
  }
}
