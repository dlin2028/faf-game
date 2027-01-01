import assert from 'node:assert/strict'
import { damageCap,structureDamage as exercise } from './structure-points.mjs'

export const structureHitsCases=[false,true].map(probe=>({
  id:'structure-622-'+(probe?'p':'a'),kind:'structureHits',field:'flat',probe
}))

export function structureHits(options){
  assert.deepEqual(options,structureHitsCases[+options.probe])
  return {plan:{...options,cap:damageCap},script:exercise(options.probe)}
}

export const structurePointFields={
  spawn:'index entity id x y z health bones layer',
  gone:'entity',
  hit:'entity source amount health',unit:'entity health layer fraction dead',end:'',
  effect:'serial group entity id type slot descriptor draws',missing:'serial slot',
  body:'serial x y z w qx qy qz',point:'serial slot x y z forwardX forwardY forwardZ',
  clock:'serial source t d f rate',aim:'serial index enabled heading pitch',
  draw:'index group low high value',rules:'entity size fixed',
  band:'entity new old draws',group:'group entity draws serial',close:'group draws serial'
}
export const structurePointProbes=['effect','missing','body','point','clock','aim','draw','rules','band','group','close']
