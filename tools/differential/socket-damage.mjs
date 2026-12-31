import assert from 'node:assert/strict'
import { damageCap,structureDamage as exercise,structures618 } from './socket-schedule.mjs'

export const structureDamageCases=[false,true].map(probe=>({
  id:'structure-618-'+(probe?'p':'a'),kind:'structureDamage',field:'flat',probe
}))

export function structureDamage(options){
  assert.deepEqual(options,structureDamageCases[+options.probe])
  return {plan:{...options,cap:damageCap},script:exercise(options.probe)}
}

export const damageFields={
  power:'entity id x y z',spawn:'index entity id x y z health bones layer',
  hit:'entity source amount health',unit:'entity health layer fraction dead',end:'',gone:'entity',
  effect:'serial group entity id type slot descriptor draws',missing:'serial slot',
  body:'serial x y z w qx qy qz',point:'serial slot x y z forwardX forwardY forwardZ',
  clock:'serial source t d f rate',control:'serial angle heading pitch',draw:'index group low high value',
  band:'entity new old draws',group:'group entity draws serial',close:'group draws serial'
}
export const damageProbes=['effect','missing','body','point','clock','control','draw','band','group','close']
