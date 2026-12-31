import assert from 'node:assert/strict'
import { damageCap,landDamage as exercise } from './mobile-hits.mjs'

export const mobileDamageCases=[false,true].map(probe=>({
  id:'land-620-'+(probe?'p':'a'),kind:'mobileDamage',field:'flat',probe
}))

export function mobileDamage(options){
  assert.deepEqual(options,mobileDamageCases[+options.probe])
  return {plan:{...options,cap:damageCap},script:exercise(options.probe)}
}

export const mobileHitFields={
  support:'entity id army x y z health',spawn:'index entity id x y z health bones layer',
  attack:'entity target',move:'entity x y z',fire:'entity fire',gone:'entity',
  hit:'entity source amount health',unit:'entity health layer fraction dead x y z',target:'hp',end:'',
  effect:'serial group entity id type slot descriptor draws',missing:'serial slot',
  body:'serial x y z w qx qy qz',point:'serial slot x y z forwardX forwardY forwardZ',
  clock:'serial source t d f rate',barrels:'serial barrel rotator pitchDiff p1 p2 p3 p4 p5 p6',
  claws:'serial top bottom',antenna:'serial angle',aim:'serial index enabled heading pitch',
  draw:'index group low high value',rules:'entity size fixed',
  band:'entity new old draws',group:'group entity draws serial',close:'group draws serial'
}
export const mobileHitProbes=['effect','missing','body','point','clock','barrels','claws','antenna','aim','draw','rules','band','group','close']
