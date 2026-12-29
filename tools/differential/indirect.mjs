import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const input = name=>table(new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const pilot = ['uel0304','ual0103','url0111','uab2302']
const support = [
  {id:'uel0101',x:44,z:82},
  ...[68,88,108].map(x=>({id:'urb1301',x,z:46}))
]
const health = start=>[start+1,50,100,200,300,450,598]
const prefix='fire-indirect-'

function roster() {
  const actors=input('T338/actors').filter(r=>r.reason==='indirect')
  assert.equal(actors.length,24)
  const mounts=Map.groupBy(input('T306/weapons'),r=>r.id)
  let seed=418
  const draw=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const result=new Map()
  for(const {id,decision} of actors) {
    assert.equal(decision,'deferred')
    const weapons=mounts.get(id)
    assert.equal(weapons.length,1)
    const [w]=weapons
    assert.equal(w.manual,'0')
    const min=+w.minRadius,max=+w.maxRadius
    const offset=min===150 ? 166 : min===50 ? 64 : min===25 ? 41 : max>30 ? 27 : 18
    const dz=draw()%9-4,heading=draw()%31-105,start=draw()%6+21
    const actor={id,x:44+offset,z:100+dz,dx:-offset,dz:dz===0 ? 0 : -dz,heading}
    const distance=Math.hypot(offset,dz)
    assert(min<=distance && distance<=max,id+' victim out of range')
    const commander=Math.hypot(actor.x-224,actor.z-32)
    assert(commander<min || commander>max,id+' other enemy in range')
    result.set(id,{actors:[actor],start,cap:600,health:health(start)})
  }
  assert.equal(result.size,24)
  return result
}

const rows=roster()
function pairs(ids) {
  return ids.flatMap(id=>[false,true].map(probe=>({
    id:prefix+id+'-'+(probe?'p':'a'),kind:'fire',field:'flat',probe,
    ...structuredClone(rows.get(id))
  })))
}

const rest=[...rows.keys()].filter(id=>!pilot.includes(id))
export const indirectFamilies={
  indirectPilot:pairs(pilot),
  indirectA:pairs(rest.slice(0,10)),
  indirectB:pairs(rest.slice(10)),
  indirect:pairs([...pilot,...rest])
}

export function indirectSupport({id,actors,probe,start,cap,health}) {
  if(!id?.startsWith(prefix))return null
  const actor=actors[0]
  const r=rows.get(actor?.id)
  assert(r && actors.length===1,'unexpected indirect actor')
  assert.equal(id,prefix+actor.id+'-'+(probe?'p':'a'))
  const {x,z,dx,dz,heading}=actor
  assert.deepEqual({actors:[{id:actor.id,x,z,dx,dz,heading}],start,cap,health},r)
  return structuredClone(support)
}
