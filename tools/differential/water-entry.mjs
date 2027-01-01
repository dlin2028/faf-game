import assert from 'node:assert/strict'
import { crossing,cap } from './torpedo-crossing.mjs'

export const waterEntryCases=[false,true].map(probe=>({
  id:'transform-626-'+(probe?'p':'a'),kind:'waterEntry',field:'beach',probe
}))

export function waterEntry(options){
  assert.deepEqual(options,waterEntryCases[+options.probe])
  return {plan:{...options,cap},script:crossing(options.probe)}
}

export const entryFields={
  spawn:'entity id layer health',move:'entity x y z',actor:'entity layer x y z',
  health:'entity health',end:'',bind:'entity weapon label',
  body:'serial entity layer x y z qw qx qy qz moving',
  clock:'serial time rate duration fraction',point:'serial slot x y z fx fy fz',
  launch:'serial entity weapon type selector target',
  aim:'serial layer x y z aimX aimY aimZ',muzzle:'serial x y z',
  birth:'serial projectile x y z qw qx qy qz vx vy vz','no-shot':'serial'
}
export const entryProbes=['bind','body','clock','point','launch','aim','muzzle','birth','no-shot']
