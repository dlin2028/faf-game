import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../files.mjs'
import { generate } from './cases.mjs'
import { walkers } from './walk.mjs'

export function loadCases(dir) {
  const cases = JSON.parse(readFileSync(join(dir,'cases.json')))
  assert(Array.isArray(cases) && cases.length && new Set(cases.map(r=>r.id)).size===cases.length)
  for (const options of cases) {
    const {job,script} = generate(options)
    assert.equal(sha256(readFileSync(join(dir,job.id+'.lua'))),sha256(script))
    assert.deepEqual(JSON.parse(readFileSync(join(dir,job.id+'.json'))),job)
  }
  return cases
}

function twins(name, inputs) {
  return [false,true].map(probe => ({id:name+(probe?'-p':'-a'),...inputs,probe}))
}

// Variant seeds change the script, never the T113 match seed. Consume one
// pseudo-random sequence per full roster even when minimizing an actor set.
export function guide(seed, trials = []) {
  assert(Number.isInteger(seed) && seed > 0 && seed <= 0xffffffff)
  const counts = new Map(walkers.map(id=>[id,{runs:0,failures:0}]))
  for (const t of trials) {
    if (t.job.kind!=='walk' || !t.job.probe) continue
    for (const {id} of t.job.actors) {
      const item = counts.get(id)
      const samples = Object.entries(t.events.points).filter(([k])=>k.startsWith(id+'/'))
      if (samples.length) item.runs++
      if (samples.some(([,r])=>r.different)) item.failures++
    }
  }
  const ranking = [...counts].sort(([,a],[,b]) =>
    Number(!!a.runs)-Number(!!b.runs) || b.failures-a.failures || a.runs-b.runs)
  return ['flat','slope'].flatMap((field,i) => {
    const ids = ranking.slice(i*2,i*2+2).map(([id])=>id)
    return twins('guide-'+seed+'-'+field,{kind:'walk',ids,seed,field})
  })
}

export function reduceWalk(trial) {
  const {job,events} = trial
  assert(job.kind==='walk' && job.probe)
  const failing = job.actors.filter(actor=>actor.slots.some(s=>events.points[actor.id+'/'+s.slot]?.different))
  assert(failing.length && job.actors.length>1,'no smaller failing probe to try')
  const still = job.actors.every(u=>!u.orders.length)
  return failing.flatMap(u=>twins('reduce-'+job.seed+'-'+job.field+'-'+(still?'rest-':'move-')+u.id,
    {kind:'walk',ids:[u.id],seed:job.seed,field:job.field,still}))
}

export function reductionWitness(original, reduced) {
  assert(original.job.probe && reduced.job.probe)
  assert.equal(original.job.field,reduced.job.field)
  assert.equal(original.candidate,reduced.candidate)
  assert.equal(original.overlay,reduced.overlay)
  assert.equal(reduced.job.actors.length,1)
  const actor = reduced.job.actors[0]
  assert.deepEqual(original.job.actors.find(u=>u.id===actor.id),actor)
  return actor.slots.map(({slot})=>{
    const key = actor.id+'/'+slot
    const a = original.events.points[key]?.first, b = reduced.events.points[key]?.first
    return {key, reproduced:!!a && !!b && a.tick===b.tick && a.field===b.field &&
      a.reference.split('|').slice(2).join('|')===b.reference.split('|').slice(2).join('|') &&
      a.candidate.split('|').slice(2).join('|')===b.candidate.split('|').slice(2).join('|')}
  })
}
