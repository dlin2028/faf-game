import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const project = process.env.D1_PROJECT || resolve(import.meta.dirname,'../../../..')
assert.ok(isAbsolute(project),'D1_PROJECT must be absolute')
const fixtures = resolve(project,'spec/reference/fixtures')
const load = file => import(pathToFileURL(resolve(fixtures,file)))
export const t96 = await load('T96/fixture.mjs')
export const {positions} = await load('T96/study.mjs')
export const {sha256,script} = t96.v2
const source = path => readFileSync(resolve(fixtures,path),'utf8').replaceAll('\r\n','\n')
const method = sha256(source('T98/METHOD.md'))
const planText = source('T98/plan.json')
export const planHash = sha256(planText)
assert.equal(method,'38a193b0fa10736589910daf93fb93d1b609cc22f6cbbdbcf08165a50c9de414','T98 method changed')
assert.equal(planHash,'f06977f620396e59ad9c7be039b5b7b51b4e4da2a245f5bb1883492d002b4daf','T98 plan changed')
export const plan = JSON.parse(planText)
assert.equal(sha256(source('T96/METHOD.md')),plan.prior.sha256LF)
const observer = source('T96/observe.lua')
assert.equal(sha256(observer),'67427f617ccf8fdfc1ce0b61bab35365af67e10b49701d069c36d938ef65a9cd')

export function treatment(arm,mode) {
  const row = plan.casesInOrder.find(c => c.id === arm)
  assert.ok(row && ['sampled','clean'].includes(mode),'Use DB PB DF PF and sampled or clean')
  const motion = row.railLastX === 7 ? 'base' : 'fine'
  assert.deepEqual(t96.arms[motion],[row.railLastX,plan.spurLastX])
  return {...row,motion}
}

export function scriptBytes(arm,mode) {
  const {target} = treatment(arm,mode)
  const attach = "cargo:AttachBoneTo(0, owner, 'dock')"
  let text = observer.replace(attach,attach.replace('dock',target))
  if (mode === 'clean') {
    text = text.replace(/local function record\([\s\S]*?(?=local function spawn\()/,'')
      .replace(/    record\(u, 'born'\)[\s\S]*?(?=    return u\n)/,'')
      .replace(/local function sample\([\s\S]*?(?=local function completion\()/,'')
      .replace(/^ +sample\(owner, cargo\)\n/gm,'')
      .replace(/^ +mark\('clock',.*\n/m,'')
    assert.doesNotMatch(text,/:(?:Get|IsValid|BeenDestroyed)|\b(?:sample|record)\(/)
  }
  return Buffer.from(text)
}

export async function inputs(arm,mode,kit) {
  const {motion} = treatment(arm,mode)
  return select(arm,mode,await t96.inputs(motion,kit))
}

export function select(arm,mode,priorFiles) {
  const {motion,target,slot,railLastX} = treatment(arm,mode)
  const files = new Map(priorFiles)
  const receipt = files.get('receipt.json')
  const prior = JSON.parse(receipt)
  assert.equal(prior.method,plan.prior.sha256LF)
  assert.equal(prior.variant,motion)
  assert.equal(prior.engineCommit,plan.prior.scfaRe)
  assert.equal(prior.gameRevision,plan.prior.faf)
  assert.equal(prior.requiredEdition,plan.prior.edition)
  assert.match(prior.clockReceipt,/^[0-9a-f]{64}$/)
  assert.equal(files.get(script).toString(),observer)
  const clip = files.get(t96.clip)
  assert.equal(clip.readFloatLE(144),railLastX)
  assert.equal(clip.readFloatLE(172),plan.spurLastX)
  files.delete('receipt.json')
  files.set(script,scriptBytes(arm,mode))
  assert.equal(files.size,13)
  files.set('receipt.json',Buffer.from(JSON.stringify({
    ...prior,study:plan.study,phase:'selector',variant:arm,mode,target,slot,motion,
    t96Method:prior.method,t96Receipt:sha256(receipt),method,plan:planHash,
    files:[...files].map(([path,data]) => ({path,bytes:data.length,sha256:sha256(data)})),
  },null,2)+'\n'))
  return files
}
