import assert from 'node:assert/strict'

export const podDamageFields={
  prior:'entity parent attached layer dead',after:'entity health dead gone',
  callback:'entity name',band:'entity current previous',
  emitter:'entity type selector', 'effect-body':'entity selector x y z w qx qy qz',
  'effect-point':'entity selector slot x y z forwardX forwardY forwardZ'
}
export const podDamageProbes=['callback','band','emitter','effect-body','effect-point']

const routes=[[0],[0,1],[0,2],[0,3],[0,2,4],[0,1,5],[0,3,6],[0,2,4,7]]
// T572, T575 and T576 use three lifetimes at 9821. T589 varies only
// the match seed on the first lifetime. Keep the observed multiplicity
// at each transition even when another count would also be legal.
const referenceGroups=new Map([
  [9821,[[1,3,1],[1,3,2],[1,1,2]]],
  [9822,[[1,1,1]]],
  [9823,[[1,1,1]]],
  [9824,[[1,3,1]]]
])
const extra=stage=>Object.hasOwn(podDamageFields,stage)
const numeric=values=>values.every(v=>v.trim()&&Number.isFinite(+v))

// Retain T419's independent lifetime checks, including a later pod with
// the same numeric entity. Map its reduced stream back to raw ordinals.
function extract(job,rows,inspect) {
  const core=[],indices=[],contexts=new Map(),hits=[],calls=[],bands=[]
  const starts=[job.hit,job.again,job.third].filter(Boolean)
  let victim,source,path=null,body=false,open
  for (const [i,row] of rows.entries()) {
    const tick=+row.tick
    const [stage,entity,...args]=row.marker.split('|')
    if (body) assert.equal(stage,'effect-body')
    else if (path?.length) assert.equal(stage,'effect-point')
    if (stage==='hit') {
      const n=hits.length%job.amounts.length
      const lifetime=Math.floor(hits.length/job.amounts.length)
      if (!n)victim=entity
      source??=args[0]
      assert.equal(entity,victim)
      assert.equal(tick,starts[lifetime]+n)
      assert.deepEqual(args.slice(0,3),[source,'Normal',String(job.amounts[n])])
      assert.equal(args.length,4)
      assert(numeric([entity,source,args[3]]))
      assert(!open)
      open={tick,lifetime:lifetime+1,amount:+args[2],before:+args[3]}
      hits.push(open)
      contexts.set(i,{entity,input:open})
      if(n)continue
    }
    if(!extra(stage)) {
      indices.push(i)
      core.push(row)
      continue
    }
    assert(job.probe||!podDamageProbes.includes(stage),'Observer outside probe')
    assert.equal(args.length+1,podDamageFields[stage].split(' ').length,row.marker)
    assert.equal(entity,victim)
    assert(open&&open.tick===tick,stage+' outside pod damage at '+tick)
    const input={tick,lifetime:Math.ceil(hits.length/job.amounts.length)}
    if(stage==='prior') {
      assert(!open.layer)
      Object.assign(open,{parent:args[0],attached:args[1],layer:args[2],dead:args[3]})
    } else if(stage==='after') {
      assert(open.layer)
      Object.assign(open,{health:args[0],killed:args[1],gone:args[2]})
      open=null
    } else if(stage==='band') {
      assert(numeric(args))
      bands.push([tick,+args[0],+args[1]])
    } else if(stage==='emitter') {
      const [type,selector]=args
      const slot=type==='number'&&/^[0-7]$/.test(selector)?+selector:null
      const route=slot===null?[]:routes[slot]
      calls.push({tick,type,selector,slot,route})
      path=route.slice()
      body=path.length>0
    } else if(stage==='effect-body'||stage==='effect-point') {
      const call=calls.at(-1)
      assert(call&&call.tick===tick&&call.selector===args[0])
      Object.assign(input,{selector:call.selector,route:call.route})
      if(stage==='effect-body'){
        assert(body&&numeric(args.slice(1)))
        body=false
      }else{
        const slot=path.shift()
        assert.equal(String(slot),args[1])
        assert(numeric(args.slice(2)))
        input.selected=call.slot===slot
        input.parent=call.route[call.route.indexOf(slot)-1]??-1
        contexts.set(i,{entity,slot,input})
        continue
      }
    }
    contexts.set(i,{entity,input})
  }
  assert(!open&&!body&&!path?.length)
  assert.equal(hits.length,starts.length*job.amounts.length)
  const view=inspect({...job,damage:job.amounts[0]},core)
  for(const [i,c] of view.contexts)contexts.set(indices[i],c)
  return {owners:view.owners,contexts,facts:{...view.facts,hits,bands,calls}}
}

export function inspectPodDamage(job,left,right,inspect) {
  const a=extract(job,left,inspect),b=extract(job,right,inspect)
  const {calls,loss,losses=[loss]}=a.facts
  const starts=[job.hit,job.again,job.third].filter(Boolean)
  for (const [index,start] of starts.entries()) {
    const lifetime=losses[index]
    assert.equal(lifetime.hit,start)
    assert.equal(lifetime.gone,[117,379,641][index])
    if(job.probe) {
      assert.equal(lifetime.killed,start+4)
      assert.equal(lifetime.replacedBy?.first,[366,627,887][index])
    }
    const hits=a.facts.hits.filter(h=>h.lifetime===index+1)
    assert.deepEqual(hits.map(h=>h.before),[50,44,32,19,7])
    assert.deepEqual(hits.map(h=>h.health),['44','32','19','7','0'])
    for(const [n,h] of hits.entries()) {
      assert.equal(h.killed,String(n===4))
      assert.deepEqual([h.attached,h.layer,h.dead],['false','Air','false'])
    }
    if(job.probe) {
      assert.deepEqual(a.facts.bands.filter(([t])=>t>=start&&t<start+5),
        [[start,.75,1],[start+1,.5,.75],[start+2,.25,.5],[start+3,0,.25]])
      const groups=referenceGroups.get(job.matchSeed??9821)?.[index]
      assert(groups,'Missing reference count for pod damage')
      for (const [i,count] of groups.entries()) {
        const group=calls.filter(r=>r.tick===start+i+1)
        assert.equal(group.length,count,'Emitter count at '+(start+i+1))
        assert(group.every(r=>r.slot!==null&&r.slot===group[0].slot))
      }
    }
  }
  if(job.probe){
    assert.equal(a.facts.bands.length,4*starts.length)
    assert(calls.every(r=>starts.some(t=>r.tick>t&&r.tick<t+4)))
    assert.deepEqual(left.filter(r=>r.marker.startsWith('callback|')&&r.marker.endsWith('|OnDamage')).map(r=>+r.tick),
      a.facts.hits.map(h=>h.tick))
  }
  const points={}
  for(const [i,c] of a.contexts) {
    if(c.input?.selected===undefined)continue
    const key=c.slot+'/'+(c.input.selected?'selected':'ancestor')
    const row=points[key]??={rows:0,different:0}
    row.rows++
    if(left[i].tick!==right[i]?.tick||left[i].marker!==right[i]?.marker)row.different++
  }
  return {owners:a.owners,describe:i=>a.contexts.get(i),summary:{reference:a.facts,candidate:b.facts,points}}
}

export function activatePodDamage(job,events,add) {
  add(job.child,'damage','after','Five hits per deployed pod')
  if (!job.probe) return
  add(job.child,'damage','band','Health band transitions')
  add(job.child,'damage','emitter','Actual attached emitter arguments')
  for (const slot of routes.keys()) {
    const record=role=>add(job.child,'attachment','effect-point',role+' slot '+slot,events.pods.points[slot+'/'+role]??null)
    record('selected')
    if (routes.some(r=>r.slice(0,-1).includes(slot)))record('ancestor')
  }
}
