import assert from 'node:assert/strict'
import { mobileDamage, mobileDamageCases, mobileHitFields } from './mobile-damage.mjs'
import { landActors, land620 } from './mobile-hits.mjs'
import { inspectDamage } from './inspect-damage.mjs'

const regenerates=id=>id==='xsl0401'||id==='url0401'
const config={
  generate:mobileDamage, cases:mobileDamageCases, fields:mobileHitFields,
  models:landActors, actors:land620, final:119, expect:[1850,972,344,486,747,0,3002],
  regenerates,
  perHit:(id,step)=>step===0?0:regenerates(id)?3:1,
  controls(id){
    if(id==='xsl0401')return ['claws','aim','aim','aim','aim','aim']
    if(id==='url0401')return ['barrels','aim']
    if(id==='xel0209')return ['antenna','aim']
    return ['aim']
  },
  capture(call,stage,p){
    if(stage==='aim'){
      const list=call.aims??=[]
      assert.equal(+p[1],call.id==='ual0205'?2:list.length+1)
      assert(['true','false'].includes(p[2]))
      list.push(p.slice(1))
    }else call[stage]=p.slice(1)
  },
  observe(context,stage,t,p){
    const [entity]=p
    if(stage==='support'){
      const i=context.supports??0
      const expected=i===0?['1048577','ueb1301',2,224,16,122,9000]:
        i===1?['1','uel0105',1,216,16,122,150]:
          [String(1048576+i),'xsl0401',2,74+14*(i-2),16,84,67000]
      assert.equal(t,5)
      assert.deepEqual(p,expected.map(String))
      context.supports=i+1
      return
    }
    if(stage==='target'){
      assert.deepEqual([t,...p],[119,'9000'])
      assert(!context.target)
      context.target=true
      return
    }
    const actor=context.actors.get(entity)
    assert(actor)
    if(stage==='rules'){
      assert(!actor.rules)
      assert.deepEqual([t,+p[1],+p[2]],[5,regenerates(actor.id)?3:1,0])
      actor.rules=true
    }else if(stage==='attack'){
      assert.equal(actor.id,'url0401')
      assert.deepEqual([t,p[1]],[8,'1048577'])
      assert(!actor.attack)
      actor.attack=true
    }else if(stage==='move'){
      assert.equal(actor.id,'xsl0401')
      assert(!actor.move)
      assert.deepEqual([t,...p.slice(1).map(Number)],[8,actor.x,16,74])
      actor.move=true
    }else{
      assert.equal(stage,'fire')
      assert.equal(actor.id,'xsl0401')
      assert.deepEqual([t,p[1]],actor.fire?[58,'1']:[10,'2'])
      actor.fire=(actor.fire??0)+1
    }
  },
  finish(context,probe){
    assert(context.target&&context.supports===11)
    for(const actor of context.actors.values()){
      assert.equal(!!actor.rules,probe)
      if(actor.id==='xsl0401')assert(actor.move&&actor.fire===2)
      if(actor.id==='url0401')assert(actor.attack)
    }
  }
}

export function inspectMobileHits(job,rows,candidate){
  return inspectDamage(job,rows,candidate,config)
}
