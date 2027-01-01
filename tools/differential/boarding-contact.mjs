import assert from 'node:assert/strict'
import { footRide, footCap, approachRide, approachCap, releaseTurn, turnCap } from './boarding-schedule.mjs'

const pair=approach=>[false,true].map(probe=>({
  id:'foot-612-'+(approach?'approach-':'ride-')+(probe?(approach?'p':'p2'):'a'),
  kind:'boardingContact',field:'flat',probe,...(approach?{approach:true}:{})
}))
export const boardingCases=pair()
export const approachCases=pair(true)

export const turnCases=[5,9].flatMap(turn=>[false,true].map(probe=>({
  id:'foot-717-'+(turn===5?'early':'late')+(probe?'-p':'-a'),
  kind:'boardingContact',field:'syrtis',probe,turn
})))

export function boardingContact(options){
  if(options.turn!==undefined||options.id?.startsWith('foot-717-')){
    assert.deepEqual(options,turnCases.find(t=>t.id===options.id))
    const plan={...options,cap:turnCap,carrier:'ura0104',rider:'xsl0301'}
    return {plan,script:releaseTurn(options.probe,options.turn)}
  }
  const {approach,probe}=options
  assert.deepEqual(options,pair(approach)[+probe])
  const plan={...options,cap:approach?approachCap:footCap,carrier:'ura0104',rider:'url0001'}
  return {plan,script:approach?approachRide(probe):footRide(probe)}
}
