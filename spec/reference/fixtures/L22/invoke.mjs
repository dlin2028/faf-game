import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync,mkdirSync,readFileSync,realpathSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
export const recording='dc5210132d508f3e335bfc28673613a7cfd1b787cb8ebc43e8b94eddd86050bc'
export const recipe='cc0c7a738317709b869956738f4f30320cdedd7badb013056cea49d229e30c5b'
const lua='316f493f92a8cb535d927a4b7f0cb779bf060d1ca1f7bd8b47898b2db580bcc3'

export function args(dir) {
  assert.equal(dir,resolve(dir))
  const p=leaf=>join(dir,leaf)
  return [
    '--replay',p('input.scfareplay'),'--focus','-1','--timeout','2',
    '--disk-trace',p('access.txt'),'--blueprint-order',p('registry.txt'),
    '--state-digests',p('states.txt'),'--digests',p('checks.txt'),
    '--sync-dump',p('sync.bin'),'--lane-sizes',p('lanes.csv'),
    '/init',p('stock.lua'),'/prefs',p('empty.prefs'),'/log',p('reader.log'),
    '/nosound','/nosteam','/notelemetry','/nobugreport'
  ]
}

export function isolatedEnv(dir) {
  const {SystemRoot,windir}=process.env
  const env={SystemRoot,windir}
  for(const key of ['USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','SCFA_ONLINE_VAULT']){
    env[key]=join(dir,key)
    mkdirSync(env[key])
  }
  return env
}

export function pinned(file,expected,limit) {
  const st=lstatSync(file)
  assert(st.isFile()&&st.nlink===1&&st.size>0&&st.size<=limit,'file boundary')
  assert.equal(realpathSync.native(file).toLowerCase(),resolve(file).toLowerCase(),'file location')
  const bytes=readFileSync(file)
  assert(bytes.length===st.size&&digest(bytes)===expected,'file identity')
  return bytes
}

// The operator separately validates the private mounted roots. This module never starts a reader.
export async function preflight(project,dir,readerHash) {
  const path=leaf=>join(dir,leaf)
  pinned(path('l22-reader.exe'),readerHash,64*1024*1024)
  pinned(path('scfa-lua.nx2'),lua,64*1024*1024)
  pinned(path('stock.lua'),recipe,65536)
  pinned(path('input.scfareplay'),recording,6553)
  const {inspectFile}=await import(pathToFileURL(join(project,'tools/vanilla-inspect.mjs')))
  const reference=JSON.parse(readFileSync(join(project,'spec/reference/fixtures/L08/observation.json'),'utf8'))
  assert.deepEqual(inspectFile([path('input.scfareplay')]),reference,'L08 profile')
  return {reader:readerHash,recording,recipe,lua,profile:true}
}
