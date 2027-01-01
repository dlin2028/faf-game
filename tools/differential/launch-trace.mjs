import assert from 'node:assert/strict'

// Parse the pinned reference only. Candidate disagreements remain measurable
// even when a different shot changes the subsequent marker sequence.
export function launchTrace(left,fields,layers,paths){
  const owners=new Map(),input=new Map(),requests=[],sessions=new Map()
  const summary={requests,poses:0,clocks:0,clockless:0}
  let cursor=0
  const peek=()=>left[cursor]?.marker.split('|')[0]
  function take(stage,tick,context){
    const row=left[cursor]
    assert(row&&+row.tick===tick,stage+' at '+tick)
    const [name,...args]=row.marker.split('|')
    assert.equal(name,stage)
    assert.equal(args.length,fields[stage]?.split(' ').filter(Boolean).length)
    if(context)input.set(cursor,context)
    cursor++
    return args
  }
  function values(fields){
    assert(fields.every(k=>k.trim()!==''&&Number.isFinite(+k)))
    return fields.map(Number)
  }
  function pose(tick,n,ship,call){
    const event={entity:ship,input:{serial:n,stage:n===0?'sample':n>0?'entry':'return'}}
    if(call) Object.assign(event.input,{weapon:call.weapon,selector:call.selector,target:call.target})
    const [serial,entity,layer,...body]=take('body',tick,event)
    assert.deepEqual([serial,entity],[String(n),ship])
    assert(layers.includes(layer))
    assert(['true','false'].includes(body.at(-1)))
    const sample=event.input
    sample.layer=layer
    sample.moving=body.pop()==='true'
    sample.body=values(body)
    summary.poses++
    if(peek()==='clock'){
      const [id,...clock]=take('clock',tick,event)
      assert.equal(+id,n)
      const [seconds,rate,duration,fraction]=values(clock)
      assert(duration>0&&seconds>=0&&seconds<=duration)
      sample.clock={seconds,rate,duration,fraction}
      summary.clocks++
    }else summary.clockless++
    const points=new Map()
    for(const path of paths){
      const slot=path.at(-1)
      const [seq,index,...xyz]=take('point',tick,{...event,slot,input:{...sample,path}})
      assert.deepEqual([seq,index],[String(n),String(slot)])
      points.set(slot,values(xyz))
    }
    return {sample,points}
  }
  return {
    owners,requests,sessions,summary,pose,take,peek,values,
    index:()=>cursor,describe:i=>input.get(i)
  }
}
