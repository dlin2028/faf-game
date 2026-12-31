import assert from 'node:assert/strict'
import { test } from 'node:test'
import { win32 } from 'node:path'
import { command, checkMounts, checkMessages, checkDiagnostics, checkGeneration } from '../tools/replay/reader.mjs'

const args = {root:'D:\\Local Edition',replay:'D:\\My game.scfareplay',role:'first',output:'D:\\New folder'}
const windows = 'C:\\Windows'
test('headless environment ignores inherited paths, extra arguments and game overrides', () => {
  const first=command(args,windows)
  const second=command({...args,role:'second'},windows)
  const cwd='D:\\New folder\\first'
  assert.equal(first.cwd,cwd)
  assert.equal(first.exe,cwd+'\\tools\\headless_x64.exe')
  assert.equal(first.env.SCFA_NET_LOCAL_ADDRESS,'127.0.0.1')
  assert.deepEqual(Object.keys(first.env).sort(),[
    'WINDIR','SystemRoot','PATH','HOME','USERPROFILE','HOMEDRIVE','HOMEPATH','LOCALAPPDATA','APPDATA',
    'TEMP','TMP','SCFA_NET_LOCAL_ADDRESS','SCFA_ONLINE_VAULT'
  ].sort())
  for (const key of ['LOCALAPPDATA','APPDATA','HOME','USERPROFILE','TMP','TEMP','SCFA_ONLINE_VAULT']) {
    assert.ok(first.env[key].startsWith(cwd+'\\'))
    assert.notEqual(first.env[key],second.env[key])
  }
  const value=flag=>first.args[first.args.indexOf(flag)+1]
  assert.equal(value('--replay'),args.replay)
  assert.equal(value('--focus'),'-1')
  assert.equal(value('/init'),win32.join(args.root,'init.lua'))
  for(const flag of ['/nosound','/notelemetry','/nobugreport','/nosteam']) assert.ok(first.args.includes(flag))
  for(const flag of ['--disk-trace','--blueprint-order','--digests','--state-digests','--sync-dump','--lane-sizes','/prefs','/log']) {
    assert.equal(win32.dirname(value(flag)),cwd)
  }
})

test('rejects reordered or foreign mounts, incorrect engine, game and fixes', () => {
  const root='D:\\Local Edition',local='D:\\Local'
  const packages='effects env etc loc lua meshes projectiles textures units'.split(' ').map(x=>'packages/'+x+'.nx2')
  const log=[
    'info: Engine build: 3478e16 x64 Release (master, 2026.12.004-522-g3478e16)',
    ...packages.concat('content').map(f=>"info: DISK: AddSearchPath: '"+win32.join(root,f).toLowerCase()+"', exposed as '/'"),
    "info: DISK: AddSearchPath: 'd:\\local\\scfa-re\\scfa-606cdcc464c9d167\\scfa.nx2', exposed as '/scfa/'",
    "info: FAF game version 3840 (replay), sim fixes 0x1F (the launch's record)",
    'debug: Lua sim environment initialized with game version 3840, game type FAF and at commit hash d0f37b8a19aa1e6986edbe009a43652a25b37ab6'
  ]
  const verify=lines=>checkMounts(lines.join('\r\n'),root,local)
  assert.equal(verify(log).length,11)
  const controlled = lines => checkMounts(lines.join('\r\n'), root, local, 'syrtis-peer')
  const recorded = log.map(line => line.replace("the launch's record", 'game version'))
  assert.equal(controlled(recorded).length, 11)
  assert.throws(() => verify(recorded))
  assert.throws(() => controlled(log))
  assert.throws(() => controlled(recorded.concat(recorded.at(-2))))
  assert.throws(() => controlled(recorded.map(line => line.replace('0x1F', '0x1E'))))
  for (const wrong of [log.toSpliced(2,1),log.concat(log[1]),log.with(3,log[4]).with(4,log[3]),log.concat(log.at(-1))]) {
    assert.throws(()=>verify(wrong))
  }
  for(const item of ['3478e16','3840','0x1F','606cdcc464c9d167','d0f37b8','effects.nx2','content']) {
    assert.throws(()=>verify(log.map(line=>line.replace(item,'other'))))
  }
})

test('a named skirmish mismatch must identify the original report at the same beat',()=>{
  const stored='1'.repeat(32), computed='2'.repeat(32), name='Seat (1) [A]+'
  const input={recording:{producer:'skirmish'},header:{sources:[{name}]},reports:[{beat:50,digest:stored,source:0}]}
  function parse(line, data=input){
    return checkMessages('warning: '+line,'[headless] DESYNC-LINE '+line,1,data)
  }
  const message='Beat 50 checksum does not match: '+computed+' (sim) != '+stored+' ('+name+').'
  assert.deepEqual(parse(message),[{beat:50,computed,stored}])
  for(const bad of [message.replace('50','100'),message.replace(name,'Seat (1) A'),
    message.replace(stored,'a'.repeat(32)),message.replace(name,'one\ttwo')])assert.throws(()=>parse(bad))
  assert.throws(()=>parse(message,{...input,header:{sources:[]}}))
  assert.throws(()=>parse(message,{...input,recording:{producer:'local'}}))
  assert.throws(()=>parse(message,{...input,reports:[]}))
})

test('binds the desync diagnostic to the ordered native warning lines', () => {
  const msg='Beat 50 checksum does not match: '+'c'.repeat(32)+' (sim) != '+'a'.repeat(32)+' (server).'
  const log='warning: '+msg
  const stdout='[headless] DESYNC-LINE '+msg
  assert.equal(checkMessages(log,stdout,1).length,1)
  for(const args of [[log,stdout,0],[log,'',1],[log,stdout.replace('50','100'),1],[log,stdout+'\n'+stdout,1]]) {
    assert.throws(()=>checkMessages(...args))
  }
})

test('requires the accessed generation as well as the mounted generation', () => {
  checkGeneration({generation:'606cdcc464c9d167'})
  assert.throws(()=>checkGeneration({generation:'0000000000000000'}))
})

test('a clean verdict cannot excuse errors on either diagnostic stream', () => {
  const valid='[headless] VERDICT ended=True mismatches=0 crash=False'
  checkDiagnostics(valid,'')
  for (const fault of ['[headless] ERROR: no input','[headless] crash=True','[headless] timeout=True',
    'fatal: input','[helper] [ERROR] failed to read','2 errors']) {
    assert.throws(()=>checkDiagnostics(valid+'\n'+fault,''))
    assert.throws(()=>checkDiagnostics(valid,fault))
  }
  assert.throws(()=>checkDiagnostics(valid,valid))
  assert.throws(()=>checkDiagnostics(valid,'[helper] '+valid))
  assert.throws(()=>checkDiagnostics('[helper] '+valid,''))
  assert.throws(()=>checkDiagnostics(valid,'[headless] VERDICT ended=False mismatches=0 crash=True'))
})

test('only structured native records can carry nonzero mismatch counts', () => {
  const message='Beat 50 checksum does not match: '+'1'.repeat(32)+' (sim) != '+'2'.repeat(32)+' (server).'
  const output=['[headless] DESYNC-LINE '+message,
    '[headless] beats=78 last-beat=77 game-over=True desync-reports=1 digests=2 load=1.1s play=40.3s',
    '[headless] VERDICT ended=True mismatches=1 crash=False'].join('\n')
  checkDiagnostics(output,'')
  checkMessages('warning: '+message,output,1)
  for (const suffix of ['CRASH: stopped','TIMEOUT: exceeded limit','mismatches=1','2 desyncs',
    'desync-reports=001','1 mismatch','[helper] [TIMEOUT] stopped','runtime errors: 1']) {
    const line='[headless] '+suffix
    assert.throws(()=>checkDiagnostics(output+'\n'+line,''))
    assert.throws(()=>checkDiagnostics(output,line))
  }
  for (const suffix of ['desync-reports=0','mismatches=0','0 desyncs','errors: 0','crash=False','timeout=0']) {
    const line='[headless] '+suffix
    checkDiagnostics(line,line)
  }
})
