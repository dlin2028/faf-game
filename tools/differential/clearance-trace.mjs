import assert from 'node:assert/strict'
import { clearanceFields, clearanceSlots } from './factory-clearance.mjs'

const extra=new Set([...Object.keys(clearanceFields),'point','socket'])
const finite=values=>assert(values.every(v=>v!==''&&Number.isFinite(+v)))
const stage=r=>r.marker.split('|',1)[0]

// Check complete samples before stripping diagnostics for the industry census.
export function clearanceTrace(job,rows){
  const {probe}=job
  const {yard}=job.clearance
  const {factory:factorySlots,product:productSlots,socket}=clearanceSlots(yard)
  const expected=[]
  const common=[],polls=new Set(),calls=[],record=new Map()
  let i=0,factory,product
  function take(tick,key,n,entity){
    const row=rows[i++]
    assert(row&&row.tick===tick,key+' at '+tick)
    const [name,owner,...args]=row.marker.split('|')
    assert.equal(name,key)
    assert.equal(owner,entity)
    assert.equal(args.length,n)
    return args
  }
  for(;i<rows.length;){
    const row=rows[i++],{tick,marker}=row
    const [name,entity,...args]=marker.split('|')
    if(expected.length){
      const [owner,at,reason]=expected.shift()
      assert.deepEqual([entity,tick,name,args[0]],[owner,at,'sample',reason])
    }else if(name==='sample')assert.equal(args[0],'poll')
    if(name==='spawn')factory=entity
    if(name==='census'&&args[0]===job.sites[0].target){
      product??=entity
      assert.equal(product,entity)
    }
    if(!extra.has(name)){
      common.push(row)
      continue
    }
    assert(probe&&Number.isInteger(+tick)&&+tick>=5&&+tick<job.cap-1)
    assert(Object.hasOwn(clearanceFields,name),name)
    assert.equal(args.length+1,clearanceFields[name].split(' ').length,name)
    if(name==='exit'){
      assert.equal(entity,factory)
      finite(args)
    }
    if(name==='start'){
      assert.equal(entity,factory)
      product??=args[0]
      assert.equal(product,args[0])
    }
    assert(entity===factory||entity===product,name)
    if(name!=='sample'){
      if(name==='join'||name==='release'){
        const at=name==='join'?'attach':'detach'
        assert.equal(entity,product)
        if(name==='join')assert.deepEqual(args,['-2',factory,'Attachpoint'])
        expected.push([factory,tick,at],[product,tick,at])
      }
      if(name==='notify')expected.push([entity,tick,args[0]])
      if(name==='moveoff'||name==='motion'||name==='collision'){
        assert.equal(entity,product)
        if(name==='moveoff')finite(args)
        expected.push([product,tick,name==='collision'?'contact':name])
      }
      if(name==='read'){
        assert(['release','clear','contact'].includes(args[0])||yard&&args[0]==='exit')
        assert.equal(entity,['release','exit'].includes(args[0])?factory:product)
        finite(args.slice(1))
      }
      if(name==='block'||name==='busy'){
        assert.equal(entity,factory)
        assert(['true','false'].includes(args[0]))
      }
      calls.push({name,tick:+tick,entity,args})
      continue
    }
    const [reason,...body]=args
    finite(body)
    if(reason==='poll'){
      const clock=rows[i-2]
      assert(clock)
      assert.equal(clock.tick,tick)
      assert(clock.marker.startsWith('clock|'+entity+'|'))
      const key=tick+'/'+entity
      assert(!polls.has(key));polls.add(key)
    }
    const anchor=entity===factory
    const state=take(tick,anchor?'angle':'lift',4,entity)
    assert.equal(state[0],reason)
    if(anchor)finite(state.slice(1).filter(t=>!['-','unavailable'].includes(t)))
    else {
      assert(['present','gone','absent'].includes(state[1]))
      finite(state.slice(2))
    }
    const points=new Map()
    for(const slot of anchor?factorySlots:productSlots){
      const [at,...measurement]=take(tick,'point',7,entity)
      assert.equal(+at,slot)
      finite(measurement)
      points.set(slot,measurement)
    }
    if(anchor&&reason==='poll'){
      const [slot,key,...position]=take(tick,'socket',5,entity)
      assert.deepEqual([slot,key],[String(socket),'Attachpoint'])
      assert.deepEqual(position,points.get(socket).slice(0,3))
    }
    if(!anchor&&reason==='poll')record.set(+tick,{body,slider:state[1],parent:state[3]})
  }
  assert.equal(expected.length,0,'missing call sample')
  const wanted=probe?common.filter(t=>stage(t)==='census').map(t=>t.tick+'/'+t.marker.split('|')[1]):[]
  assert.deepEqual([...polls],wanted)
  const events=name=>calls.filter(t=>t.name===name)
  const goals=events('goal')
  assert.equal(goals.length,(job.clearance.arrival||yard)&&probe?job.cap-12:0)
  for(const [j,r]of goals.entries()){
    assert.equal(r.tick,j+11)
    assert.equal(r.entity,factory)
    finite(r.args)
  }
  const attachment=events('join').find(t=>t.entity===product&&t.args[0]==='-2'&&
    t.args[1]===factory&&t.args[2]==='Attachpoint')
  const detached=events('release').find(t=>t.entity===product)
  const moved=events('moveoff').find(t=>t.entity===product)
  const unblocked=events('block').find(t=>t.args[0]==='false'&&t.tick>=detached?.tick)
  const positions=[...record.values()]
  const end=positions.at(-1)
  const departure=detached&&positions.length&&record.get(detached.tick)
  const goal=job.clearance.rally
  const distance=p=>Math.hypot(p.body[0]-goal[0],p.body[2]-goal[2])
  const axis=yard?2:0
  const towards=!!(departure&&end&&+end.body[axis]>+departure.body[axis]&&distance(end)<distance(departure))
  const summary={samples:polls.size,source:factory,product,attached:attachment?.tick??null,
    detached:detached?.tick??null,move:moved?.tick??null,unblocked:unblocked?.tick??null,
    ...(yard?{south:towards,exitReads:events('read').filter(t=>t.args[0]==='exit').map(t=>t.tick)}:{east:towards}),
    exits:events('exit').length,
    releaseReads:events('read').filter(t=>t.args[0]==='release').map(t=>t.tick),
    clearanceReads:events('read').filter(t=>t.args[0]==='clear').map(t=>t.tick),
    collisions:events('collision').length,missing:events('absent').map(t=>t.args[0]),
    lifted:positions.filter(t=>t.slider==='present').length}
  if(goals.length){
    const stopped=events('motion').findLast(t=>t.args[0]==='Stopped'&&t.tick>moved?.tick)
    let stable=0
    for(const [tick,r]of [...record].reverse()){
      if(!stopped||tick<=stopped.tick||tick!==job.cap-2-stable||r.body.slice(0,3).some((v,j)=>v!==end.body[j]))break
      stable++
    }
    const getter=goals.at(-1).args
    summary.arrival={goal,getter,stopped:stopped?.tick??null,stable,final:end?.body,
      distance:end?distance(end):null,
      getterDistance:end?Math.hypot(end.body[0]-getter[0],end.body[2]-getter[2]):null}
  }
  return {common,summary}
}
