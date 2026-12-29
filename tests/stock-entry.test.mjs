import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { join,resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync,writeFileSync,unlinkSync,rmdirSync,readdirSync } from 'node:fs'
import { auditMounts,auditPartial,auditStock,classify } from '../tools/stock-entry/loading.mjs'
import { argumentsFor,handles,fingerprints,verifyCapture,screened } from '../tools/stock-entry/run.mjs'

const root='C:\\Relocated Kit'
const local='C:\\Run\\local',replay='D:\\replays\\S09.scfareplay',toolDir='C:\\Run\\tools'
const packages=['packages/lua.nx2']
const files=[{path:'init.lua',source:'local'},{path:packages[0],source:'faf'},{path:'content/units/test.scm',source:'models'}]
const env={root,local,toolDir,replay,field:'SCMP_009',packages,manifest:{files}}
const trace=[
  'map '+root+'\\init.lua',
  'read '+toolDir+'\\scfa-lua.nx2\\manifest.txt',
  'open '+replay,
  'map '+local+'\\scfa-re\\scfa-606cdcc464c9d167\\scfa.nx2\\lua\\siminit.lua',
  'stat '+root+'\\packages\\lua.nx2\\lua\\version.lua',
  'read '+root+'\\content\\units\\test.scm',
  'list /schook/ *.lua recursive',
  'listed /scfa/lua/dynlights/light.lua',
].join('\r\n')+'\r\n'
const mounts=[
  "info: DISK: AddSearchPath: 'c:\\relocated kit\\packages\\lua.nx2', exposed as '/'",
  "info: DISK: AddSearchPath: 'c:\\relocated kit\\content', exposed as '/'",
  "info: DISK: AddSearchPath: 'c:\\run\\local\\scfa-re\\scfa-606cdcc464c9d167\\scfa.nx2', exposed as '/scfa/'"
]
const partial=auditPartial(trace,env)
const archiveNames=['lua','effects','env','units','projectiles','meshes']
const stockEnv={...env,manifest:{files:[...files,...archiveNames.slice(1)
  .map(name=>({path:'packages/'+name+'.nx2',source:'faf'}))]}}
const stockTrace=[
  ...trace.split('\r\n').slice(0,3),
  'stat '+root+'\\packages\\lua.nx2\\lua\\version.lua',
  'map '+root+'\\packages\\lua.nx2\\lua\\version.lua',
  'open ',
  'stat '+root+'\\packages\\lua.nx2\\lua\\ruleinit.lua',
  'list /schook/ *.lua recursive',
  ...archiveNames.slice(1).map(n=>'map '+root+'\\packages\\'+n+'.nx2\\x')
]
const game=[
  'info: Starting background work "Map reader /maps/scmp_009/scmp_009.scmap"',
  'info: Background work "Map reader /maps/scmp_009/scmp_009.scmap" is busy.',
  'warning: Error in background work: The system cannot find the path specified.\r',
  'info: Background work "Map reader /maps/scmp_009/scmp_009.scmap" aborted.'
].join('\r\n')
const stdout=[
  '[headless] replay '+replay,
  '[headless] ERROR map /maps/SCMP_009/SCMP_009.scmap could not load',
  '[headless] beats=0 last-beat=-1 game-over=False desync-reports=0 digests=0 load=0.0s play=0.0s',
  '[headless] VERDICT ended=False mismatches=0 crash=False'
].join('\r\n')
const load={...env,process:{status:4},stdout,stderr:'',states:'',checks:'',blueprint:'',game,
  access:auditStock(stockTrace.join('\r\n'),stockEnv),mounts:auditMounts(mounts.join('\n'),env)}

test('partial trace distinguishes stat and listing from data',()=>{
  assert.equal(partial.rows,8)
  assert.deepEqual(partial.operations,{read:2,map:2,open:1,stat:1,list:1,listed:1})
  assert(partial.initialized && partial.recording && partial.simResource && partial.toolManifest)
  assert.deepEqual(partial.packages,[])
  assert(partial.allPhysicalPathsKnown)
  assert(!auditPartial(trace.replace('open ','stat '),env).recording)
})
test('only the stock diagnostic retains one unresolved open without granting a read',()=>{
  const early=load.access
  const late=auditStock(stockTrace.with(5,stockTrace[6]).with(6,'open ').join('\n'),stockEnv)
  assert.equal(early.unresolvedOpenRow,6)
  assert.equal(late.unresolvedOpenRow,7)
  assert.equal(early.operations.open,2)
  assert.equal(early.allPhysicalPathsKnown,false)
  assert.equal(early.namedDataOperations,early.operations.map+early.operations.read+1)
  assert.deepEqual(early.maps,[])
  assert.throws(()=>auditPartial(stockTrace.join('\n'),stockEnv))
  for (const invalid of [
    ...['open','open  ','open \t','stat ','map ','read ','','open C:\\cache\\map.scmap']
      .map(line=>stockTrace.with(5,line)),
    stockTrace.with(6,'open '),stockTrace.with(2,'open '),stockTrace.with(3,stockTrace[4]),
    stockTrace.with(0,'map '+root+'\\content\\units\\test.scm'),stockTrace.with(7,'list / *.lua recursive'),
    [...stockTrace,'open '],[...stockTrace,'map C:\\external\\x'],[...stockTrace,'listed /foo/../x']
  ]) assert.throws(()=>auditStock(invalid.join('\n'),stockEnv))
})
test('reject out-of-scope roots, redirects, traversal and malformed operations',()=>{
  for (const bad of [
    'read C:\\personal\\content\\units\\test.scm',
    'map '+local+'\\scfa-re\\scfa-0000000000000000\\scfa.nx2\\lua\\siminit.lua',
    'open '+root+'\\packages\\lua.nx2\\..\\test',
    'read '+root+'\\content\\not-declared.scm',
    'read '+root+'\\packages\\extra.nx2\\lua\\test',
    'list /maps/../ *.lua','listed /maps//x','open '+replay+'.bak','junk unknown',
  ]) assert.throws(()=>auditPartial(trace+bad,env),bad)
})
test('reject extra mount or incorrect precedence, report a short prefix',()=>{
  assert(load.mounts.complete)
  assert(!auditMounts(mounts[0],env).complete)
  assert.throws(()=>auditMounts([...mounts,mounts[1]].join('\n'),env))
  assert.throws(()=>auditMounts(mounts.toReversed().join('\n'),env))
})
test('do not conflate load failure, missing evidence, timeout, startup and simulation',()=>{
  assert.equal(classify(load).stage,'stock map load failed')
  for (const patch of [
    {game:'error: startup failure'},{game:'error: missing /maps/scmp_011/scmp_011.scmap'},
    {process:{error:'ETIMEDOUT'}},{process:{status:0}},{process:{status:1}},{access:auditPartial('',env)},
    {mounts:{complete:false}},{states:'0 0000000000000000'},{checks:'0 00000000000000000000000000000000'},
    {stdout:'[headless] loaded in 0.1s'},{access:{...load.access,fieldReads:['scmp_009/scmp_009.scmap']}},
    {game:game.replace('scmp_009','scmp_011')},{game:game.replace('cannot find','could find')},
    {game:game.replace('aborted','completed')},{game:'fatal: internal failure\n'+game},
    {stdout:stdout.replace('SCMP_009','SCMP_0090')},{stdout:stdout.replace('beats=0','beats=10')},
    {stdout:stdout.replace('digests=0','digests=1')},{stdout:stdout.replace('crash=False','crash=True')},
    {stdout:stdout.replace('ended=False','ended=True')},{stderr:'failure'},
    {access:partial},{access:{...load.access,packages:[]}},{access:{...load.access,maps:['other.scmap']}}
  ]) assert.notEqual(classify({...load,...patch}).stage,'stock map load failed')
})
test('only fresh named outputs and pre-pinned input recordings',()=>{
  assert.throws(()=>argumentsFor([]))
  assert.throws(()=>argumentsFor(['sim-91','kit','handles','../outside']))
  assert.throws(()=>argumentsFor(['sim-91','kit','handles','run','extra']))
  assert.equal(argumentsFor(['sim-91','kit','handles','run']).output,resolve('run'))
  assert.throws(()=>argumentsFor(['sim-91','kit','handles','run','--review']))
  assert.equal(argumentsFor(['sim-91','kit','handles','run','--review','closed']).review,resolve('closed'))
  const folder=mkdtempSync(join(tmpdir(),'synthetic-'))
  const path=join(folder,'S09.scfareplay')
  try {
    assert.throws(()=>handles(folder,root),/Expected one recording/)
    writeFileSync(path,'synthetic')
    assert.throws(()=>handles(folder,root),/Unexpected contents/)
  } finally {
    unlinkSync(path)
    rmdirSync(folder)
  }
})
test('closed evidence rejects changed launches, new observations and altered trace contents',()=>{
  const folder=mkdtempSync(join(tmpdir(),'stock-review-'))
  const write=(key,value)=>writeFileSync(join(folder,key),value)
  const launch={cwd:folder,args:['--focus','-1']}
  try {
    write('launch.json',JSON.stringify(launch))
    write('process.json','{}')
    for (const file of ['stdout.txt','stderr.txt','game.log','disk.txt']) write(file,'')
    write('files.json',JSON.stringify(fingerprints(folder)))
    verifyCapture(folder,launch)
    assert.throws(()=>verifyCapture(folder,{...launch,args:[]}),/Launch differs/)
    write('state.txt','0 beat')
    assert.throws(()=>verifyCapture(folder,launch),/unindexed/)
    unlinkSync(join(folder,'state.txt'))
    write('disk.txt',trace)
    assert.throws(()=>verifyCapture(folder,launch),/Changed/)
  } finally {
    for (const file of readdirSync(folder)) unlinkSync(join(folder,file))
    rmdirSync(folder)
  }
})

test('the public tables contain only selected measurements from a complete diagnostic',()=>{
  const ids=['S09','S11','S29','S30','S50','S52']
  const secret='PRIVATE'
  const control={passed:true,verified:{states:1,replayStates:3,samples:1,replaySamples:1,
    commands:0,lastBeat:0},diagnostic:{states:{tail:2,differences:0},checks:{differences:0},reports:{total:1}},
    access:{models:1},capture:{bytes:100,sha256:'b'.repeat(64)},outcomes:{players:[1,2]},
    serverMounts:{count:1},mounts:[secret],logs:{server:{},reader:{}},registry:{registrations:5334}}
  const stock=ids.map(id=>({id,field:load.field,referenceEnd:1,pin:{sha256:'a'.repeat(64)},
    access:load.access,mounts:load.mounts,result:{...classify(load),firstMapError:{line:2,message:secret}}}))
  const summary={edition:'sim-91',manifestSha256:'e'.repeat(64),files:1,verifiedInputsAfterReading:true,
    diagnosticComplete:true,control,stock}
  const {relay,failures}=screened(summary)
  assert(!relay.includes(secret) && !failures.includes(secret))
  assert.equal(failures.trimEnd().split('\n').length,7)
  assert.throws(()=>screened({...summary,verifiedInputsAfterReading:false}))
  assert.throws(()=>screened({...summary,stock:stock.slice(1)}))
})
