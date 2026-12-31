import assert from 'node:assert/strict'
import { riderDamage as exercise,riderCap } from './rider-schedule.mjs'

export const riderCases=[false,true].map(probe=>({
  id:'rider-617-'+(probe?'p':'a'),kind:'riderDamage',field:'flat',probe
}))

export function riderDamage(options) {
  assert.deepEqual(options,riderCases[+options.probe])
  return {plan:{...options,cap:riderCap,carrier:'ura0104',rider:'ual0303'},script:exercise(options.probe)}
}

export const riderFields={
  spawn:'entity id x y z health bones layer',
  attach:'rider carrier seat',detach:'rider carrier seat',
  unit:'rider carrier parent cargo attached moving layer x y z health shield toggle',
  load:'first second carrier',unload:'carrier count x y z',gone:'rider',toggle:'rider enabled',
  move:'rider x y z',hit:'rider source amount health shield',end:'',
  pose:'serial stage rider x y z w qx qy qz vx vy vz',
  clock:'serial walkTime walkDuration walkFraction walkRate foldTime foldDuration foldFraction foldRate',
  point:'serial slot x y z forwardX forwardY forwardZ',
  motion:'rider new old',beam:'rider carrier seat',band:'rider new old draws',
  group:'group rider draws effects',close:'group draws effects',
  draw:'draw group low high result',effect:'effect group rider slot descriptor draws serial'
}
export const riderProbes=['pose','clock','point','motion','beam','band','group','close','draw','effect']
