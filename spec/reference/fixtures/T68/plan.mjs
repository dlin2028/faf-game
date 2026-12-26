import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const windows = [
  [1, 'ueb1106', ['ueb1202',-2,0], ['ueb4201',-1,2]],
  [2, 'ueb0102', ['ueb2104',2,5]],
  [4, 'ueb4202', ['ueb4202',6,0]],
  [5, 'ueb1201', ['ueb4202',2,6]],
  [11,'ueb1201', ['ueb4202',2,-6]]
]

export const cases = []
function add(name, A, B, C, mode='order') {
  cases.push({name,A,B,C,mode})
}

for (const A of new Set(windows.map(row=>row[1]))) add('solo-'+A,A)
for (const [window,A,B,C] of windows) {
  const prefix = 'w'+window+'-'
  add(prefix+'order',A,B,C)
  add(prefix+'repeat',A,B,C)
  add(prefix+'instant',A,B,C,'instant')
  const [type,x,z] = B
  if (C) add(prefix+'gap',A,[type,x-2,z+2],[C[0],C[1]-2,C[2]+2])
  else if (z) add(prefix+'gap',A,[type,x,z+2*Math.sign(z)])
  else add(prefix+'gap',A,[type,x+2,z])
}
add('w1-b','ueb1106',['ueb1202',-2,0])
add('w1-c','ueb1106',undefined,['ueb4201',-1,2])
add('w1-center','ueb1106',undefined,['ueb4201',0,2])
add('w5-center','ueb1201',['ueb4202',0,6])
add('w11-center','ueb1201',['ueb4202',0,-6])

export function limitFor(c, pilot) {
  if (c.mode==='instant') return 95
  if (!c.B && !c.C) return 3000
  assert.ok(Number.isInteger(pilot) && pilot>10)
  return Math.ceil((pilot+105)/50)*50-5
}

export function scenario(name, limit) {
  const c = cases.find(c=>c.name===name)
  assert.ok(c && Number.isInteger(limit) && limit>40)
  const partner = p => p ? '{"'+p[0]+'", '+(48.5+p[1])+', '+(40.5+p[2])+'}' : 'false'
  const config = [
    'local kind, instant, limit = "'+c.A+'", '+(c.mode==='instant')+', '+limit,
    'local siteB, siteC = '+partner(c.B)+', '+partner(c.C)
  ]
  const script = readFileSync(new URL('scene.lua',import.meta.url),'utf8').replaceAll('\r\n','\n')
  return config.join('\n')+'\n'+script.trimEnd()+'\n'
}
