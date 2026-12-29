import assert from 'node:assert/strict'
import { resolve } from 'node:path'

export function workRoots(values, count) {
  assert(Number.isInteger(count) && count>0,'supply at least one candidate batch')
  const list=values ?? []
  assert(list.length===1 || list.length===count,'supply one --work or one per batch')
  assert(list.every(v=>typeof v==='string' && v.trim()),'empty --work root')
  return Array.from({length:count},(_,i)=>resolve(list.length===1 ? list[0] : list[i]))
}

export function operationCoverage(units) {
  const pairs=[]
  const counts={matched:0,different:0,blocked:0,untested:0}
  const totals={}
  for (const unit of units) {
    const operations=Map.groupBy(unit.exercises,x=>x.mechanic)
    for(const mechanic of unit.mechanics) {
      const evidence=operations.get(mechanic) ?? []
      const cases=state=>[...new Set(evidence.filter(x=>x.state===state).map(x=>x.case))].sort()
      const matched=cases('matched'), different=cases('different')
      const state=different.length ? 'different' : matched.length ? 'matched' :
        unit.blocked.length ? 'blocked' : 'untested'
      const reasons=state==='blocked' ? unit.blocked : []
      pairs.push({id:unit.id,mechanic,state,matched,different,reasons})
      counts[state]++
      const group=totals[mechanic] ??= {matched:0,different:0,blocked:0,untested:0}
      group[state]++
    }
  }
  return {pairs,counts,totals}
}
