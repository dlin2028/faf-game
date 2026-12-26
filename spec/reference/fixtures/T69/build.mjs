import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { requireLab } from './checks.mjs'
import { setPriority, constants } from 'node:os'

const hash = data => createHash('sha256').update(data).digest('hex')
const pin = path => hash(readFileSync(path))
const text = path => readFileSync(path,'utf8')
const files = {
  driver:['src/moho/sim/SimDriver.cpp','78dc02e8dc4566e268cacaa06ec73ae65d049ddf4e1a4fa75a7dcb30a9b64462'],
  server:['src/server/ServerMain.cpp','b73cc3688d5d0dd86ad10a21cb58b7038df66b230ea5d897d702bf705e08f0bc']
}
const replace = (src,anchor,result) => {
  assert.equal(src.split(anchor).length,2,'Expected one anchor '+anchor)
  return src.replace(anchor,result)
}

function driver(src) {
  const issue = src.split('\n')[1518]
  return replace(src,issue,[
    '      if (t69::enabled) {',
    '        const int fence = mLastDequeuedBeat < 0 ? 0 : (mLastDequeuedBeat / 50 + 1) * 50;',
    '        if (lastBeatToIssue > fence) {',
    '          lastBeatToIssue = fence;',
    '          if (mNextIssueBeat > fence) {',
    '            waitMilliseconds = kIssueThreadIdleWaitMs;',
    '          }',
    '        }',
    '      }',
    issue
  ].join('\n'))
}

function server(src) {
  const listen = src.split('\n')[1421]
  const seconds = src.split('\n')[4188]
  src = replace(src,listen,[
    listen,
    '    t69::enabled = moho::CFG_GetArgOption("--strict-local-reports", 0, nullptr);',
    '    if (t69::enabled && (matchPath.empty() || listening || ReadOption("--checksum-period", text) ||',
    '        ReadOption("--restore", text) || ReadOption("--restore-folder", text) || ReadOption("--recover", text) ||',
    '        ReadOption("--live-replay", text) || ReadOption("--observe", text))) {',
    '      end.error = "Strict local reports require a fresh offline match and the default period";',
    '      return kExitBadInput;',
    '    }'
  ].join('\n'))
  return replace(src,seconds,[
    seconds,
    '    if (t69::enabled && end.error.empty() && (end.ended || end.stoppedBy == "--stop-beat")) {',
    '      const auto deadline = Clock::now() + std::chrono::seconds(30);',
    '      const bool pending = !driver->HasSyncData();',
    '      while (!driver->HasSyncData()) {',
    '        driver->Dispatch();',
    '        if (driver->HasSyncData()) break;',
    '        if (Clock::now() >= deadline) {',
    '          end.error = "No publication after the terminal packet";',
    '          break;',
    '        }',
    '        (void)::WaitForSingleObject(syncAvailable, 10);',
    '      }',
    '      if (end.error.empty()) {',
    '        Say("T69 closure beat %d wait %d", static_cast<int>(end.lastBeat), static_cast<int>(pending));',
    '      }',
    '    }'
  ].join('\n'))
}

const gate='#pragma once\nnamespace t69 { inline bool enabled = false; }\n'
export function integrate(engine,key) {
  const [path,sha]=files[key]
  const file=join(engine,path)
  assert.equal(pin(file),sha)
  const transform={driver,server}[key]
  return '#include "T69.h"\n'+transform(text(file).replaceAll('\r\n','\n'))
}

function build(root,engine,out) {
  requireLab()
  assert.equal(process.platform,'win32')
  setPriority(constants.priority.PRIORITY_LOW)
  assert(!existsSync(out) && relative(resolve(import.meta.dirname,'..'),dirname(out))==='')
  mkdirSync(out)
  const save=(f,b)=>writeFileSync(join(out,f),b,{flag:'wx'})
  const temp=join(out,'temp')
  mkdirSync(temp)
  const {SystemRoot,windir}=process.env
  const env={SystemRoot,windir,TMP:temp,TEMP:temp,USERPROFILE:temp,APPDATA:temp,LOCALAPPDATA:temp}
  const clang=join(engine,'tmp/llvm/bin/clang-cl.exe')
  const linker=join(engine,'tmp/llvm/bin/lld-link.exe')
  const index=join(root,'compile_commands.json')
  const ninja=join(root,'build.ninja')
  const commands=JSON.parse(text(index))
  const receipt={compiler:pin(clang),linker:pin(linker),ninja:pin(ninja),compileCommands:pin(index),source:{},changed:{}}
  function execute(tool,label,options) {
    const rsp=label+'.rsp'
    save(rsp,options+'\n')
    const p=spawnSync(tool,['@'+rsp],{cwd:out,env,windowsHide:true,encoding:'utf8',timeout:300000})
    save(label+'.log',(p.stdout||'')+'\n'+(p.stderr||'')+(p.error?.message||''))
    console.log(label,p.status)
    if(p.status!==0)throw p.error||new Error(text(join(out,label+'.log')).slice(0,1200))
  }
  save('T69.h',gate)
  receipt.gate=hash(gate)
  const replacements=new Map()
  for(const [key,[path,sha]] of Object.entries(files)){
    const file=join(engine,path)
    const name=basename(file)
    const child=join(out,name)
    save(name,integrate(engine,key))
    receipt.source[key]=sha
    receipt.changed[key]=pin(child)
    const rows=commands.filter(r=>r.file===file)
    assert.equal(rows.length,1)
    const [{command,output,directory}]=rows
    assert.equal(resolve(directory),root)
    assert(command.startsWith(clang+' '))
    const start = command.indexOf(' /Fo'+output+' ')
    assert(start>0 && command.endsWith(' -c -- '+file))
    const flags=command.slice(clang.length+1,start)
    assert(!flags.includes('/Fo')&&!flags.includes('/Fd')&&!flags.includes('/Yc'))
    const object=join(out,name+'.obj')
    execute(clang,key,flags+' /I"'+dirname(file)+'" /Fo"'+object+'" /Fd"'+join(out,key+'.pdb')+'" -c -- "'+child+'"')
    replacements.set(output,object)
  }
  const lines=text(ninja).split(/\r?\n/)
  const i=lines.findIndex(l=>l.startsWith('build src\\server_x64.exe: CXX_EXECUTABLE_LINKER__server_Release '))
  assert(i>0)
  const names=lines[i].split(' | ')[0].split(' ').slice(3)
  assert.equal(names.length,864)
  const objectPins=[]
  const objects=names.map(name=>{
    assert(/^[\w.\\]+\.(?:obj|res)$/.test(name)&&!name.includes('..'))
    const path=replacements.get(name)??join(root,name)
    objectPins.push([name,pin(path)])
    return '"'+path+'"'
  })
  assert.equal(names.filter(n=>replacements.has(n)).length,2)
  receipt.objects=hash(JSON.stringify(objectPins))
  save('objects.json',JSON.stringify(objectPins))
  const flags=lines[i+2].split('LINK_FLAGS = ')[1]
  const libs=lines[i+3].split('LINK_LIBRARIES = ')[1]
  assert(flags && libs && !/\/(?:out|implib|pdb):/i.test(flags+libs))
  const resolved=libs.replace(/(?:src|cmake)\\[\w\\.]+\.lib/g,file=>'"'+join(root,file)+'"')
  execute(linker,'link',objects.join('\n')+'\n'+resolved+'\n/nologo /out:server_x64.exe /implib:server_x64.lib /pdb:server_x64.pdb /version:0.0 '+flags)
  receipt.binary=pin(join(out,'server_x64.exe'))
  save('receipt.json',JSON.stringify(receipt,null,2)+'\n')
  console.log(receipt)
}

if(import.meta.main) {
  const args=process.argv.slice(2)
  assert.equal(args.length,3,'build.mjs READ_ONLY_RELEASE_DIR ENGINE_DIR NEW_LAB_SUBDIR')
  build(...args.map(v=>resolve(v)))
}
