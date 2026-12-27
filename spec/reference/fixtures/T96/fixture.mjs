import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const project = process.env.D1_PROJECT || resolve(import.meta.dirname,'../../../..')
const load = path => import(pathToFileURL(resolve(project,path)))
const t95 = 'spec/reference/fixtures/T95/'
export const {v2,frame,base} = await load(t95+'fixture.mjs')
export const {create,checkFiles} = await load(t95+'study.mjs')
export const {verify:verifyClock} = await load(resolve(base,'verify.mjs'))
export const {diagnostics} = await load(resolve(base,'diagnostics.mjs'))
const {encodeMesh,encodeClip} = await load('spec/forms/reproduction/reproduce.mjs')
const source = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const method = v2.sha256(source('METHOD.md'))
assert.equal(source('METHOD.sha256'), method+'  METHOD.md\n','T96 contract changed')

export const u = 2**-17
const e = 3*u/8
export const arms = {base:[7,7], spare:[7,11], load:[11,7], fine:[7+u,7]}
export const mesh = 'mount/units/zkt9601/zkt9601_lod0.scm'
export const clip = 'mount/units/zkt9601/transfer.sca'

function model(owner) {
  const I = [1,0,0,0], Y = [0,0,1,0]
  const joints = [
    ['root',-1,[0,0,0],0,[0,0,0],I],
    ['yoke',0,[2,0,-4],Y,[2,0,-4],Y],
    ['rail',1,[-1,0,-4],Y,[3,0,0],I],
    ['arm',2,[-2-e,0,-4],Y,[1+e,0,0],I],
    ['tip',3,[-4-2*e,0,-4],Y,[2+e,0,0],I],
    ['dock',4,[-5-3*e,0,-4],0,[1+e,0,0],Y],
    ['plain',2,[-5-3*e,0,-4],0,[4+3*e,0,0],Y],
    ['spur',1,[-1,0,-4],Y,[3,0,0],I],
  ]
  const block = (x,w,d) => ['block',[x,.25,0],[w,.5,d],0,0,1,0,[0,0],0]
  const parts = owner ? [block(-.1875,.125,.5),block(.1875,.125,.5)] : [block(0,.5,.25)]
  return encodeMesh({joints:owner ? joints : joints.slice(0,1),parts,scale:[1,1,1],detail:0})
}

function motion([rail,spur]) {
  const key = x => [x,0,0,1,0,0,0]
  return encodeClip({frames:2,duration:1,tracks:[
    ['rail',[key(3),key(rail)]],['spur',[key(3),key(spur)]] ]})
}

export async function inputs(arm,kit) {
  assert.ok(Object.hasOwn(arms,arm),'Unknown T96 arm')
  assert.ok(kit && isAbsolute(kit),'Use the absolute same-kit path')
  const prior = await v2.inputs(project,'clock','U',kit)
  const receipt = prior.get('receipt.json')
  const clock = JSON.parse(receipt)
  assert.ok(prior.size === 14 && clock.format === 'D2V2' && prior.has(v2.script) && prior.has(v2.clip))
  const files = new Map()
  for (const [path,data] of prior) {
    if (path === 'receipt.json') continue
    if (path === v2.script) files.set(path,Buffer.from(source('observe.lua')))
    else if (path === v2.clip) files.set(clip,motion(arms[arm]))
    else if (path.startsWith('mount/units/')) {
      const owner = path.includes('zbv9002')
      const id = owner ? 'zkt9601' : 'zkt9602'
      const label = owner ? 'Transfer cradle' : 'Transfer parcel'
      const rename = s => s.replaceAll(owner ? 'zbv9002' : 'zbv9000',id)
      files.set(rename(path),path.endsWith('.scm') ? model(owner) :
        Buffer.from(rename(data.toString()).replaceAll('Binding lab anchor',label)))
    } else files.set(path,data)
  }
  assert.ok(files.size === 13 && files.has(mesh) && files.has(clip))
  files.set('receipt.json',Buffer.from(JSON.stringify({
    ...clock,format:'D3V1',phase:'transfer',variant:arm,clockReceipt:v2.sha256(receipt),method,
    files:[...files].map(([path,data]) => ({path,bytes:data.length,sha256:v2.sha256(data)})),
  },null,2)+'\n'))
  return files
}
