import assert from 'node:assert/strict'

const hooks={
  draw:'serial low high result',counter:'entity operation seconds',
  order:'entity unit count draws',branch:'entity phase draws',velocity:'entity vx vy vz',
  link:'entity slot target anchor draws',
  debris:'entity slot projectile x y z qw qx qy qz vx vy vz draws'
}
export const recoveryFields={
  site:'entity unit layer x y z qw qx qy qz bones',
  grant:'entity mass energy',
  factory:'entity army fraction dead focus satellite building waiting products',
  product:'entity unit army fraction building parent attached dead dying countdown collider',
  discarded:'entity',trigger:'entity action status',motion:'entity vx vy vz',...hooks
}
export const recoveryProbes=['motion',...Object.keys(hooks)]
const satelliteRoutes=[[0],[0,1],[0,1,3],[0,1,4],[0,1,5],[0,1,6],[0,1,7],[0,1,7,11],[0,1,7,11,17]]
const vector=values=>values.map(v=>{
  assert(v.trim()!==''&&Number.isFinite(+v))
  return +v
})
const boolean=s=>{
  assert(s==='true'||s==='false')
  return s==='true'
}

export function inspectRecovery(job,rows,baseRoutes,fields){
  const owners=new Map(),inputs=new Map(),products=[],calls=[],bindings=[]
  const phases={},frames=[]
  let cursor=0,draws=0,permission
  for(const [index,row]of rows.entries()){
    const [stage,entity,...args]=row.marker.split('|')
    assert(Object.hasOwn(fields,stage),stage)
    assert.equal(args.length+(entity===undefined?0:1),fields[stage].split(' ').filter(Boolean).length,row.marker)
    const r={index,tick:+row.tick,stage,entity,args}
    if(stage==='read'||Object.hasOwn(hooks,stage)){
      assert(job.probe)
      calls.push(r)
    }else frames.push(r)
  }
  function take(stage,tick,id){
    const row=frames[cursor++]
    assert(row&&row.stage===stage&&row.tick===tick,stage+' at '+tick)
    if(id!==undefined)assert.equal(row.entity,id)
    return row
  }
  const {entity:base,args:[unit,layer,...site]}=take('site',5)
  assert(/^\d+$/.test(base))
  assert.deepEqual([unit,layer,...vector(site)],['xeb2402','Land',706,36.9609375,502,1,0,0,0,8])
  owners.set(base,unit)
  function watch(tick,entity,routes,state){
    if(!job.probe)return
    const body=vector(take('body',tick,entity).args)
    const velocity=vector(take('motion',tick,entity).args)
    const values=take('clock',tick,entity).args
    const clock=values[0]==='-'?null:vector(values)
    if(!clock)assert(values.every(v=>v==='-'))
    const phase=phases[entity]??={samples:0,absent:0,held:0,negativeRate:0}
    phase.samples++
    if(!clock)phase.absent++
    else{
      if(clock[0]===phase.time&&clock[2]===phase.duration)phase.held++
      if(clock[1]<0)phase.negativeRate++
    }
    phase.time=clock?.[0]
    phase.duration=clock?.[2]
    for(const path of routes){
      const row=take('point',tick,entity)
      const [slot]=vector(row.args)
      assert.equal(slot,path.at(-1))
      inputs.set(row.index,{entity,slot,input:{...state,path,body,velocity,clock}})
    }
  }
  for(let tick=5;tick<job.cap-1;tick++){
    if(tick===5||tick%20===0)assert.deepEqual(take('grant',tick,base).args,['1000',tick===5?'1000000':'0'])
    const frame=take('factory',tick,base)
    const [army,fraction,dead,focus,satellite,building,waiting,count]=frame.args
    assert.deepEqual([army,fraction,dead],['1','1','false'])
    assert(/^\d+$/.test(count)&&+count>=products.length)
    const state={trigger:job.trigger,focus,satellite,building:boolean(building),waiting:boolean(waiting)}
    inputs.set(frame.index,{entity:base,input:state})
    watch(tick,base,baseRoutes,state)
    for(let n=0;n<+count;n++){
      let p=products[n]
      if(frames[cursor]?.stage==='discarded'){
        assert(p)
        take('discarded',tick,p.entity)
        p.discarded??=tick
        continue
      }
      const {entity,args,index}=take('product',tick,p?.entity)
      if(!p){
        assert(/^\d+$/.test(entity)&&!owners.has(entity))
        owners.set(entity,'xea0002')
        p={entity,first:tick}
        products.push(p)
      }
      assert(!p.discarded)
      const [kind,owner,f,work,parent,attached,dead,dying,counter,collider]=args
      assert.deepEqual([kind,owner],['xea0002','1'])
      const [progress]=vector([f])
      const active=boolean(work),onBoard=boolean(attached)
      const lost=boolean(dead),falling=boolean(dying)
      assert(progress>=0&&progress<=1)
      if(focus===entity)p.focus??=tick
      if(satellite===entity)p.published??=tick
      if(boolean(counter)){
        assert(job.trigger==='command'&&n===0&&tick>180)
        p.countdown??=tick
      }
      if(lost)p.loss??=tick
      if(!lost&&!falling){
        assert(!p.loss)
        assert(progress>=(p.progress??0))
        if(active&&focus===entity&&progress>0&&progress<1){
          if(p.partial&&progress>p.progress)p.increase??=tick
          p.partial??=tick
        }
        if(progress===1&&!active)p.complete??=tick
        if(onBoard&&parent===base){
          assert(!p.release,'duplicate launch')
          p.attached??=tick
        }
        if(!onBoard&&parent===entity&&p.complete&&p.attached&&satellite===entity){
          p.release??=tick
          p.flight=tick
        }
        p.progress=progress
      }
      const details={...state,launcher:base,progress,parent,attached:onBoard,collider}
      inputs.set(index,{entity,input:details})
      watch(tick,entity,satelliteRoutes,details)
    }
    for(const ref of [focus,satellite]){
      if(ref!=='-1'&&ref!=='-2')assert(products.some(p=>p.entity===ref&&!p.discarded))
    }
    if(tick===180){
      const first=products[0]
      assert(products.length===1&&first.flight===tick)
      assert.equal(satellite,first.entity)
      const [action,status]=take('trigger',tick,satellite).args
      assert.equal(action,job.trigger)
      assert(job.trigger==='command'?['permitted','blocked'].includes(status):status==='scripted')
      permission=status
    }
  }
  take('end',job.cap-1)
  assert.equal(cursor,frames.length)

  const [first,second]=products
  const branches=[],orders=[],links=[],debris=[],counters=[]
  let velocity=null
  for(const {index,tick,stage,entity,args}of calls){
    const ordinal=index+1
    if(stage==='draw'){
      assert.equal(+entity,++draws)
      vector(args.filter(a=>a!=='-'))
      inputs.set(index,{input:{serial:draws,low:args[0],high:args[1]}})
      continue
    }
    assert(owners.has(entity))
    const input={ordinal,tick,entity,draws}
    inputs.set(index,{entity,input})
    if(stage==='read'){
      const [type,selector,...values]=args
      assert(type==='number'||type==='string')
      const xyz=vector(values)
      const path=entity===base&&selector==='Attachpoint01'?baseRoutes[5]:
        type==='number'?(entity===base?baseRoutes:satelliteRoutes).find(r=>r.at(-1)===+selector):null
      bindings.push({ordinal,tick,entity,type,selector,xyz})
      inputs.set(index,{entity,selector,slot:path?.at(-1),input:{...input,path}})
      continue
    }
    if(stage==='counter'){
      assert.equal(entity,first.entity)
      assert.equal(job.trigger,'command')
      counters.push({...input,operation:args[0],seconds:args[1]})
      continue
    }
    if(stage==='velocity'){
      assert.equal(entity,first.entity)
      assert.equal(branches.at(-1)?.phase,'OnKilled')
      assert.equal(branches.at(-1).tick,tick)
      const [x,y,z]=vector(args)
      velocity={tick,x,y,z,slow:Math.abs(x)<0.1&&Math.abs(z)<0.1}
      continue
    }
    assert.equal(+args.at(-1),draws)
    if(stage==='branch'){
      assert.equal(entity,first.entity)
      branches.push({...input,phase:args[0]})
    }else if(stage==='order'){
      assert.deepEqual([entity,...args.slice(0,2)],[base,'xea0002','1'])
      orders.push(input)
    }else if(stage==='link'){
      links.push({...input,slot:args[0],target:args[1],anchor:args[2]})
    }else if(stage==='debris'){
      debris.push({...input,slot:args[0],projectile:args[1],pose:vector(args.slice(2,-1))})
    }
  }
  const missing=[]
  const killed=branches.find(r=>r.phase==='OnKilled')
  const started=counters.find(r=>r.operation==='StartCountdown')
  const delay=killed?{ticks:killed.tick-180,source:'OnKilled'}:
    first.loss?{ticks:first.loss-180,source:'first dead poll'}:null
  if(job.trigger==='command'&&!first.countdown)missing.push('countdown')
  if(started&&killed&&killed.tick-started.tick!==+started.seconds*10)missing.push('countdown interval')
  for(const step of ['loss','discarded'])if(!first[step])missing.push(step)
  for(const step of ['first','focus','partial','increase','complete','attached','published','release']){
    if(!second?.[step])missing.push('replacement.'+step)
  }
  if(second&&second.flight!==job.cap-2)missing.push('surviving replacement')
  if(products.length>2)missing.push('single replacement')
  if(second)assert(first.loss&&second.first>=first.loss)
  if(permission==='blocked')assert(!first.countdown&&!first.loss&&!second&&!started&&!killed)
  const result=permission==='blocked'?'blocked':missing.length?'incomplete':'replaced'
  const summary={permission,result,delay,missing,products,phases,bindings,branches,orders,links,debris,counters,draws,velocity}
  return {owners,describe:index=>inputs.get(index),summary}
}

export function activateRecovery(job,events,add){
  const {result,bindings,links,debris}=events.orbital
  if(result!=='replaced')return
  const work=['site','factory','product','discarded','trigger','grant'].map(s=>events.byStage[s])
  const counts={rows:work.reduce((n,v)=>n+v.rows,0),different:work.reduce((n,v)=>n+v.different,0),
    first:work.map(v=>v.first).filter(Boolean).sort((a,b)=>a.row-b.row)[0]??null}
  add('xeb2402','factory','factory','replacement through construction and release after '+job.trigger,counts)
  add('xea0002','destruction','discarded','first satellite removed after '+job.trigger)
  if(!job.probe)return
  if(events.byStage.branch)add('xea0002','death-effects','branch','ordered death callbacks')
  if(links.some(link=>link.anchor==='anchor'&&debris.some(d=>d.projectile===link.target&&d.entity===link.entity)))
    add('xea0002','death-effects','link','debris attachment')
  if(bindings.some(r=>r.selector==='Attachpoint01'))add('xeb2402','attachment','read','launcher socket call')
  for(const [key,observations]of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','watched slot '+slot,observations)
  }
}
