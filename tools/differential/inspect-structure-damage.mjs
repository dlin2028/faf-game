import assert from 'node:assert/strict'
import { structureDamage, structureDamageCases, damageFields } from './socket-damage.mjs'
import { structures, structures618 } from './socket-schedule.mjs'
import { inspectDamage } from './inspect-damage.mjs'

const config={
  generate:structureDamage, cases:structureDamageCases, fields:damageFields,
  models:structures, actors:structures618, final:107, expect:[479,286,171,132,229,22,716],
  perHit(id,step){
    // The first UAB4302 hit has no band callback.
    if(!step)return id==='uab4302'?null:0
    return id==='xsb2305'?2:1
  },
  controls:()=>['control'],
  capture(call,stage,p){
    assert.equal(stage,'control')
    call.control=p.slice(1)
  },
  observe(context,stage,t,p){
    assert.equal(stage,'power')
    assert.deepEqual([t,...p],[5,'1','uab1301','112','16','38'])
    assert(!context.power)
    context.power=true
  },
  finish:context=>assert(context.power)
}

export function inspectStructureDamage(job,rows,candidate){
  return inspectDamage(job,rows,candidate,config)
}
