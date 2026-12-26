import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { dirname,join,basename,resolve } from 'node:path'
import { readFileSync,writeFileSync,mkdirSync,existsSync,appendFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { setPriority,constants,freemem } from 'node:os'
import { pins,unit } from './units.mjs'

const hash=b=>createHash('sha256').update(b).digest('hex')
const pin=f=>hash(readFileSync(f))
const text=f=>readFileSync(f,'utf8')
const json=f=>JSON.parse(text(f))
const record=(f,b)=>writeFileSync(f,b,{flag:'wx'})
const args=process.argv.slice(2)
assert.equal(args.length,5,'build.mjs RELEASE ENGINE L22_SOURCE L22_BUILD WORK')
assert.equal(process.platform,'win32')
const [release,engine,source,base,out]=args.map(p=>resolve(p))
assert.equal(dirname(out),resolve(import.meta.dirname,'..'))
setPriority(constants.priority.PRIORITY_LOW)
const local=name=>join(out,name)
const own=file=>join(import.meta.dirname,file)
const inputs={release,engine,source,base,out,revision:'3478e1617c8d20e97d5ec1789c58b70ebf759406'}
function stage(f,bytes) {
  if(existsSync(f))assert.equal(pin(f),hash(bytes),'changed build parameter, use a new directory')
  else record(f,bytes)
}
function directory(path){if(!existsSync(path))mkdirSync(path)}
directory(out)
stage(local('inputs.json'),JSON.stringify(inputs))
const temp=local('temp')
directory(temp)
const {SystemRoot,windir}=process.env
const env={SystemRoot,windir,TEMP:temp,TMP:temp,USERPROFILE:temp,APPDATA:temp,LOCALAPPDATA:temp}
const compiler=join(engine,'tmp/llvm/bin/clang-cl.exe')
const linker=join(engine,'tmp/llvm/bin/lld-link.exe')
const inspect=join(engine,'tmp/llvm/bin/llvm-readobj.exe')
const reference=json(join(source,'reader-build.json')),previous=json(join(base,'receipt.json'))
const db=join(release,'compile_commands.json'),ninja=join(release,'build.ninja')
for(const [key,file] of Object.entries({compiler,linker,database:db,ninja}))assert.equal(pin(file),previous[key],key)
for(const key of ['compiler','linker','sources','built','profile'])assert.deepEqual(previous[key],reference[key],key)
assert.equal(pin(join(base,'objects.json')),previous.objects)
assert.equal(pin(join(base,'l22-reader.exe')),previous.binary)
assert.equal(pin(inspect),'b03ac8e80893c2bb40f39bbb240203c76be8ca85c5b22c1d04e973c5ddd4e42b')
assert.equal(pin(join(engine,'cmake/HeadlessImports.cmake')),'8151eba78d9794d4f64cf69c7e70ba031d0319495f998a9407086424cd8703d5')
for(const [file,digest] of Object.entries(previous.profile))assert.equal(pin(join(base,file)),digest)
const commands=JSON.parse(text(db))
const lines=text(ninja).split(/\r?\n/)
const li=lines.findIndex(line=>line.startsWith('build src\\headless_x64.exe: CXX_EXECUTABLE_LINKER__headless_Release '))
assert(li>0)
const list=lines[li].split(' | ')[0].split(' ').slice(3)
const objects=json(join(base,'objects.json'))
assert.equal(list.length,877)
assert.deepEqual(list,objects.map(([name])=>name))
const old=objects.map(([file,expected])=>{
  assert(/^[\w.\\]+\.(?:obj|res)$/.test(file)&&!file.includes('..'))
  const name=basename(file,'.obj')
  const path=Object.hasOwn(previous.built,name)?join(base,name+'.obj'):join(release,file)
  assert.equal(pin(path),expected,file)
  return path
})
assert.equal(old.filter(path=>dirname(path)===base).length,4)
const flags=lines[li+2].split('LINK_FLAGS = ')[1]
const libs=lines[li+3].split('LINK_LIBRARIES = ')[1]
assert(flags&&libs&&!/\/(?:out|implib|pdb):/i.test(flags+libs))
const paths=libs.replace(/(?:src|cmake)\\[\w\\.]+\.lib/g,file=>'"'+join(release,file)+'"')
function capacity(id) {
  const powershell=join(SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe')
  const script='$m=Get-CimInstance -ClassName Win32_PerfFormattedData_PerfOS_Memory -Property CommittedBytes,CommitLimit; [Console]::Write([long]($m.CommitLimit-$m.CommittedBytes))'
  const m=spawnSync(powershell,['-NoProfile','-NonInteractive','-Command',script],
    {cwd:out,env,windowsHide:true,timeout:15000,encoding:'utf8'})
  if(m.error) throw m.error
  assert.equal(m.status,0,'memory measurement failed')
  const commit=Math.floor(Number(m.stdout)/(1024*1024)),ram=Math.floor(freemem()/(1024*1024))
  appendFileSync(local('memory.tsv'),[new Date().toISOString(),id,ram,commit].join('\t')+'\n')
  console.log(id,'physical MiB',ram,'commit MiB',commit)
  if(!(ram>2000&&commit>2000)) {
    console.log('Capacity stop. Repeat this command with the same work directory after capacity returns.')
    process.exit(75)
  }
}
const tool=(tool,id,options,target)=>{
  const receipt=local(id+'.done.json')
  stage(local(id+'.rsp'),options+'\n')
  if(existsSync(receipt)){
    assert.equal(pin(target),json(receipt).sha256,id)
    return target
  }
  capacity(id)
  const r=spawnSync(tool,['@'+id+'.rsp'],{cwd:out,env,windowsHide:true,encoding:'utf8',timeout:300000})
  const log=(r.stdout||'')+'\n'+(r.stderr||'')+(r.error?.message||'')
  record(local(id+'.log'),log)
  if(r.error)throw r.error
  assert.equal(r.status,0,id+' '+log.slice(0,1200))
  record(receipt,JSON.stringify({sha256:pin(target)}))
  return target
}
const compiled={}
function compile(path,body,probe='') {
  const original=join(engine,'src',path),name=probe||basename(path)
  const rows=commands.filter(r=>r.file===original&&r.output.startsWith('src\\CMakeFiles\\scfa_engine.dir\\'))
  assert.equal(rows.length,1,path)
  const [{command,output,directory:root}]=rows
  assert.equal(resolve(root),release)
  assert(command.startsWith(compiler+' ')&&command.endsWith(' -c -- '+original))
  const stop=command.indexOf(' /Fo'+output+' ')
  assert(stop>0)
  const flags=command.slice(compiler.length+1,stop)
  assert(!/\/(?:Fo|Fd|Yc)/.test(flags))
  const file=local(name)
  stage(file,body)
  compiled[name]=hash(body)
  const obj=file+'.obj'
  const options=flags+' /I"'+dirname(original)+'" /Fo"'+obj+'" /Fd"'+file+'.pdb" -c -- "'+file+'"'
  return tool(compiler,name,options,obj)
}
function imports(binary,id) {
  const r=spawnSync(inspect,['--coff-imports',binary],{cwd:out,env,windowsHide:true,encoding:'utf8',timeout:30000})
  if(r.error)throw r.error
  assert.equal(r.status,0)
  stage(local(id+'.imports'),r.stdout)
  const dlls=[],admission=[]
  for(const line of r.stdout.split(/\r?\n/)) {
    const name=/^\s*Name: (.+)$/.exec(line)
    if(name) {
      const dll=name[1].toLowerCase()
      assert(['bcrypt.dll','kernel32.dll','advapi32.dll','ole32.dll','shell32.dll','shlwapi.dll','ws2_32.dll','dbghelp.dll',
        'api-ms-win-core-synch-l1-2-0.dll'].includes(dll),dll)
      dlls.push(dll)
    }
    const symbol=/^\s*Symbol: ([A-Za-z0-9_]+)/.exec(line)
    if(dlls.at(-1)==='ole32.dll'&&symbol)assert(['CoInitialize','CoInitializeEx','CoUninitialize'].includes(symbol[1]))
    if(dlls.at(-1)==='bcrypt.dll'&&/^\s*Symbol:/.test(line))admission.push(symbol?.[1])
  }
  assert(dlls.includes('kernel32.dll'))
  assert.deepEqual(admission.sort(),id.startsWith('probe-')?[]:
    ['BCryptCloseAlgorithmProvider','BCryptHash','BCryptOpenAlgorithmProvider'])
  return dlls.sort()
}
const inherited=imports(join(base,'l22-reader.exe'),'control')
function link(id,names,leaf) {
  directory(local(id))
  const binary=join(out,id,leaf+'.exe')
  const body=names.map(name=>'"'+name+'"').join('\n')+'\n'+paths+'\n/nologo /threads:1 /out:"'+binary+
    '" /implib:"'+binary+'.lib" /pdb:"'+binary+'.pdb" /version:0.0 '+flags
  tool(linker,'link-'+id,body,binary)
  const dlls=imports(binary,id)
  assert(dlls.every(name=>inherited.includes(name)),'new imported library')
  const receipt={id,binary:pin(binary),dlls,base:previous.binary,objects:previous.objects,
    names:names.length,units:Object.fromEntries(names.filter(n=>dirname(n)===out).map(n=>[basename(n,'.obj'),compiled[basename(n,'.obj')]]))}
  stage(join(out,id,'receipt.json'),JSON.stringify(receipt,null,2)+'\n')
  console.log(id,receipt.binary)
}
const replacements={}
const extra=[]
function add(path,replace=false) {
  const input=join(engine,'src',path)
  assert.equal(pin(input),pins[path])
  const name=basename(path)
  const obj=compile(path,unit(name,text(input)))
  if(replace) {
    assert.equal(old.filter(n=>basename(n)===basename(obj)).length,1)
    replacements[basename(obj)]=obj
  }else {
    assert(!old.some(n=>basename(n)===basename(obj)))
    extra.push(obj)
  }
}
const readProbe=text(own('probe.cpp')).replaceAll('\r\n','\n')
function arm(id) {
  const objects=[...old.map(file=>replacements[basename(file)]??file),...extra]
  link(id,objects,'l22-reader')
  for(const device of id==='R'?[false,true]:[false]) {
    const tag='probe-'+(device?'GPU':id)
    const body=['#define L23_RESOURCE '+Number(id!=='S'),'#define L23_GETTER '+Number(id==='RP'),
      '#define L23_DEVICE_NEGATIVE '+Number(device),readProbe].join('\n')
    const probe=compile('moho/misc/StartupHelpers.cpp',body,tag+'.cpp')
    link(tag,objects.map(f=>basename(f)==='HeadlessEntry.cpp.obj'?probe:f),'probe')
  }
}
add('moho/misc/StartupHelpers.cpp',true)
arm('S')
for(const path of Object.keys(pins).slice(2,-1))add(path)
add('moho/serialization/CPrefetchSet.cpp',true)
arm('R')
add('moho/app/StartupClientHelpers.cpp')
arm('RP')
