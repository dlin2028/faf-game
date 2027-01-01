import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash, hash } from 'node:crypto'
import * as fs from 'node:fs'
import os from 'node:os'
import { basename, isAbsolute, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  actorLab, matchSeed, stem, writeLab, syrtisLab, syrtisName, syrtisStem, syrtisMounts
} from './actor-lab.mjs'

const mountPin = 'a21a476bc1bad664f1af6809906fc02f650d9a68269453389d2113d03ed49141'
const revision = '3478e1617c8d20e97d5ec1789c58b70ebf759406'
const priority = os.constants.priority.PRIORITY_BELOW_NORMAL
const norm = p => p.replaceAll('\\','/').toLowerCase()
const text = p => fs.readFileSync(p,'utf8')
const lines = p => text(p).trimEnd().split(/\r?\n/)
const json = p => JSON.parse(text(p))
const put = (p,x) => fs.writeFileSync(p,x,{flag:'wx'})
const save = (p,x) => put(p,JSON.stringify(x,null,2)+'\n')

function table(path, header, rows) {
  const names = header.split(' ')
  const data = [names,...rows].map(row => {
    assert.equal(row.length,names.length)
    for (const x of row) assert(x !== undefined && !/[\t\r\n]/.test(x))
    return row.join('\t')+'\n'
  })
  put(path,data.join(''))
}

function sha(path) {
  const digest = createHash('sha256')
  const fd = fs.openSync(path,'r')
  const buffer = Buffer.allocUnsafe(1 << 20)
  try {
    for (let n; (n=fs.readSync(fd,buffer,0,buffer.length,null));) digest.update(buffer.subarray(0,n))
    return digest.digest('hex')
  } finally {
    fs.closeSync(fd)
  }
}

function check(path,pin) {
  assert(fs.lstatSync(path).isFile(),path)
  assert.equal(sha(path),pin,path)
  return path
}

function copy(source,output,pin) {
  fs.copyFileSync(check(source,pin),output,fs.constants.COPYFILE_EXCL)
  check(output,pin)
}

function contained(root,path) {
  const tail = relative(root,path)
  return !isAbsolute(tail) && tail !== '..' && !tail.startsWith('..\\') && !tail.startsWith('../')
}

function syrtisField(repo,id) {
  const folder = process.env.FAF_GAME_SYRTIS_FIELD
  assert(folder && basename(resolve(folder)) === syrtisName, 'Specify the Syrtis Plateau folder in FAF_GAME_SYRTIS_FIELD')
  return syrtisLab(repo,resolve(folder),id)
}

export function inputs({repo,game,faf,bin,variant}) {
  const fixtures = join(repo,'spec/reference/fixtures')
  const {tools} = json(join(repo,'spec/reproduction/pins.json'))
  const expected = lines(join(fixtures,'T02/registry.tsv')).slice(1).map(line => {
    const [index,,identifier] = line.split('\t')
    return index+' '+identifier
  })
  assert.equal(expected.length,5334)
  const names = [
    'effects.nx2','env.nx2','etc.nx2','loc.nx2','lua.nx2','meshes.nx2','projectiles.nx2',
    'textures.nx2','units.nx2','effects.scd','env.scd','loc_us.scd','meshes.scd','mods.scd',
    'objects.scd','projectiles.scd','props.scd','skins.scd','textures.scd','units.scd',
  ]
  const archives = names.map(name => {
    const path = join(name.endsWith('.nx2') ? faf : game,'gamedata',name)
    assert(fs.lstatSync(path).isFile())
    return {path,name,sha256:sha(path),bytes:fs.statSync(path).size}
  })
  const syrtis = variant === 'syrtis'
  const mounts = [syrtis ? 'lab_syrtis.v0001' : 'actor_lab.v0001', ...archives.map(({name,sha256,bytes}) => ({name,sha256,bytes}))]
  assert.equal(hash('sha256',JSON.stringify(mounts)),syrtis ? syrtisMounts : mountPin)
  const verify = () => {
    for (const item of archives) check(item.path,item.sha256)
    for (const item of tools) check(join(bin,item.name),item.sha256)
  }
  for (const item of tools) check(join(bin,item.name),item.sha256)
  return {mounts,archives,tools,expected,verify}
}

function setup(job,source) {
  const {work,id,script,digest,cap,variant,repo,bin} = job
  assert.match(id,/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/)
  assert.match(digest,/^[a-f0-9]{64}$/)
  assert(Number.isSafeInteger(cap) && cap>5)
  check(script,digest)
  const dir = join(work,'private',id)
  const out = join(work,'screened',id)
  assert(!fs.existsSync(dir) && !fs.existsSync(out),'Use a fresh case ID or output directory')
  const replay = 'private/'+id+'/writer/output/game.scfareplay'
  const record = join(work,replay)
  fs.mkdirSync(dir)
  fs.mkdirSync(join(dir,'bin'))
  let files, trial
  const field = variant === 'syrtis' ? syrtisStem : stem
  if (variant === 'syrtis') {
    assert(/^(?:storm-(?:637|638-9828)|rear-642|turn-701|sink-648-(?:early|late)(?:-9828)?|sink-650-late-9823|vision-655|releasebuild-(?:691-(?:early|late)|694-d[357]|699-d[13])|incoming-(?:(?:66[3458]-(?:xsl|uel)|670-(?:ual|url))0001-(?:early|late)|679-uel0301-laser|685-url0301-(?:laser|held)|672-(?:ual0001-laser|url0001-(?:laser|258|259)))|split-661-(?:open|beam|round)|flare-659-(?:uab|xsb|ueb)2108-(?:open|defense)|preset-656-(?:ual|uel|url|xsl)0301(?:-[a-z0-9]+)?)-[ap]$/.test(id),'Unknown Syrtis diagnostic')
    const lab = syrtisField(repo,id)
    fs.mkdirSync(join(dir,'mount/maps/lab_syrtis.v0001'),{recursive:true})
    for (const [name,bytes] of Object.entries(lab.data)) put(join(dir,name),bytes)
    files = lab.files
    trial = '40-urs0201-air-auto-34'
  } else {
    files = writeLab(repo,dir,variant,id)
    trial = actorLab(repo,variant,id).trial
  }
  files[field+'_script.lua'] = digest
  copy(script,join(dir,field+'_script.lua'),digest)
  for (const t of source.tools) copy(join(bin,t.name),join(dir,'bin',t.name),t.sha256)
  const guard = () => {
    check(script,digest)
    for (const [name,pin] of Object.entries(files)) check(join(dir,name),pin)
    for (const t of source.tools) check(join(dir,'bin',t.name),t.sha256)
  }
  const summary = {
    seed:matchSeed(id), trial, files, tools:source.tools, mounts:source.mounts,
    id, variant, cap, digest, commit:revision, runnerSHA256:sha(import.meta.filename), replay,
  }
  guard()
  save(join(dir,'run.json'),summary)
  return {dir,out,guard,record,summary,cap,source}
}

async function hidden(exe,args,cwd,env) {
  const stdout = fs.openSync(join(cwd,'stdout.txt'),'wx')
  const stderr = fs.openSync(join(cwd,'stderr.txt'),'wx')
  try {
    const child = spawn(exe,args,{
      cwd, env, windowsHide:true, timeout:900000, stdio:['ignore',stdout,stderr],
    })
    const done = new Promise((ok,fail) => {
      child.once('error',fail)
      child.once('close',(status,signal) => ok({status,signal}))
    })
    if (child.pid) {
      try {
        os.setPriority(child.pid,priority)
        assert(os.getPriority(child.pid)>=priority)
      } catch (error) {
        child.kill()
        await done
        throw error
      }
    }
    return await done
  } finally {
    fs.closeSync(stdout)
    fs.closeSync(stderr)
  }
}

async function launch(conf,role,pin) {
  const {dir,cap,guard,record,source} = conf
  const writer = role === 'writer'
  const cwd = join(dir,role)
  const file = name => join(cwd,name)
  fs.mkdirSync(cwd)
  const env = {SystemRoot:process.env.SystemRoot,windir:process.env.windir,SCFA_NET_LOCAL_ADDRESS:'127.0.0.1'}
  for (const key of ['HOME','USERPROFILE','LOCALAPPDATA','TEMP','TMP','APPDATA','SCFA_ONLINE_VAULT']) {
    env[key] = file(key)
    fs.mkdirSync(env[key])
  }
  const mounts = [join(dir,'mount'),...source.archives.map(t => t.path)]
  const paths = mounts.map(p => ' {dir='+JSON.stringify(norm(p))+',mountpoint="/"},')
  put(file('init.lua'),'path={\n'+paths.join('\n')+'\n}\nhook={"/schook"}\nprotocols={}\n')
  const initSHA256 = sha(file('init.lua'))
  const exe = join(dir,'bin',writer ? 'server_x64.exe' : 'headless_x64.exe')
  const mode = writer
    ? ['--match',join(dir,'match.lua'),'--out',file('output'),'--speed','10','--stop-beat',String(cap)]
    : ['--replay',record,'--focus','-1','--view-packets','0','views.txt',
       '--view-packets-entries','entries.txt','--view-packets-entries-every','1',
       '--blueprint-order','order.txt','--disk-trace','access.txt']
  const args = [
    ...mode, '/init',file('init.lua'),'/prefs',file('empty.prefs'),'/log',file('engine.log'),
    '/cachedir',file('cache'),'/nosound','/nosteam','/notelemetry','/nobugreport',
    '--digests',file('checks.txt'),'--state-digests',file('state.txt'),
  ]
  guard()
  if (!writer) check(record,pin)
  save(file('launch.json'),{cwd,exe,args,env,mounts,initSHA256,priority,windowsHide:true,pin})
  const result = await hidden(exe,args,cwd,env)
  save(file('status.json'),result)
  guard()
  check(file('init.lua'),initSHA256)
  if (!writer) check(record,pin)
  assert.equal(result.signal,null)
  assert.equal(result.status,0,role+' exit')
}
function capture(dir,role) {
  const file = name => join(dir,role,name)
  const log = lines(file('engine.log'))
  const events = log.filter(s => s.includes('DIFF|')).map(s => s.slice(s.indexOf('DIFF|')))
  const faults = log.filter(s => /Fault running lua script|Failed to run .* script|stack traceback:/i.test(s))
  const startup = log.filter(s => /Fault in file .*SessionInit.*GetPreference/i.test(s))
  const {status,signal} = json(file('status.json'))
  assert.equal(signal,null)
  assert.equal(status,0)
  const initSHA256 = sha(file('init.lua'))
  assert.equal(initSHA256,json(file('launch.json')).initSHA256)
  const meta = {events:events.length, faults:faults.length, startupWarnings:startup.length, initSHA256}
  const rows = {events,meta,state:lines(file('state.txt')),checks:lines(file('checks.txt'))}
  if (role === 'writer') {
    meta.verdict = 'stopped'
  } else {
    assert.match(text(file('stdout.txt'))+'\n'+text(file('stderr.txt')),
      /VERDICT ended=False mismatches=0 crash=False/)
    meta.verdict = 'reference-clean'
    for (const name of ['order','views','entries']) rows[name] = lines(file(name+'.txt'))
  }
  return rows
}

function validateRows(rows,pattern,stride) {
  assert(rows.length>0)
  for (const [i,row] of rows.entries()) {
    assert.match(row,pattern)
    assert.equal(parseInt(row,10),i*stride)
  }
}

function admit(cap,writer,reader,registry) {
  for (const run of [writer,reader]) {
    validateRows(run.state,/^\d+ [0-9a-f]{16}$/,1)
    validateRows(run.checks,/^\d+ [0-9a-f]{32}$/,50)
  }
  assert.equal(writer.state.length,cap+1)
  assert.equal(writer.checks.length,Math.floor(cap/50)+1)
  assert.deepEqual(writer.state,reader.state.slice(0,writer.state.length))
  assert.deepEqual(writer.checks,reader.checks.slice(0,writer.checks.length))
  assert.deepEqual(writer.events,reader.events)
  assert.deepEqual(reader.order,registry)
  let row = 0
  const lanes = ['c','u','e','n','d','x']
  for (const [beat,line] of reader.views.entries()) {
    const view = line.split(' ')
    assert.equal(view.length,14)
    assert.equal(+view[0],beat)
    assert(view.slice(1,7).every(s => /^\d+$/.test(s)))
    assert(view.slice(7).every(s => /^[a-f0-9]{16}$/.test(s)))
    const counts = lanes.map(() => 0)
    while (row<reader.entries.length && reader.entries[row].startsWith(beat+' ')) {
      const entry = reader.entries[row++].split(' ')
      const lane = lanes.indexOf(entry[1])
      assert.equal(entry.length,4)
      assert(lane>=0)
      assert.match(entry[2],/^[0-9a-f]{8}$/)
      assert.match(entry[3],/^[0-9a-f]{16}$/)
      counts[lane]++
    }
    assert.deepEqual(counts,view.slice(1,7).map(Number))
  }
  assert.equal(row,reader.entries.length)
  assert(reader.views.length>=cap+1)
}

function inventory(dir,record,archives,field) {
  const roots = [
    ...archives.map(t => [t.name,norm(t.path)]),
    ['field',norm(join(dir,'mount'))], ['tools',norm(join(dir,'bin'))],
    ['reader',norm(join(dir,'reader'))],
  ]
  const hits = new Map()
  const seen = new Set()
  for (const row of lines(join(dir,'reader/access.txt'))) {
    if (!/^(read|open|map) /.test(row)) continue
    const path = norm(row.slice(row.indexOf(' ')+1))
    seen.add(path)
    if (path===norm(record)) continue
    const provider = roots.find(([,base]) => path.startsWith(base+'/'))
    assert(provider,'Unexpected content source')
    const [name,base] = provider
    const relativeName = path.slice(base.length)
    if (name==='field' || /^\/(?:units|meshes|env|projectiles)\/[a-z0-9._/-]+\.(?:scm|sca)$/.test(relativeName)) {
      const key = name+'|'+relativeName
      hits.set(key,(hits.get(key)||0)+1)
    }
  }
  for (const p of [record,join(dir,field+'.scmap'),join(dir,field+'_script.lua')]) assert(seen.has(norm(p)))
  return [...hits].map(([key,n]) => [...key.split('|'),n])
}

export function measurements({dir,record,cap,source,summary}) {
  const field = summary?.variant === 'syrtis' ? syrtisStem : stem
  const writer = capture(dir,'writer')
  const reader = capture(dir,'reader')
  admit(cap,writer,reader,source.expected)
  const match = json(join(dir,'writer/output/result.json'))
  assert.equal(match.map,field.slice(5)+'.scmap')
  assert.equal(match.ended,false)
  assert.equal(match.stoppedBy,'--stop-beat')
  assert.equal(match.beats,cap+1)
  assert.equal(match.lastBeat,cap)
  assert.equal(match.error,'')
  const results = match.players.map(x => [x.army,x.team,x.result||'-'])
  assert.deepEqual(results.map(r => r.slice(0,2)),[[1,2],[2,3]])
  const events = reader.events.map(row => {
    const fields = row.match(/^DIFF\|(\d+)\|([^\t\r\n]+)$/)
    assert(fields,'Unrecognized DIFF marker')
    return [+fields[1],fields[2]]
  })
  assert(events.some(([tick,message]) => tick<=cap && message==='end'),'Missing end marker')
  assert(events.every(([tick],i) => tick>=0 && tick<=cap && (!i || tick>=events[i-1][0])))
  const access = inventory(dir,record,source.archives,field)
  return {writer,reader,access,events,results}
}

export function screen(conf,values,replaySHA256) {
  const {writer,reader,access,events,results} = values
  const {dir,out,record,summary} = conf
  check(record,replaySHA256)
  fs.mkdirSync(out)
  const dest = name => join(out,name)
  for (const k of ['state','checks','views','entries','order']) put(dest(k+'.txt'),reader[k].join('\n')+'\n')
  table(dest('events.tsv'),'tick marker',events)
  table(dest('results.tsv'),'army team result',results)
  table(dest('access.tsv'),'provider path reads',access)
  const outputs = Object.fromEntries(fs.readdirSync(out).map(n => [n,sha(dest(n))]))
  const manifest = {
    ...summary, replaySHA256, replayBytes:fs.statSync(record).size,
    writer:{
      ...writer.meta, states:writer.state.length, checks:writer.checks.length, ended:false,
      stoppedBy:'--stop-beat', stateSHA256:sha(join(dir,'writer/state.txt')),
      checksSHA256:sha(join(dir,'writer/checks.txt')),
    },
    reader:{
      ...reader.meta, states:reader.state.length, checks:reader.checks.length, views:reader.views.length,
      entries:reader.entries.length, registry:reader.order.length, access:access.length,
    },
    outputs,
  }
  save(dest('manifest.json'),manifest)
  return manifest
}

function cli(args) {
  const {values,positionals} = parseArgs({
    args, allowPositionals:true,
    options:{
      repo:{type:'string'}, game:{type:'string'}, faf:{type:'string'}, bin:{type:'string'},
      out:{type:'string'}, verify:{type:'boolean'},
    },
  })
  assert(values.game && values.faf && values.bin,'Supply --game ROOT --faf ROOT --bin DIR')
  const roots = {
    repo:resolve(values.repo || join(import.meta.dirname,'../..')),
    game:resolve(values.game), faf:resolve(values.faf), bin:resolve(values.bin),
  }
  if (values.verify) {
    assert.equal(positionals.length,0)
    return roots
  }
  assert(values.out,'Supply --out DIR outside the installation and repository')
  assert([4,5].includes(positionals.length),'Supply ID SCRIPT SHA256 CAP [flat|slope|beach|syrtis]')
  const [id,script,digest,cap,variant='flat'] = positionals
  const work = resolve(values.out)
  for (const root of Object.values(roots)) assert(!contained(root,work),'Output overlaps an input root')
  return {...roots,work,id,script:resolve(script),digest,cap:Number(cap),variant}
}

async function main() {
  const job = cli(process.argv.slice(2))
  os.setPriority(0,priority)
  assert(os.getPriority(0)>=priority)
  if (!job.work) {
    inputs(job)
    for (const variant of ['flat','slope']) actorLab(job.repo,variant)
    console.log('Reference pins and both fields verified')
    return
  }
  const {work,id} = job
  fs.mkdirSync(work,{recursive:true})
  const lock = join(work,'reference.lock')
  put(lock,String(process.pid))
  try {
    const source = inputs(job)
    fs.mkdirSync(join(work,'private'),{recursive:true})
    fs.mkdirSync(join(work,'screened'),{recursive:true})
    const conf = setup(job,source)
    console.log(id,'verified',job.variant,'launching writer')
    await launch(conf,'writer')
    const digest = sha(conf.record)
    console.log(id,'recorded',digest,'launching reader')
    await launch(conf,'reader',digest)
    const rows = measurements(conf)
    source.verify()
    conf.guard()
    const result = screen(conf,rows,digest)
    console.log(JSON.stringify({
      id,variant:job.variant,cap:job.cap,recordHash:digest,events:result.reader.events,
      output:join(conf.out,'manifest.json'),faults:[result.writer.faults,result.reader.faults],
    }))
  } finally {
    if (text(lock)===String(process.pid)) fs.unlinkSync(lock)
  }
}

if (import.meta.main) await main()
