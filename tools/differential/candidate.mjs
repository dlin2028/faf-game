import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import pins from '../../spec/reproduction/pins.json' with { type: 'json' }
import { checkedFile, fileMatches, freshDirectory, hashFile, sha256 } from '../files.mjs'
import { recheck } from '../package.mjs'
import { withStableKit } from './stable-kit.mjs'
import { readReplay } from '../replay.mjs'
import { readReplayResults } from '../replay/outcomes.mjs'
import { actorLab, matchSeed, syrtisLab, syrtisMounts, syrtisStem } from './actor-lab.mjs'
import { generate, lines, table } from './cases.mjs'
import { report } from './report.mjs'
import { checkFaultPair, checkFaultSource, checkFaultLog } from './fault-replay.mjs'

const fixtures = resolve(import.meta.dirname, '../../spec/reference/fixtures')
const trial = table(join(fixtures, 'T113/inputs.tsv')).find(r => r.trial === '40-urs0201-air-auto-34')
const registry = table(join(fixtures, 'T02/registry.tsv')).map(r => r.ordinal + ' ' + r.identifier)
const engine = '3478e1617c8d20e97d5ec1789c58b70ebf759406'
const mountsDigest = 'a21a476bc1bad664f1af6809906fc02f650d9a68269453389d2113d03ed49141'

function inputs(job){
  const repo=resolve(fixtures,'../../..')
  if(job.field==='syrtis'){
    assert.equal(job.kind,/^releasebuild-(?:691-(?:early|late)|694-d[357]|699-d[13])-[ap]$/.test(job.id)?'releaseBuild':/^incoming-(?:66[3458]|67[029]|685)-/.test(job.id)?'incoming':job.id.startsWith('split-661-')?'split':job.id.startsWith('flare-659-')?'flare':job.id.startsWith('preset-656-')?'preset':job.id.startsWith('vision-655-')?'vision':/^turn-701-[ap]$/.test(job.id)?'shoreTurn':job.id.startsWith('rear-642-')?'rear':/^sink-(648|650)-/.test(job.id)?'shoreDeath':'storm')
    return {...syrtisLab(repo,process.env.FAF_GAME_SYRTIS_FIELD,job.id),stem:syrtisStem,digest:syrtisMounts}
  }
  return {...actorLab(repo,job.field,job.id),stem:'mount/maps/actor_lab.v0001/actor_lab',digest:mountsDigest}
}
const outputs = ['state.txt','checks.txt','views.txt','entries.txt','order.txt','events.tsv','access.tsv','results.tsv']
const norm = path => path.replaceAll('\\', '/').toLowerCase()
const json = path => JSON.parse(readFileSync(path, 'utf8'))
const put = (path, data) => writeFileSync(path, data, { flag: 'wx' })
const save = (path, data) => put(path, JSON.stringify(data, null, 2) + '\n')

function verify(root, name, sha) {
  const p = checkedFile(root, name)
  assert.equal(hashFile(p).sha256, sha, name)
  return p
}

function reference(work, job, quarantine, lab) {
  const { id, digest, cap } = job
  const ref = join(work, 'screened', id)
  const manifest = checkedFile(ref, 'manifest.json')
  const identity = hashFile(manifest)
  const m = json(manifest)
  assert.equal(m.id, id)
  assert.equal(m.trial, trial.trial)
  assert.equal(m.variant, job.field)
  assert.equal(m.cap, cap)
  assert.equal(m.digest, digest)
  assert.equal(m.seed, matchSeed(id))
  assert.equal(m.commit, engine)
  assert.deepEqual(m.tools, pins.tools)
  assert.equal(sha256(JSON.stringify(m.mounts)), lab.digest)
  assert.deepEqual(m.files, {...lab.files, [lab.stem+'_script.lua']:digest})
  assert.equal(m.writer.states, cap + 1)
  assert.equal(m.writer.checks, Math.floor(cap / 50) + 1)
  assert.equal(m.writer.stoppedBy, '--stop-beat')
  assert.equal(m.reader.verdict, 'reference-clean')
  for (const run of [m.writer, m.reader]) {
    if (quarantine) {
      checkFaultSource(id, identity, run)
      continue
    }
    assert([0,1].includes(run.faults), 'unexpected reference traceback')
    // Earlier reviewed records report this startup traceback only as a count.
    if (Object.hasOwn(run,'startupWarnings')) assert.equal(run.faults,run.startupWarnings)
  }
  assert.equal(m.reader.registry, registry.length)
  assert.equal(m.writer.events, m.reader.events)
  assert.equal(m.replay, 'private/' + id + '/writer/output/game.scfareplay')
  const replay = checkedFile(work, m.replay)
  const check = () => {
    fileMatches(manifest, identity)
    fileMatches(replay, { sha256: m.replaySHA256, bytes: m.replayBytes })
    for (const name of outputs) verify(ref, name, m.outputs[name])
  }
  check()
  assert.deepEqual(lines(join(ref, 'order.txt')), registry)
  // The lab has two synthetic OwnerIDs. This is an offline diagnostic reader.
  const { header, reports, orders, stream } = readReplay(readFileSync(replay), { profile: 'advance-eof', diagnostic: true })
  assert.equal(stream.sha256, m.replaySHA256)
  assert.equal(header.seed, m.seed)
  assert.equal(header.terrain, lab.stem.slice(5) + '.scmap')
  assert.deepEqual(header.armies.map(a => [a.setup.ArmyName, a.setup.Team]), [['ARMY_1', 2], ['ARMY_2', 3]])
  assert.equal(orders.length, 0)
  const checks = lines(join(ref, 'checks.txt'))
  for (const { beat, digest } of reports) {
    assert.equal(checks[beat / 50], beat + ' ' + digest)
  }
  return { m, ref, check, identity, replay, reports }
}

function auditReads(log, replay, roots, field) {
  const seen = new Set()
  const reads = new Map()
  for (const line of lines(log)) {
    if (!/^(read|open|map) /.test(line)) continue
    const path = norm(line.slice(line.indexOf(' ') + 1))
    seen.add(path)
    if (path === norm(replay)) continue
    const root = roots.find(dir => path.startsWith(norm(dir) + '/'))
    assert(root, 'unexpected read ' + path)
    const name = path.slice(root.length)
    if (!/\.(?:scm|sca)$/.test(name)) continue
    const key = basename(root) + '|' + name
    reads.set(key, (reads.get(key) ?? 0) + 1)
  }
  for (const path of [replay, ...['.scmap','_script.lua','_save.lua'].map(ext => join(roots[0], field + ext))]) {
    assert(seen.has(norm(path)), 'missing read ' + path)
  }
  return [...reads].map(([key, count]) => {
    const [provider, path] = key.split('|')
    return { provider, path, reads: count }
  })
}

async function play(dir, exe, replay, mounts, faultCase, logsync) {
  const p = name => join(dir, name)
  const env = { SystemRoot: process.env.SystemRoot, windir: process.env.windir, SCFA_NET_LOCAL_ADDRESS: '127.0.0.1' }
  for (const key of ['HOME','USERPROFILE','LOCALAPPDATA','TEMP','TMP','APPDATA','SCFA_ONLINE_VAULT']) {
    env[key] = p(key)
    mkdirSync(env[key])
  }
  const paths = mounts.map(path => ' {dir=' + JSON.stringify(norm(path)) + ',mountpoint="/"},')
  const init = 'path={\n' + paths.join('\n') + '\n}\nhook={"/schook"}\nprotocols={}\n'
  put(p('init.lua'), init)
  const args = ['--replay',replay,'--focus','-1','--view-packets','0','views.txt',
    '--view-packets-entries','entries.txt','--view-packets-entries-every','1',
    '--blueprint-order','order.txt','--disk-trace','access.txt','--lane-sizes','lanes.csv','--sync-dump','sync.bin',
    '/init',p('init.lua'),'/prefs',p('empty.prefs'),'/log',p('engine.log'),'/cachedir',p('cache'),
    '/nosound','/nosteam','/notelemetry','/nobugreport','--digests',p('checks.txt'),'--state-digests',p('state.txt')]
  if (logsync) args.push('/logsync')
  const priority = os.constants.priority.PRIORITY_BELOW_NORMAL
  save(p('launch.json'), { exe, args, env, mounts, priority, init: sha256(init) })
  const child = spawn(exe, args, { cwd: dir, env, windowsHide: true, timeout: 900000, stdio: ['ignore','pipe','pipe'] })
  const closed = once(child, 'close')
  if (child.pid) os.setPriority(child.pid, priority)
  let out = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { out += chunk })
  const [status, signal] = await closed
  put(p('output.txt'), out)
  const verdict = out.match(/VERDICT ended=False mismatches=(\d+) crash=False/)
  assert(!signal && verdict && status === Number(+verdict[1] > 0), 'reader failure')
  verify(dir, 'init.lua', sha256(init))
  assert.deepEqual(lines(p('order.txt')), registry)
  const log = lines(p('engine.log'))
  const faults = log.filter(l => /Fault in file |Fault running lua script|Failed to run .* script/i.test(l))
  const fault = faultCase && checkFaultLog(faultCase, log, faults)
  if (!faultCase) assert(faults.length<=1 && faults.every(l => l.includes('SessionInit.lua') && l.includes('GetPreference')), 'unexpected script fault')
  const markers = log.filter(l => l.startsWith('info: DIFF|')).map(l => l.slice(11))
  put(p('events.tsv'), 'tick\tmarker\n' + markers.map(m => m.replace('|','\t')).join('\n') + '\n')
  const state = lines(p('state.txt'))
  const outcomes = await readReplayResults(p('sync.bin'), p('lanes.csv'), {
    armies: [1,2], readerBeats: state.length, end: null
  })
  return { native: +verdict[1], warnings: faults.length, outcomes, ...(fault ? { fault } : {}) }
}

// Isolate a measured pilot or mutation in a fresh read path. The installed
// package, match, scripts and scenario files are never eligible for changes.
const sonarAdditions=[
  ['/units/uab3202/uab3202_aopen.sca',34820,'86c393d0ce83a247a535c949a61044edb51298383066e338ccd5edd0b9f7c721'],
  ['/units/xsb3102/xsb3102_aupgrade.sca',8016,'38834655feaf8c3e758a47a1c63f7b2e88fe6dd0560536215ac83afb02fbdffb'],
]

const sensorAdditions=[
  ['/units/urb3102/urb3102_aupgrade.sca',74548,'653bd4c9aef959e7323075415220cc3d0dfe7b5512f19dc328982c8a00fb6cd5'],
  ['/units/urb3201/urb3201_aupgrade.sca',126524,'6ad1d9effc612ded5126bca6bfd509a8f93e1b5a234a5f09008d990cfde4c527'],
]

// T385. Only the two missing upgrade clocks have recorded industrial
// loads. URB3202 uses its existing model for this comparison.
const industryAdditions=[
  ['/units/uab3102/uab3102_aopen.sca',23412,'2269cbd189f99b2f9d227a22057e981a594d9cdabe9c4b409f1ca72f6f6907c4'],
  ['/units/urb3202/urb3202_aupgrade.sca',36312,'7f8264a09b781d3171ef9fcfcca289f811739f1ae00e2308bc06cf1590c0530b'],
]

// T445. Only the shared beacon read when the ferry order takes effect.
const ferryMarker=['/meshes/game/ferry_lod0.scm',24204,
  'ce4ca0fc9a3841d3817d5ce2a51e77f960477c6f74d8392b2abdeec2309988dc']

// T470 and T474. Two shared models and two idle controls. Restrict each additional
// file to the observed aliases and the independent provider's exact bytes.
const landAdditions=[
  [['uac1902','xsc1902'],['/units/uac1902/uac1902_lod0.scm',67980,
    '8d11f0684bc6ceb2b7157fedbdfdf4382ef03834a2eb6b83cd16d794aca2d050']],
  [['urb3103'],['/units/url0101/url0101_aagro.sca',4424,
    'caf0bd2293824ee48cebd8ddcbb64c1e61302266406efcb095a494c448c31422']],
  [['opc5007','opc5008','ope2001','ope2002'],['/units/uxb0000/uxb0000_lod0.scm',74824,
    'a6ed4008aec2b65c748696bb9fb61aae20dcc3ed6c72f69cc7e8023b1680c0c7']],
  [['xrc1101'],['/units/xrc1101/xrc1101_afloat.sca',7304,
    'fa7b89409093a573c112437e11f60678a1ed77db37f7a992c2dbf0ba84dca27a']],
]

// T473. These are already installed. Scope their observable numeric
// roots to the same actors that loaded each model in the reference.
const landProps=new Map([
  ['/env/structures/props/uef_condo01_lod0.scm',['opc2001','ope6002']],
  ['/env/structures/props/uef_power01_lod0.scm',['ope6004']],
  ['/env/structures/props/uef_warehouse01_lod0.scm',['opc1001','ope6005']],
])

// T362, T372 and T385 compare missing actions against measured inputs.
// Keep ordinary runs and unrelated interventions on installed paths.
export function checkLayerPaths(files,installed,jobs) {
  const added=files.filter(([name])=>!installed.has('content'+name))
  if (files.some(([path])=>path===ferryMarker[0])) {
    assert(jobs.length && jobs.every(({job})=>job.kind==='ferry'))
    assert.deepEqual(files,[ferryMarker])
    assert.equal(added.length,1)
    return
  }
  const props=files.filter(([name])=>landProps.has(name))
  if (props.length || (added.length && jobs.length && jobs.every(({job})=>job.kind==='injury'))) {
    assert(jobs.length && jobs.every(({job})=>job.kind==='injury'))
    const actors=new Set(jobs.flatMap(({job})=>job.actors.map(a=>a.id)))
    for(const [path] of props)
      assert(installed.has('content'+path) && landProps.get(path).some(id=>actors.has(id)))
    if (!added.length) return
    const allowed=landAdditions.filter(([aliases,[path]])=>
      !installed.has('content'+path) && aliases.some(id=>actors.has(id)))
    assert.deepEqual(added,allowed.map(([,file])=>file))
    return
  }
  if (!added.length) return
  if (jobs.length && jobs.every(({job})=>job.kind==='industry')) {
    const sources=new Set(jobs.flatMap(({job})=>job.sites.map(site=>site.source)))
    const allowed=industryAdditions.filter(([path])=>sources.has(path.split('/')[2]))
    assert.deepEqual(added,allowed)
    for (const [path] of added) {
      const model=path.replace(/_a(open|upgrade)\.sca$/,'_lod0.scm')
      assert(installed.has('content'+model))
    }
    return
  }
  assert(jobs.length && jobs.every(({job})=>job.kind==='sonar'))
  const sensors=jobs[0].job.sensors===true
  assert(jobs.every(({job})=>(job.sensors===true)===sensors))
  assert.deepEqual(added,sensors?sensorAdditions:sonarAdditions)
  for (const [name] of added) {
    const model=name.replace(/_a(open|upgrade)\.sca$/,'_lod0.scm')
    assert(installed.has('content'+model) && files.some(([path])=>path===model))
  }
}

function prepareLayer(root, layer, install, jobs) {
  if (!layer) return
  const { path, digest } = layer
  assert.match(digest,/^[a-f0-9]{64}$/)
  const inventory = readFileSync(path + '.json')
  assert.equal(sha256(inventory), digest)
  const files = JSON.parse(inventory)
  const installed = new Set(install.files.map(f => f.path))
  assert(Array.isArray(files) && files.length)
  checkLayerPaths(files,installed,jobs)
  const directory = freshDirectory(join(root,'diagnostic'))
  const pins = []
  for (const [name, bytes, sha256] of files) {
    if (name!==ferryMarker[0] && !landProps.has(name)) assert.match(name, /^\/units\/[a-z0-9_]+\/[a-z0-9_]+\.sc[am]$/)
    assert(Number.isSafeInteger(bytes) && bytes > 0)
    assert.match(sha256,/^[a-f0-9]{64}$/)
    const rel = name.slice(1)
    const src = checkedFile(path, rel)
    fileMatches(src,{bytes,sha256})
    const target = join(directory,rel)
    mkdirSync(join(directory,rel,'..'), { recursive: true })
    copyFileSync(src,target,constants.COPYFILE_EXCL)
    pins.push({ path: rel, bytes, sha256 })
  }
  const check = () => {
    for (const row of pins) fileMatches(checkedFile(directory,row.path),row)
  }
  check()
  return { directory, check, digest, files: pins.length }
}

export function verifyBatchTools(receipt) {
  assert.equal(receipt.engine,engine,'unexpected batch engine')
  assert.deepEqual(receipt.tools,pins.tools,'unexpected batch tools')
}

export const runBatch = options => run(options, false)
export const diagnoseRiderFault = options => run(options, true)

// A separate stimulus constructed before launch. Keep this outside
// installed batches, which always require the original scenario digest.
export async function diagnoseVisionRadius({work,kit,pin,bin,out}){
  const {job,script}=generate({id:'vision-655-p',kind:'vision',field:'syrtis',probe:true})
  const lab=inputs(job)
  const origin=reference(work,job,false,lab)
  const {m,replay}=origin
  const install=recheck(kit,pin)
  assert.equal(install.engine,engine)
  assert.equal(Number(install.faf),3840)
  const packages=install.files.filter(r=>r.path.startsWith('packages/'))
  assert.equal(packages.length,9)
  assert.deepEqual(packages.map(f=>[basename(f.path),f.sha256]),m.mounts.slice(1,10).map(f=>[f.name,f.sha256]))
  const root=freshDirectory(out,[work,kit,bin])
  const tools=freshDirectory(join(root,'bin'))
  for(const tool of pins.tools){
    if(tool.name==='server_x64.exe')continue
    const path=checkedFile(bin,tool.name)
    fileMatches(path,tool)
    copyFileSync(path,join(tools,tool.name),constants.COPYFILE_EXCL)
  }
  const line="            actor:SetFireState('1')"
  assert.equal(script.split(line).length,2)
  const injected=script.replace(line,line+"\n            if n==1 then actor:SetIntelRadius('Vision',4) end")
  const diagnostic=sha256(injected)
  const dir=freshDirectory(join(root,'reduced-radius'))
  const stimulus=lab.stem+'_script.lua'
  mkdirSync(dirname(join(dir,lab.stem)),{recursive:true})
  for(const name of Object.keys(m.files)){
    if(name!=='match.lua')put(join(dir,name),name===stimulus?injected:lab.data[name])
  }
  const check=()=>{
    origin.check()
    for(const tool of pins.tools)if(tool.name!=='server_x64.exe')fileMatches(checkedFile(tools,tool.name),tool)
    for(const [name,expected]of Object.entries(m.files)){
      if(name!=='match.lua')verify(dir,name,name===stimulus?diagnostic:expected)
    }
  }
  const mounts=[join(dir,'mount'),...packages.map(f=>join(kit,f.path)),join(kit,'content')]
  check()
  const run=await play(dir,join(tools,'headless_x64.exe'),replay,mounts,undefined,true)
  check()
  const reads=auditReads(join(dir,'access.txt'),replay,[...mounts,tools,dir],lab.stem.slice(6))
  recheck(kit,pin)
  const data={sensitivityOnly:true,id:job.id,pin,original:job.digest,diagnostic,
    replay:m.replaySHA256,manifest:origin.identity.sha256,reads,...run}
  save(join(dir,'radius-observation.json'),data)
  return data
}

export async function runSeries({batches,kit,pin,bin,logsync=false}) {
  assert(batches.length && bin,'a fresh group needs recordings and tools')
  assert.match(pin,/^[a-f0-9]{64}$/)
  for(const batch of batches){
    assert.deepEqual(Object.keys(batch).sort(),['cases','out','work'],'unexpected grouped batch option')
  }
  const receipts=[]
  const results=await withStableKit(kit,()=>recheck(kit,pin),async (install,stable)=>{
    const data=[]
    for(const {work,out,cases} of batches){
      stable()
      data.push(await run({work,out,cases,kit,pin,bin,logsync},false,{install,stable,receipts}))
    }
    return data
  })
  assert.equal(receipts.length,batches.length)
  for(const {root,receipt} of receipts)save(join(root,'verified.json'),receipt)
  return results
}

async function run({ work, kit, pin, bin, out, cases, layer, logsync = false }, quarantine, group) {
  if(group)assert(!layer && !quarantine)
  const jobs = cases.map(generate)
  if (quarantine) checkFaultPair(jobs)
  assert(jobs.length > 0 && new Set(jobs.map(({ job }) => job.id)).size === jobs.length)
  assert.match(pin, /^[a-f0-9]{64}$/)
  const install = group ? group.install : recheck(kit, pin)
  assert.equal(install.engine, engine)
  assert.equal(Number(install.faf), 3840)
  const packages = install.files.filter(f => f.path.startsWith('packages/'))
  const root = freshDirectory(out, [work, kit, bin, ...(layer ? [layer.path] : [])])
  const tools = freshDirectory(join(root, 'bin'))
  for (const tool of pins.tools) {
    if (tool.name === 'server_x64.exe') continue
    const src = checkedFile(bin, tool.name)
    fileMatches(src, tool)
    copyFileSync(src, join(tools, tool.name), constants.COPYFILE_EXCL)
  }
  const pilot = prepareLayer(root,layer,install,jobs)
  const results = []
  for (const { job, script } of jobs) {
    const lab=inputs(job)
    const {data,stem}=lab
    const scriptName=stem+'_script.lua'
    const origin = reference(work, job, quarantine, lab)
    const { m, replay, ref, identity } = origin
    assert.equal(packages.length, 9)
    assert.deepEqual(packages.map(f => [basename(f.path),f.sha256]), m.mounts.slice(1,10).map(f => [f.name,f.sha256]))
    const dir = freshDirectory(join(root, job.id))
    mkdirSync(dirname(join(dir,stem)), {recursive: true})
    for (const name of Object.keys(m.files)) {
      if (name !== 'match.lua') put(join(dir,name), name === scriptName ? script : data[name])
    }
    const check = () => {
      group?.stable()
      origin.check()
      pilot?.check()
      for (const tool of pins.tools) {
        if (tool.name !== 'server_x64.exe') fileMatches(checkedFile(tools, tool.name), tool)
      }
      for (const [name, digest] of Object.entries(m.files)) {
        if (name !== 'match.lua') verify(dir,name,digest)
      }
    }
    const mounts = [join(dir,'mount'), ...(pilot ? [pilot.directory] : []), ...packages.map(f => join(kit,f.path)), join(kit,'content')]
    check()
    const run = await play(dir, join(tools,'headless_x64.exe'), replay, mounts, quarantine ? job.id : undefined, logsync)
    check()
    const reads = auditReads(join(dir,'access.txt'), replay, [...mounts, tools, dir], stem.slice(6))
    const record = {
      job, overlay: pilot?.digest ?? null, manifest: identity.sha256, candidate: pin, replay: m.replaySHA256,
      reports: origin.reports.map(({ beat, digest }) => ({ beat, digest })),
      ...run, reads,
      observed: Object.fromEntries(outputs.filter(n => !['access.tsv','results.tsv'].includes(n))
        .map(name => [name, hashFile(join(dir,name)).sha256]))
    }
    save(join(dir,quarantine ? 'fault-record.json' : 'record.json'),record)
    console.log(job.id, record.native, 'native mismatches,', reads.length, 'model and action paths')
    results.push({ dir, ref, record })
  }
  if (!group) recheck(kit, pin)
  const data = report(results)
  if (quarantine) return { quarantined:true, ...data }
  const receipt = { pin, overlay: pilot?.digest ?? null, engine, tools: pins.tools, cases: results.map(({ record }) => record.job.id) }
  if (group) group.receipts.push({root,receipt})
  else save(join(root, 'verified.json'), receipt)
  return data
}
