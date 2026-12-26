import assert from 'node:assert/strict'
import { constants as fsFlags,copyFileSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync } from 'node:fs'
import { constants,setPriority } from 'node:os'
import { dirname,join,resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { args,digest,isolatedEnv,recording,recipe,pinned } from './invoke.mjs'

assert.equal(process.argv.length,4,'negative.mjs BUILD FRESH_PRIVATE_LAB')
const [build,root]=process.argv.slice(2).map(s=>resolve(s))
assert.equal(dirname(build),dirname(root))
assert.equal(dirname(root),resolve(import.meta.dirname,'..'))
assert.equal(process.platform,'win32')
setPriority(constants.priority.PRIORITY_LOW)
mkdirSync(root)
const {binary}=JSON.parse(readFileSync(join(build,'receipt.json'),'utf8'))
const exe=join(root,'l22-reader.exe')
copyFileSync(join(build,'l22-reader.exe'),exe,fsFlags.COPYFILE_EXCL)
pinned(exe,binary,64*1024*1024)
const save=(dir,file,data)=>writeFileSync(join(dir,file),data,{flag:'wx'})
function snapshot(dir) {
  return readdirSync(dir,{recursive:true}).sort().map(name=>{
    const path=join(dir,name)
    return [name,lstatSync(path).isDirectory()?'directory':digest(readFileSync(path))]
  })
}

const probes=[]
const malformed=prefix=>{
  const bytes=Buffer.alloc(6553)
  bytes.write(prefix,'ascii')
  return bytes
}
const stock=malformed('Supreme Commander v1.60.   6\0\r\n\0Replay v1.9\r\n')
const badRecipe=Buffer.from('-- synthetic invalid init\n')
assert.notEqual(digest(badRecipe),recipe)
function probe(id,stage,{input,mutate,output}={}) {
  const dir=join(root,id)
  mkdirSync(dir)
  const env=isolatedEnv(dir)
  if(input!==undefined) {
    assert.notEqual(digest(input),recording)
    save(dir,'input.scfareplay',input)
  }
  if(output) save(dir,output,'untouched\n')
  save(dir,'stock.lua',badRecipe)
  assert.throws(()=>pinned(join(dir,'stock.lua'),recipe,65536),/file identity/)
  const before=snapshot(dir)
  const a=args(dir)
  const argv=mutate?mutate(a,dir):a
  const r=spawnSync(exe,argv,{cwd:dir,env,windowsHide:true,timeout:10000,maxBuffer:65536,encoding:'utf8'})
  const after=snapshot(dir)
  save(dir,'stderr.txt',r.stderr??'')
  save(dir,'stdout.txt',r.stdout??'')
  if(r.error) throw r.error
  assert.equal(r.status,64,id)
  assert.equal(r.signal,null,id)
  assert.equal(r.stdout,'',id)
  assert.equal(r.stderr.replaceAll('\r\n','\n'),'L22 refusal '+stage+'\n',id)
  assert.deepEqual(after,before,id)
  probes.push({id,stage,status:r.status,unchanged:true})
}
probe('no-cli','arguments',{mutate:()=>[]})
probe('unused-switch','arguments',{mutate:a=>[...a,'--unexpected']})
probe('unknown-mode','arguments',{mutate:a=>a.with(0,'--different-mode')})
probe('wrong-focus','arguments',{mutate:a=>a.with(3,'0')})
probe('other-limit','arguments',{mutate:a=>a.with(5,'3')})
probe('reorder','arguments',{mutate:a=>[...a.slice(2,4),...a.slice(0,2),...a.slice(4)]})
probe('input-location','arguments',{mutate:(a,d)=>a.with(1,join(d,'other.scfareplay'))})
probe('output-location','arguments',{mutate:(a,d)=>a.with(7,join(d,'other.txt'))})
probe('init-location','arguments',{mutate:(a,d)=>a.with(19,join(d,'other.lua'))})
probe('stale-prefs','output',{output:'empty.prefs'})
probe('stale-record','output',{output:'states.txt'})
probe('absent','recording')
probe('empty','recording',{input:Buffer.alloc(0)})
probe('short','recording',{input:Buffer.alloc(6552)})
probe('long','recording',{input:Buffer.alloc(6554)})
probe('all-zero','recording',{input:Buffer.alloc(6553)})
probe('foreign-family','recording',{input:malformed('Supreme Commander v1.50.3840\0')})
probe('prefix-only','recording',{input:stock})
probe('malformed','recording',{input:Buffer.alloc(6553,255)})
pinned(exe,binary,64*1024*1024)
save(root,'negative.json',JSON.stringify({binary,probes},null,2)+'\n')
console.log('negative probes',probes.length)
