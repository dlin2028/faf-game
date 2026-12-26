import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { basename,dirname,join,resolve } from 'node:path'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { setPriority,constants } from 'node:os'

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const pin=file=>hash(readFileSync(file))
const text=file=>readFileSync(file,'utf8')
const sources=[
  ['src/headless/HeadlessEntry.cpp','eaa1c082692712dd6ebb71260aba4b6ec7b665a8c6fe52099e2a77c15d4f9d03'],
  ['src/moho/misc/ReplaySessionSetup.cpp','2c4debd73f954519ac8eae0ea7f3d19424d3fb1fe14a35161ad741cbe1474e48'],
  ['src/moho/sim/FafGameVersion.cpp','40cf328d81bbad84449cbc2681d3b6f33f2f8feb6d9afeb21df86011263548ba'],
  ['src/headless/ReplayRunner.cpp','3adafb40232649530354cda10b4b50fa75efed1b4de7b6005a218107517dc062']
]

function runner(src) {
  const lines=src.split('\n')
  const add=(n,code)=>{lines[n-1]=code+'\n'+lines[n-1]}
  add(97,[
    '#include "L22Profile.h"',
    'namespace moho {',
    '  fa::auto_ptr<SWldSessionInfo> L22_OpenStockRecording();',
    '  bool L22_BeginStockSession(const SWldSessionInfo&);',
    '}'
  ].join('\n'))
  add(497,[
    '      if (l22::stage==l22::Stage::accepted) {',
    '        if (options.replayPath!=l22::input || options.focusArmy!=-1 || skipBeats || rejoinRehearsal || options.seats) {',
    '          result.error="L22 unexpected reader options";',
    '          return result;',
    '        }',
    '        sessionInfo=moho::L22_OpenStockRecording();',
    '        if (!sessionInfo.get() || !moho::L22_BeginStockSession(*sessionInfo)) {',
    '          result.error="L22 stock profile failed";',
    '          return result;',
    '        }',
    '      } else {'
  ].join('\n'))
  add(500,'      }')
  add(602,'    if (l22::stage!=l22::Stage::playing) {')
  add(603,'    }')
  add(1298,[
    '        if (l22::stage==l22::Stage::playing && (result.beats>=586 || packet->mCurBeat!=result.beats)) {',
    '          result.error="L22 unexpected observation interval";',
    '          stopped=true;',
    '          break;',
    '        }'
  ].join('\n'))
  return lines.join('\n')
}

const args=process.argv.slice(2)
assert.equal(args.length,3,'build.mjs RELEASE ENGINE NEW_LAB_DIR')
const [root,engine,out]=args.map(s=>resolve(s))
assert.equal(process.platform,'win32')
assert.equal(dirname(out),resolve(import.meta.dirname,'..'))
setPriority(constants.priority.PRIORITY_LOW)
mkdirSync(out)
const save=(file,data)=>writeFileSync(join(out,file),data,{flag:'wx'})
const temp=join(out,'temp')
mkdirSync(temp)
const {SystemRoot,windir}=process.env
const env={SystemRoot,windir,TEMP:temp,TMP:temp,USERPROFILE:temp,APPDATA:temp,LOCALAPPDATA:temp}
const compiler=join(engine,'tmp/llvm/bin/clang-cl.exe'),linker=join(engine,'tmp/llvm/bin/lld-link.exe')
const db=join(root,'compile_commands.json'),ninja=join(root,'build.ninja')
const metadata={compiler:pin(compiler),linker:pin(linker),database:pin(db),ninja:pin(ninja),sources:{},profile:{},built:{}}
assert.equal(metadata.compiler,'6692256b824551ab2cae62d4b8351b2357ec79fe5ddd6129b5f6d95616140383')
assert.equal(metadata.linker,'09e9fd8c1bba1ac771f45f3c79f0c08ad3f1fa249fe64aed33764292f9240e5b')
const commands=JSON.parse(text(db))
function execute(tool,name,options) {
  save(name+'.rsp',options+'\n')
  const r=spawnSync(tool,['@'+name+'.rsp'],{cwd:out,env,windowsHide:true,timeout:300000,encoding:'utf8'})
  const log=(r.stdout||'')+'\n'+(r.stderr||'')+(r.error?.message||'')
  save(name+'.log',log)
  console.log(name,r.status)
  if(r.status!==0)throw r.error||new Error(log.slice(0,1300))
}
for(const file of ['L22Profile.h','L22Setup.inl','L22Session.inl','L22Entry.cpp']){
  const code=text(join(import.meta.dirname,file)).replaceAll('\r\n','\n')
  metadata.profile[file]=hash(code)
  save(file,code)
}
const replacements=new Map()
for(const [path,sha] of sources){
  const original=join(engine,path),name=basename(path)
  assert.equal(pin(original),sha,name)
  metadata.sources[path]=sha
  const local=name==='HeadlessEntry.cpp'?'L22Entry.cpp':name
  if(local===name){
    const src=text(original).replaceAll('\r\n','\n')
    const body=name==='ReplayRunner.cpp'?runner(src):src+'\n#include "'+
      (name==='ReplaySessionSetup.cpp'?'L22Setup.inl':'L22Session.inl')+'"\n'
    save(local,body)
  }
  const copy=join(out,local)
  metadata.built[name]=pin(copy)
  const prefix=path.startsWith('src/headless/')?'src\\CMakeFiles\\headless.dir\\':'src\\CMakeFiles\\scfa_engine.dir\\'
  const rows=commands.filter(row=>row.file===original&&row.output.startsWith(prefix))
  assert.equal(rows.length,1)
  const [{directory,command,output}]=rows
  assert.equal(resolve(directory),root)
  assert(command.startsWith(compiler+' ')&&command.endsWith(' -c -- '+original))
  const stop=command.indexOf(' /Fo'+output+' ')
  assert(stop>0)
  const flags=command.slice(compiler.length+1,stop)
  assert(!/\/(?:Fo|Fd|Yc)/.test(flags))
  const obj=join(out,name+'.obj')
  execute(compiler,name,flags+' /I"'+dirname(original)+'" /Fo"'+obj+'" /Fd"'+join(out,name+'.pdb')+'" -c -- "'+copy+'"')
  replacements.set(output,obj)
}
const lines=text(ninja).split(/\r?\n/)
const i=lines.findIndex(line=>line.startsWith('build src\\headless_x64.exe: CXX_EXECUTABLE_LINKER__headless_Release '))
assert(i>0)
const files=lines[i].split(' | ')[0].split(' ').slice(3)
assert.equal(files.length,877)
assert.equal(files.filter(s=>replacements.has(s)).length,4)
const objects=[]
const names=files.map(file=>{
  assert(/^[\w.\\]+\.(?:obj|res)$/.test(file)&&!file.includes('..'))
  const input=replacements.get(file)??join(root,file)
  objects.push([file,pin(input)])
  return '"'+input+'"'
})
save('objects.json',JSON.stringify(objects))
metadata.objects=pin(join(out,'objects.json'))
const flags=lines[i+2].split('LINK_FLAGS = ')[1]
const libs=lines[i+3].split('LINK_LIBRARIES = ')[1]
assert(flags&&libs&&!/\/(?:out|implib|pdb):/i.test(flags+libs))
const paths=libs.replace(/(?:src|cmake)\\[\w\\.]+\.lib/g,file=>'"'+join(root,file)+'"')
execute(linker,'link',names.join('\n')+'\n'+paths+'\n/nologo /out:l22-reader.exe /implib:l22-reader.lib /pdb:l22-reader.pdb /version:0.0 '+flags)
metadata.binary=pin(join(out,'l22-reader.exe'))
save('receipt.json',JSON.stringify(metadata,null,2)+'\n')
console.log(metadata.binary)
