import assert from 'node:assert/strict'
import { footRide, footCap, approachRide, approachCap } from './boarding-schedule.mjs'

const pair=approach=>[false,true].map(probe=>({
  id:'foot-612-'+(approach?'approach-':'ride-')+(probe?(approach?'p':'p2'):'a'),
  kind:'boardingContact',field:'flat',probe,...(approach?{approach:true}:{})
}))
export const boardingCases=pair()
export const approachCases=pair(true)

export function boardingContact(options){
  const {approach,probe}=options
  assert.deepEqual(options,pair(approach)[+probe])
  const plan={...options,cap:approach?approachCap:footCap,carrier:'ura0104',rider:'url0001'}
  return {plan,script:approach?approachRide(probe):footRide(probe)}
}
