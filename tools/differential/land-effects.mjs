import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { effectSchedule } from './land-schedule.mjs'
import { activeEffects } from './active-schedule.mjs'

const pair=()=>[false,true].map(probe=>({
  id:'effects-610-land-'+(probe?'p':'a'),kind:'landEffects',field:'flat',probe
}))
const active=()=>pair().map(r=>({...r,id:r.id.replace('610-land','611-active'),deployment:true}))
export const landCases=pair(),activeCases=active()

export function landEffects(options) {
  const {id,...rest}=options
  assert.deepEqual(options,(rest.deployment?active():pair())[+options.probe])
  const controls=table(new URL('../../spec/v2/attachments/controls.tsv',import.meta.url))
  const script=rest.deployment?activeEffects(controls,options.probe,effectSchedule):effectSchedule(controls,options.probe)
  return {plan:{...rest,cap:180},script}
}
