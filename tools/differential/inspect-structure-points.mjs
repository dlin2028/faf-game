import assert from 'node:assert/strict'
import { structureHits, structureHitsCases, structurePointFields } from './structure-hits.mjs'
import { structures, structures622 } from './structure-points.mjs'
import { inspectDamage } from './inspect-damage.mjs'

const effects=id=>id==='xsb2302'||id==='xrb3301'?3:1
const config={
  generate:structureHits, cases:structureHitsCases, fields:structurePointFields,
  models:structures, actors:structures622, firstEntity:1, final:60,
  expect:[1562,1170,580,585,1124,0,3445],
  perHit:(id,step)=>step===0?0:effects(id),
  controls:id=>['urb2108','xrb3301','ueb2305'].includes(id)?[]:['aim'],
  capture(call,stage,p){
    assert.equal(stage,'aim')
    assert.equal(p[1],'1')
    assert(['false','true'].includes(p[2]))
    call.aim=p.slice(1)
  },
  observe(context,stage,t,p){
    assert.equal(stage,'rules')
    const actor=context.actors.get(p[0])
    assert(actor&&!actor.rules)
    assert.deepEqual([t,+p[1],+p[2]],[5,effects(actor.id),0])
    actor.rules=true
  },
  finish(context,probe){
    for(const actor of context.actors.values())assert.equal(!!actor.rules,probe)
  }
}

export function inspectStructurePoints(job,rows,candidate){
  return inspectDamage(job,rows,candidate,config)
}
