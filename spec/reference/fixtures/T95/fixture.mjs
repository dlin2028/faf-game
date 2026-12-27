import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const project = process.env.D1_PROJECT || resolve(import.meta.dirname,'../../../..')
export const base = process.env.D1_V2 || resolve(import.meta.dirname,'../T90/clock')
assert.ok(isAbsolute(project) && isAbsolute(base), 'Use absolute path overrides')
const load = (dir, module) => import(pathToFileURL(resolve(dir, module)))
export const v2 = await load(base, 'generate.mjs')
export const frame = await load(project, 'spec/reference/fixtures/T82/frame.mjs')
const {encodeMesh} = await load(project, 'spec/forms/reproduction/reproduce.mjs')
const source = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n','\n')
const method = source('METHOD.sha256')
assert.equal(method, ['METHOD.md','predictions.tsv']
  .map(name => v2.sha256(source(name)) + '  ' + name + '\n').join(''), 'Frozen method changed')

export const meshPath = 'mount/units/zbv9000/zbv9000_lod0.scm'
export const origin = [64,16,96]
export const headings = {
  level: [1,0,0,0],
  oblique: [4/5,0,3/5,0].map(Math.fround),
  reserve: [12/13,0,-5/13,0].map(Math.fround),
}
const table = source('predictions.tsv').trimEnd().split('\n').slice(1).map(row => row.split('\t'))
export function expected(phase) {
  assert.ok(Object.hasOwn(headings,phase), 'Unknown heading')
  const rows = table.filter(r => r[0] === phase).map(([,slot,name,...xyz]) =>
    ({slot:Number(slot), name, xyz:xyz.map(Number)}))
  assert.deepEqual(rows.map(r => r.slot), [0,1,2,3,4,5,6,7,8])
  return rows
}

function twoLinks() {
  const zero = [0,0,0], identity = [1,0,0,0], axis = [0,0,5]
  const s = Math.fround(Math.SQRT1_2), pitch = [s,s,0,0]
  const e = 3 * 2**-20
  const a = [2+e,1+e/4,-3+e], b = [1+e,2+e/4,-1+e]
  const c = a.map((v,i) => v + b[i])
  const d = [1.75,-1.125,-0.625], l = [11.25,-5.375,13.75]
  const joints = [
    ['root',-1,zero,0,zero,identity],
    ['axis',0,axis,0,axis,identity],
    ['direct',0,c,0,c,identity],
    ['zero',0,zero,0,zero,identity],
    ['padded',3,c,0,c,identity],
    ['first',0,a,0,a,identity],
    ['split',5,c,0,b,identity],
    ['pivot',0,d,pitch,d,pitch],
    ['tip',7,[13,-14.875,-6],pitch,l,identity],
  ]
  return encodeMesh({joints, parts:[['block',[0,.25,0],[.5,.5,.5],0,0,1,0,[0,0],0]],
    scale:[1,1,1], detail:0})
}

export async function inputs(phase, kit) {
  const rows = expected(phase)
  assert.ok(kit && isAbsolute(kit), 'Use the absolute same-kit path')
  const files = await v2.inputs(project, 'clock', 'U', kit)
  const prior = files.get('receipt.json')
  const clock = JSON.parse(prior)
  assert.ok(clock.format === 'D2V2' && files.size === 14 && files.has(meshPath) && files.has(v2.script))
  const mesh = twoLinks()
  for (const {slot,xyz} of rows) {
    const actual = frame.world(frame.controls(mesh,slot),[...origin,...headings[phase]],1)
    assert.deepEqual(actual.slice(0,3), xyz, 'T82 missed ' + phase + ' slot ' + slot)
  }
  const script = source('observe.lua').replace('@PHASE@',phase)
    .replace('@WXYZ@',headings[phase].join(', '))
  files.set(v2.script,Buffer.from(script))
  files.set(meshPath,mesh)
  files.delete('receipt.json')
  const receipt = {
    ...clock, format:'D1V1', phase, variant:'static', clockReceipt:v2.sha256(prior),
    method:method.trimEnd().split('\n'),
    files:[...files].map(([path,data]) => ({path,bytes:data.length,sha256:v2.sha256(data)})),
  }
  files.set('receipt.json', Buffer.from(JSON.stringify(receipt,null,2) + '\n'))
  return files
}
