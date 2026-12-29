import assert from 'node:assert/strict'

const counters = ()=>({matched:0,different:0,unobserved:0})
const classify = ({rows,different})=>different ? 'different' : rows ? 'matched' : 'unobserved'

// A point sampled by a diagnostic is distinct from an order, a read by
// game logic and an inference from a shared model.
export function pointCoverage(roster, paths, trials) {
  const points = [], index = new Map(), jobs = new Set(), owners = new Set()
  const summary = {
    slots:counters(), comparisons:counters(), owners:0, withoutLayout:0,
    rows:0, differentRows:0, differentOnLiveMatch:0
  }
  for (const {id,model,scaleBits} of roster) {
    const layout = paths.get(model+'@'+scaleBits)
    if (!layout?.length) summary.withoutLayout++
    for (const [slot,{chain,cause}] of (layout??[]).entries()) {
      const key = id+'/'+slot
      assert(!index.has(key) && chain.at(-1)===slot,key)
      const row = {id,slot,chain,firstAncestor:cause??null,rows:0,different:0,cases:[]}
      points.push(row)
      index.set(key,row)
    }
  }
  for (const {job,events,live} of trials) {
    assert(job?.id && !jobs.has(job.id),'duplicate or missing case')
    jobs.add(job.id)
    for (const [key,sample] of Object.entries(events?.points??{})) {
      const row = index.get(key)
      assert(row,'unknown attachment '+key)
      const {rows,different,first} = sample
      assert(Number.isSafeInteger(rows) && Number.isSafeInteger(different) &&
        rows>=different && different>=0 && typeof live==='boolean','point counts')
      assert(different ? first && Number.isSafeInteger(first.tick) && first.tick>=0 &&
        first.stage && first.field : first==null,'first unequal point')
      const state = classify(sample)
      row.rows+=rows
      row.different+=different
      row.cases.push({case:job.id,live,state,rows,different,first:first??null})
      if (rows) owners.add(row.id)
      summary.comparisons[state]++
      if (live && different) summary.differentOnLiveMatch++
    }
  }
  for (const point of points) {
    point.state = classify(point)
    summary.slots[point.state]++
    summary.rows+=point.rows
    summary.differentRows+=point.different
  }
  summary.owners = owners.size
  return {points,summary}
}
