import { strict as assert } from 'node:assert'
import { win32 as path } from 'node:path'

export const generation = '606cdcc464c9d167'
const packageReads = ['effects','env','lua','meshes','projectiles','units'].map(name=>'packages/'+name+'.nx2')
const lines = text => text ? text.replace(/\r?\n$/, '').split(/\r?\n/) : []

export function auditMounts(game, {root,local,packages}) {
  const expected = [...packages,'content'].map(rel =>
    "info: DISK: AddSearchPath: '" + path.join(root,rel).toLowerCase() + "', exposed as '/'")
  const hook = path.join(local,'scfa-re/scfa-'+generation+'/scfa.nx2')
  expected.push("info: DISK: AddSearchPath: '" + hook.toLowerCase() + "', exposed as '/scfa/'")
  const actual = lines(game).filter(line=>line.includes('AddSearchPath:'))
  assert.deepEqual(actual,expected.slice(0,actual.length),'Unexpected mount order or external mount')
  return {count:actual.length,complete:actual.length===expected.length,actual}
}

function parts(name) {
  for (const part of name.split('/')) {
    assert(part && !/[<>:"\\|?*\x00-\x1f]|[. ]$/.test(part) &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:[ .]|$)/i.test(part),'Unsafe path component')
  }
}
function physical(name) {
  assert(/^[a-z]:\\/i.test(name),'Expected a local Windows path')
  const key = name.toLowerCase().replaceAll('\\','/')
  parts(key.slice(3))
  return key
}
function virtual(op,name) {
  assert(name.startsWith('/'),'Expected a virtual path')
  if (op==='listed') return parts(name.slice(1))
  const match = /^(\/(?:.*\/)?) ([^\s/]+)(?: recursive)?$/.exec(name)
  assert(match,'Malformed virtual list')
  if (match[1]!=='/') parts(match[1].slice(1,-1))
  parts(match[2].replace(/[?*]/g,'x'))
}

// The standard audit and even partial traces reject missing path operands.
export const auditPartial = (text,env) => audit(text,env,false)

// These stock loader failures have a unique unresolved operation. Never
// grant it a destination or use it as evidence of any physical read.
export const auditStock = (text,env) => audit(text,env,true)

function audit(text,{root,local,toolDir,replay,manifest,field},stock) {
  const kit = physical(root)+'/'
  const hook = physical(local)+'/scfa-re/scfa-'+generation+'/scfa.nx2/lua/'
  const tool = physical(toolDir)+'/scfa-lua.nx2/manifest.txt'
  const input = physical(replay)
  const files = new Map(manifest.files.map(f=>[f.path.toLowerCase(),f.source]))
  const operations = {read:0,map:0,open:0,stat:0,list:0,listed:0}
  const data = new Set(), packages = new Set(), maps = new Set(), fieldReads = new Set()
  const rows = lines(text)
  let unresolvedOpenRow = null
  for (const [i,line] of rows.entries()) {
    const split = line.indexOf(' ')
    const op = line.slice(0,split), name = line.slice(split+1)
    assert(split>0 && Object.hasOwn(operations,op),'Unexpected operation at row '+(i+1))
    operations[op]++
    if (op==='list' || op==='listed') { virtual(op,name); continue }
    if (stock && line==='open ') {
      assert(!unresolvedOpenRow && (i===5 || i===6),'Unexpected unresolved open')
      const lua = kit+'packages/lua.nx2/lua/'
      const expected = ['map '+kit+'init.lua','read '+tool,'open '+input,
        'stat '+lua+'version.lua','map '+lua+'version.lua','stat '+lua+'ruleinit.lua','list /schook/ *.lua recursive']
      expected.splice(i,0,'open ')
      assert.deepEqual(rows.slice(0,8).map(s=>s.toLowerCase().replaceAll('\\','/')),expected,
        'Unexpected initial load sequence')
      unresolvedOpenRow = i+1
      continue
    }
    const key=physical(name)
    let target
    if (key===input) target='recording'
    else if (key===tool) target='tool manifest'
    else if (key.startsWith(hook)) target='simulation resource'
    else if (key.startsWith(kit)) {
      const rel=key.slice(kit.length)
      const member=/^(packages\/[a-z]+\.nx2)\/.+/.exec(rel)
      if (member && files.get(member[1])==='faf') {
        target=member[1]
        if (op!=='stat') packages.add(member[1])
      } else if (files.has(rel) && (rel==='init.lua' || rel.startsWith('content/'))) target=rel
    }
    assert(target,'Unexpected physical path at row '+(i+1))
    if (op==='stat') continue
    data.add(target)
    const map=/\/maps\/(.+)$/.exec(target.startsWith('packages/') ? key.slice(kit.length) : target)?.[1]
    if (map) {
      maps.add(map)
      if (field && map.startsWith(field.toLowerCase()+'/')) fieldReads.add(map)
    }
  }
  return {operations,rows:rows.length,unresolvedOpenRow,allPhysicalPathsKnown:unresolvedOpenRow===null,
    namedDataOperations:operations.read+operations.map+operations.open-Number(unresolvedOpenRow!==null),
    initialized:data.has('init.lua'),recording:data.has('recording'),
    toolManifest:data.has('tool manifest'),simResource:data.has('simulation resource'),
    packages:[...packages].sort(),maps:[...maps].sort(),fieldReads:[...fieldReads].sort()}
}

export function classify({field,replay,game,stderr,stdout,process:child,access,mounts,states,checks,blueprint}) {
  assert(/^(SCMP|X1MP)_\d{3}$/.test(field),'Unexpected field')
  const map='/maps/'+field+'/'+field+'.scmap'
  const worker='"Map reader '+map.toLowerCase()+'"'
  const log=lines(game).map(line=>line.replace(/\r$/,''))
  const start=log.indexOf('info: Starting background work '+worker)
  const busy=log.indexOf('info: Background work '+worker+' is busy.')
  const missing=log.indexOf('warning: Error in background work: The system cannot find the path specified.')
  const abort=log.indexOf('info: Background work '+worker+' aborted.')
  const report=lines(stdout)
  const expectedError='[headless] ERROR map '+map+' could not load'
  const firstMapError=report.includes(expectedError) ? {file:'stdout.txt',line:report.indexOf(expectedError)+1,
    message:expectedError} : null
  const noPlayback=report.length===4 && report[0]==='[headless] replay '+replay &&
    report[1]===expectedError &&
    /^\[headless\] beats=0 last-beat=-1 game-over=False desync-reports=0 digests=0 load=\d+\.\ds play=0\.0s$/.test(report[2]) &&
    report[3]==='[headless] VERDICT ended=False mismatches=0 crash=False'
  const stateRows=lines(states).length, checkRows=lines(checks).length
  const loaded=/^\[headless\] (?:loaded in|beats=[1-9]|GAME-ENDED)/m.test(stdout)
  let stage='unattributed load failure'
  if (child.error || child.signal) stage='process failure'
  else if (loaded || stateRows || checkRows) stage='opened or reached simulation'
  else if (access?.fieldReads.length || access?.maps.length) stage='unexpected stock read'
  else if (!access?.recording || !access.initialized || !access.toolManifest || !mounts?.complete ||
    !access.unresolvedOpenRow || access.operations.open!==2 ||
    !packageReads.every(name=>access.packages.includes(name))) stage='insufficient trace'
  else if (noPlayback && !stderr && child.status===4 && start>=0 && start<busy && busy<missing && abort===missing+1 &&
    log.filter(line=>/Map reader |Error in background work:/.test(line)).length===4 &&
    !log.some(line=>/^(?:error|fatal):/i.test(line))) stage='stock map load failed'
  return {stage,status:child.status,loaded,stateRows,checkRows,registrationRows:lines(blueprint).length,
    startRow:start+1,pathErrorRow:missing+1,abortRow:abort+1,firstMapError}
}
