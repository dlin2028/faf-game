import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

export const cases = [{name:'one', id:'', x:0, tick:0}]
for (const [prefix,id,edge] of [['defense','ueb4202',18.5],['storage','ueb1105',16.5]]) {
  for (const tick of [30,150]) for (const gap of [0,2]) {
    cases.push({name:prefix+'-'+tick+'-'+gap, id, tick, x:edge+gap})
  }
}

const read = name => readFileSync(new URL(name+'.lua', import.meta.url),'utf8').replaceAll('\r\n','\n').trimEnd()+'\n'

export function scenario(name) {
  const item = cases.find(c=>c.name===name)
  assert.ok(item,'Unknown construction test')
  const line = 'local neighborId, neighborX, arrival = '+JSON.stringify(item.id)+', '+item.x+', '+item.tick+'\n'
  return read('../T62/sample')+line+read('build')
}
