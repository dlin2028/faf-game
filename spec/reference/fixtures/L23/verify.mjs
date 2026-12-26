import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { dirname,join,resolve } from 'node:path'
import { mkdirSync,readFileSync,readdirSync,writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { setPriority,constants } from 'node:os'
import { pathToFileURL } from 'node:url'

assert.equal(process.argv.length,5,'verify.mjs L22_SOURCE BUILD FRESH_RESULTS')
const [source,build,results]=process.argv.slice(2).map(s=>resolve(s))
assert.equal(dirname(build),resolve(import.meta.dirname,'..'))
assert.equal(dirname(results),dirname(build))
assert.equal(process.platform,'win32')
setPriority(constants.priority.PRIORITY_LOW)
const hash=b=>createHash('sha256').update(b).digest('hex')
const pin=file=>hash(readFileSync(file))
const json=file=>JSON.parse(readFileSync(file,'utf8'))
const save=(file,bytes)=>writeFileSync(file,bytes,{flag:'wx'})
const verified=(path,digest)=>assert.equal(pin(path),digest,'unexpected binary or verifier')
const receipts=[]
const probes=[]
const denials=[]
const arms=['S','R','RP']
const entries=[...arms,...arms.map(a=>'probe-'+a),'probe-GPU']
mkdirSync(results)
const portable=join(results,'portable')
mkdirSync(portable)
for(const [name,expected] of Object.entries({
  'negative.mjs':'75db418cca2d032ee0766ec222d5b6d663a98a201d2f0f7c9627cb37341e6df7',
  'invoke.mjs':'f7b4b422f160c471babb9dc8070db90032b9b23a09df468c6fce5d441139772e'
})) {
  const text=readFileSync(join(source,name),'utf8').replaceAll('\r\n','\n')
  assert.equal(hash(text),expected)
  save(join(portable,name),text)
}
const {isolatedEnv}=await import(pathToFileURL(join(portable,'invoke.mjs')))
for(const id of entries) {
  const receipt=json(join(build,id,'receipt.json'))
  assert.equal(receipt.id,id)
  assert.equal(receipt.names,id==='S'||id==='probe-S'?877:id.includes('RP')?884:883)
  assert(/^[a-f0-9]{64}$/.test(receipt.binary))
  const exe=join(build,id,arms.includes(id)?'l22-reader.exe':'probe.exe')
  verified(exe,receipt.binary)
  for(const [name,digest] of Object.entries(receipt.units)) {
    assert.match(name,/^[\w.-]+\.cpp$/)
    verified(join(build,name),digest)
    verified(join(build,name+'.obj'),json(join(build,name+'.done.json')).sha256)
  }
  receipts.push(receipt)
}
const baseline=json(join(source,'reader-negative.json'))
for(const id of arms) {
  const arm=join(results,id)
  mkdirSync(arm)
  for(const name of ['l22-reader.exe','receipt.json'])save(join(arm,name),readFileSync(join(build,id,name)))
  const dst=join(results,'negative-'+id)
  const env=isolatedEnv(arm)
  const r=spawnSync(process.execPath,[join(portable,'negative.mjs'),arm,dst],
    {cwd:arm,env,windowsHide:true,encoding:'utf8',timeout:150000})
  save(join(arm,'stderr.txt'),r.stderr??'')
  save(join(arm,'stdout.txt'),r.stdout??'')
  if(r.error)throw r.error
  assert.equal(r.status,0,id+' negative checks')
  const receipt=json(join(dst,'negative.json'))
  assert.equal(receipt.binary,receipts.find(it=>it.id===id).binary)
  assert.deepEqual(receipt.probes,baseline.probes)
  denials.push({id,tests:receipt.probes.length,matchingL22:true})
  console.log(id,'negative probes',receipt.probes.length)
}
for(const id of entries.filter(s=>s.startsWith('probe-'))) {
  const dir=join(results,id)
  mkdirSync(dir)
  const env=isolatedEnv(dir)
  const exe=join(build,id,'probe.exe')
  const before=readdirSync(dir,{recursive:true}).sort()
  const r=spawnSync(exe,[],{cwd:dir,env,windowsHide:true,encoding:'utf8',timeout:30000})
  const after=readdirSync(dir,{recursive:true}).sort()
  save(join(dir,'stderr.txt'),r.stderr??'')
  save(join(dir,'stdout.txt'),r.stdout??'')
  if(r.error)throw r.error
  const gpu=id==='probe-GPU',resource=id!=='probe-S',getter=id==='probe-RP'
  console.log(id,'status',r.status)
  assert.equal(r.status,gpu?73:0)
  assert.equal(r.signal,null)
  const markers=['L23 memory preferences initialized']
  if(resource) {
    before.push('l23-private-synthetic.dds')
    assert.deepEqual(readFileSync(join(dir,'l23-private-synthetic.dds')),Buffer.from('fixture\0'))
    markers.push('L23 d3d prefetch resolved handles 0')
  }
  if(getter)markers.push(...Array(2).fill('L23 GetPreference lookup completed'))
  if(gpu)markers.push('L23 unsupported graphics device request')
  assert.deepEqual(after,before.sort())
  assert.deepEqual(r.stderr.replaceAll('\r\n','\n'),markers.join('\n')+'\n')
  assert.equal(r.stdout.replaceAll('\r\n','\n'),gpu?'':'L23 probe passed\n')
  verified(exe,receipts.find(s=>s.id===id).binary)
  probes.push({id,status:r.status,emptyProfile:true,realFactory:resource,syntheticMap:resource,
    getterLookups:getter?2:0,unsupportedDeviceRefused:gpu})
}
save(join(results,'screened.json'),JSON.stringify({receipts,denials,probes},null,2)+'\n')
