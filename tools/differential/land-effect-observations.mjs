import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { table } from './tables.mjs'
import { landEffects } from './land-effects.mjs'

const spawn='entity id army hp slots layer'
export const landFields={
  spawn,found:spawn,move:'entity x y z',hit:'entity source damage hp',rate:'entity value',
  unit:'entity x y z hp layer moving dead',product:'entity x y z hp layer fraction unselectable dead',
  attack:'entity target',build:'entity id x y z',complete:'entity hp',target:'hp',
  band:'entity current previous draws',cleanup:'entity draws effects',
  draw:'serial group range lo hi value',range:'serial lo hi value',group:'index entity priorDraws priorEffects',
  close:'index draws effects',effect:'serial entity id api type selector kind group draws',
  body:'serial x y z w qx qy qz',clock:'serial handle ok time duration fraction rate',
  phase:'serial entity time duration fraction rate',barrels:'serial entity current angle B1 B2 B3 B6',
  aim:'serial entity index enabled heading pitch',poll:'entity x y z w qx qy qz',
  socket:'entity slot x y z forwardX forwardY forwardZ',point:'serial slot choice x y z forwardX forwardY forwardZ'
}
export const landProbes=['phase','barrels','aim','poll','socket','band','cleanup','draw','range',
  'group','close','effect','body','clock','point']
const key=({tick,serial,entity})=>[tick,serial,entity].join('/')
const words=value=>value.split(' ')
const read=(job,name)=>table(new URL('../../spec/reference/fixtures/'+(job.deployment?'T611/':'T610/')+name+'.tsv',import.meta.url))
const word=value=>{
  if(value==='-')return value
  assert(value.trim()&&Number.isFinite(+value),'invalid effect sample')
  const data=Buffer.allocUnsafe(4)
  data.writeFloatBE(+value)
  return data.toString('hex')
}

// Visit the screened obligations in native order. Keep decimal event fields
// distinct from signed binary32 readings. Only measured selectors get a pose.
export function visitEffects(job,visit){
  const {cap,digest,...options}=job
  const {script,plan}=landEffects(options)
  const receipt=read(job,'reference').find(r=>r.id===job.id)
  assert.deepEqual([cap,digest,sha256(script)],[plan.cap,receipt.scriptSHA256,digest])
  const sequence=read(job,'sequence')
  const markers=read(job,job.probe?'markers-p':'markers-a')
  const owners=new Map(sequence.filter(r=>['spawn','found'].includes(r.kind)).map(r=>r.args.split(',').slice(0,2)))
  let ordinal=0
  function expect(tick,stage,args,context={},bits=[]){
    visit({tick,stage,args,bits,context},ordinal++)
  }
  const ordinary=sequence.filter(r=>!landProbes.includes(r.kind))
  const main=markers.filter(r=>r.kind==='unit')
  const fixed=r=>r.kind==='unit'?r.args.split('|'):r.args.split(',')
  if(!job.probe){
    const units=new Map(main.map(r=>[+r.ordinal,r]))
    for(let n=1;n<+receipt.markers;n++){
      const r=units.get(n)??ordinary.shift()
      expect(r.tick,r.kind,fixed(r))
    }
    assert.equal(ordinary.length,0)
    expect('179','end',[])
    return owners
  }

  const clocks=new Map(markers.filter(r=>r.kind!=='unit').map(r=>[+r.ordinal,r]))
  const draws=read(job,'draws'),effects=read(job,'effects'),groups=read(job,'groups')
  const controls=new Map(read(job,'controls').map(r=>[r.id+'/'+r.slot,r]))
  const samples=Map.groupBy(read(job,'samples'),key)
  const phases=new Map(job.deployment?read(job,'phase').map(r=>[key(r),r]):[])
  const aims=Map.groupBy(job.deployment?read(job,'aim'):[],key)
  const clock=(stage,ctx)=>{
    const row=clocks.get(ordinal+1)
    assert.equal(row?.kind,stage)
    expect(row.tick,stage,row.args.split('|'),ctx)
  }
  function route(id,slot){
    const path=[]
    for(let n=+slot;n>=0;n=+controls.get(id+'/'+n).parent){
      assert(+controls.get(id+'/'+n).parent<n)
      path.unshift(n)
    }
    return path
  }
  function observe(tick,serial,entity,call){
    const id=owners.get(entity),k=key({tick,serial,entity}),phase=phases.get(k)
    const input={requested:call?.selector,group:call?.group,draw:call?.draw,phase:phase?.phase??call?.phase,
      seconds:phase?.seconds,rate:phase?.rate}
    const ctx={entity,id,serial:+serial,input}
    expect(tick,call?'body':'poll',[call?serial:entity],ctx,words((phase??call).bodyXYZ_WXYZ))
    if(call){clock('clock',ctx);clock('clock',ctx)}
    if(phase){
      clock('phase',ctx)
      if(phase.barrel!=='-')expect(tick,'barrels',[serial,entity,phase.barrel],ctx,words(phase.yaw5Pitch87611Deg))
      for(const a of aims.get(k))expect(tick,'aim',[serial,entity,a.weapon,a.enabled],ctx,[a.heading,a.pitch])
    }
    let points=samples.get(k)
    if(call){
      input.path=route(id,call.slot)
      assert.deepEqual(points.map(p=>+p.slot),input.path)
      assert.equal(points.at(-1).role,'selected')
    }else{
      // The screened poll table is sorted by slot. The observer visits
      // Exhaust06 (34) before Exhaust05 (33), including during the hold.
      const order=id==='url0402'?[0,30,31,32,34,33]:[0,1,2,4,5,6,7,8,11,12,13,17,18,19,23,28,30,34]
      const indexed=new Map(points.map(p=>[+p.slot,p]))
      assert.equal(indexed.size,order.length)
      points=order.map(n=>indexed.get(n))
    }
    for(const p of points){
      const {slot,role}=p
      const values=words(p.observedXYZ_forward)
      const point={...ctx,slot:+slot,choice:slot,role}
      if(!call)expect(tick,'socket',[entity,slot],{...point,input:{...input,path:route(id,slot)}},values)
      else{
        expect(tick,'point',[serial,slot,slot],point,values)
        if(role==='selected'&&call.type==='string'){
          assert.equal(controls.get(id+'/'+slot).selector,call.selector)
          expect(tick,'point',[serial,slot,call.selector],{...point,choice:call.selector,role:'named'},values)
        }
      }
    }
  }
  for(const r of read(job,'draw-order')){
    const d=draws[+r.seq-1]
    assert.deepEqual([d.seq,d.tick],[r.seq,r.tick])
    main.push({...r,kind:'draw',args:[d.seq,d.group,d.range,d.lo,d.hi,d.value].join(',')})
  }
  let current,draw=0,requests=0,opened=0
  for(const r of [...sequence,...main].sort((a,b)=>a.ordinal-b.ordinal)){
    const {tick,kind}=r,args=fixed(r)
    assert.equal(+r.ordinal,ordinal+1,'callback order')
    if(kind==='group'){
      assert(!current)
      current=groups[opened++]
      assert.deepEqual(args,[current.group,current.entity,String(draw),String(requests)])
      assert.equal(+current.firstDraw,draw+1)
    }
    const ctx=current?{entity:current.entity,id:current.id,slot:+current.slot,
      input:{group:+current.group,variant:+current.variant,firstDraw:+current.firstDraw}}:{}
    if(kind==='draw'){
      assert.deepEqual(args.slice(0,2),[String(++draw),current?.group??'0'])
      if(current)assert.equal(+args[5],draw===+current.firstDraw?+current.variant:+current.slot+1)
    }
    if(kind==='effect'){
      const c=effects[requests++]
      assert.deepEqual(args,[String(requests),c.entity,c.id,c.api,c.type,c.selector,c.kind,current?.group??'0',String(draw)])
      if(current)assert.deepEqual([c.entity,c.type,c.selector],[current.entity,'number',current.slot])
      expect(tick,kind,args,{...ctx,entity:c.entity,id:c.id,serial:requests,choice:c.selector,
        slot:c.slot==='-'?null:+c.slot,input:{...ctx.input,api:c.api,draw}})
      if(c.slot!=='-')observe(tick,c.serial,c.entity,c)
      continue
    }
    if(kind==='close'){
      assert.deepEqual(args,[current.group,String(draw),String(requests)])
      assert.equal(draw,+current.firstDraw+1)
      assert.equal(requests,Number(current.firstEffect)+Number(current.count)-1)
      current=null
    }
    expect(tick,kind,args,ctx)
    if(kind==='unit'&&job.deployment)observe(tick,'0',args[0])
  }
  expect('179','end',[])
  assert.deepEqual([current,opened,draw,requests,ordinal],[null,groups.length,draws.length,effects.length,+receipt.markers])
  return owners
}

export function inspectLand(job,rows){
  const contexts=[],totals={},paths=new Map()
  const count=()=>({rows:0,different:0,first:null})
  const owners=visitEffects(job,({tick,stage,args,bits,context},i)=>{
    const row=rows[i]
    assert.equal(row?.tick,tick,'effect row '+(i+1))
    const [actual,...fields]=row.marker.split('|')
    assert.equal(actual,stage,'effect order at '+(i+1))
    assert.deepEqual(fields.slice(0,args.length),args,'effect fields at '+(i+1))
    assert.deepEqual(fields.slice(args.length).map(word),bits,'effect words at '+(i+1))
    const role=context.role??(stage==='poll'?'pollBody':stage==='effect'?(context.slot===null?'requestOnly':'measured'):stage)
    const total=totals[role]??=count()
    total.rows++
    let path
    if(context.role){
      const {id,slot}=context,key=[id,slot,role].join('/')
      if(!paths.has(key))paths.set(key,{id,slot,role,stage,choice:context.choice,...count()})
      path=paths.get(key)
      path.rows++
    }
    const entity=['draw','range','target','end'].includes(stage)?undefined:args[0]
    contexts.push({context:{entity,...context},total,path})
  })
  assert.equal(rows.length,contexts.length)
  const summary={totals,paths:[...paths.values()],aligned:true}
  function difference(i,delta){
    const row=contexts[i]
    // A changed selector, serial, tick or missing row breaks attribution.
    if(!row?.path||!['x','y','z','forwardX','forwardY','forwardZ'].includes(delta.field))
      summary.aligned=false
    for(const c of [row?.total,row?.path])if(c){
      c.different++
      c.first??=delta
    }
  }
  return {owners,describe:i=>contexts[i]?.context,difference,summary}
}

export function activateLand(events,add){
  const linked=events.landEffects.aligned
  for(const p of events.landEffects.paths){
    const {id,role,stage,choice,rows,different,first}=p
    const source=role==='poll'?'independent poll':role+' at emitter call'
    add(id,'attachment',stage,source+' '+choice,linked||different?{rows,different,first}:null)
  }
}
