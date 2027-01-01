import assert from 'node:assert/strict'
import { wake,cap } from './wake-observe.mjs'
import { entryFields, entryProbes } from './water-entry.mjs'

export const underseaCases=[false,true].map(probe=>({
  id:'wake-629-'+(probe?'p':'a'),kind:'undersea',field:'flat',probe
}))

export function undersea(options){
  assert.deepEqual(options,underseaCases[+options.probe])
  return {plan:{...options,cap},script:wake(options.probe)}
}

const { move,health,...launch }=entryFields
export const underseaFields={
  ...launch,builder:'entity layer rate',build:'canBuild canPlace',
  spawn:'entity id layer value',actor:'entity layer complete unselectable health enemyHealth',
  absent:'weapon'
}
export const underseaProbes=[...entryProbes,'absent']
