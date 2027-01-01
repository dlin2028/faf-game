import assert from 'node:assert/strict'
import { build,cap } from './fold-work.mjs'

export const afloatCases=[false,true].map(probe=>({
  id:'fold-631-'+(probe?'p':'a'),kind:'afloat',field:'beach',probe
}))

export function afloat(options){
  assert.deepEqual(options,afloatCases[+options.probe])
  return {plan:{...options,cap},script:build(options.probe)}
}

export const afloatFields={
  spawn:'lane entity layer rate',move:'entity x z',order:'entity layer allowed valid',
  work:'entity layer building focus product progress',end:'',
  layer:'entity layer from',body:'entity layer moving x y z qw qx qy qz',
  clock:'entity time rate duration fraction heading pitch',
  point:'entity slot x y z fx fy fz',effect:'entity product id x y z',
  binding:'entity ordinal type selector x y z'
}
export const afloatProbes=['layer','body','clock','point','effect','binding']

const chain=[0,6,8,14]
const callbacks=new Map([[121,[2]],[122,[0,1]]])

export function inspectAfloat(job,left){
  const {plan}=afloat({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const owners=new Map(),inputs=new Map(),builders=[],bindings=[]
  let cursor=0,focused=0,periodic=0
  function take(stage,tick,actor,context){
    const row=left[cursor]
    assert(row&&+row.tick===tick,stage+' at '+tick)
    const [name,...args]=row.marker.split('|')
    assert.equal(name,stage)
    assert.equal(args.length,afloatFields[stage].split(' ').filter(Boolean).length)
    if(actor){
      assert.equal(args.shift(),actor.entity)
      if(context)inputs.set(cursor,{entity:actor.entity,...context})
    }
    cursor++
    return args
  }
  function numeric(values){
    assert(values.every(s=>s.trim()!==''&&Number.isFinite(+s)))
    return values.map(Number)
  }
  for(const [i,x]of [1.25,10,64].entries()){
    const [lane,entity,layer,rate]=take('spawn',5)
    assert(!owners.has(entity))
    assert.deepEqual([+lane,layer,+rate],[i+1,'Land',17.5])
    owners.set(entity,'xel0209')
    builders.push({x,entity,ashore:i===2?250:247,progress:0})
  }
  function work(tick,actor){
    const [layer,building,focus,product,fraction]=take('work',tick,actor)
    assert.equal(layer,'Water')
    assert(['true','false'].includes(building))
    actor.focused=focus!=='-1'
    if(product==='-1'){
      assert(!actor.product&&!actor.focused&&fraction==='-')
      return
    }
    if(!actor.product){
      assert(!owners.has(product))
      owners.set(product,'ueb2109')
      actor.product=product
    }
    assert.equal(product,actor.product)
    assert(+fraction>=actor.progress&&+fraction<1)
    actor.progress=+fraction
    if(tick===190)assert(!actor.focused&&building==='false'&&actor.progress>0)
    else {
      assert(actor.focused&&focus===product&&building==='true')
      focused++
    }
  }
  function sample(tick,actor){
    const [layer,moving,...body]=take('body',tick,actor)
    assert.equal(layer,tick<=73||tick>actor.ashore?'Land':'Water')
    assert(['true','false'].includes(moving))
    const [time,rate,duration,fraction,...angles]=take('clock',tick,actor)
    const [heading,pitch]=numeric(angles)
    const input={layer,moving:moving==='true',body:numeric(body),heading,pitch,clock:null,
      product:actor.product??null,focused:!!actor.focused}
    if(tick>=75&&tick<=actor.ashore+18){
      const [seconds,speed,limit,phase]=numeric([time,rate,duration,fraction])
      assert.equal(speed,tick<=actor.ashore+1?1:-1)
      assert(seconds>=0&&seconds<=limit&&phase>=0&&phase<=1)
      input.clock={seconds,rate:speed,duration:limit,fraction:phase}
    }else assert.deepEqual([time,rate,duration,fraction],['-','-','-','-'])
    for(const [i,slot]of chain.entries()){
      const path=chain.slice(0,i+1)
      const [index,...v]=take('point',tick,actor,{slot,input:{...input,path}})
      assert.equal(index,String(slot))
      const point=numeric(v)
      if(slot===14)actor.socket=point.slice(0,3)
      periodic++
    }
    actor.sample=input
  }
  for(let tick=5;tick<job.cap-1;tick++){
    for(const actor of builders){
      if(tick===12||tick===190)
        assert.deepEqual(numeric(take('move',tick,actor)),[actor.x,tick===12?156:120])
      if(tick===118)assert.deepEqual(take('order',tick,actor),['Water','true','true'])
      if(tick>=118&&tick<=190)work(tick,actor)
      if(job.probe)sample(tick,actor)
    }
    if(!job.probe)continue
    for(const actor of builders){
      if(tick===73)assert.deepEqual(take('layer',tick,actor),['Water','Land'])
      if(tick===actor.ashore)assert.deepEqual(take('layer',tick,actor),['Land','Water'])
    }
    for(const i of callbacks.get(tick)??[]){
      const actor=builders[i]
      const [product,id,...site]=take('effect',tick,actor)
      assert(actor.focused&&product===actor.product&&id==='ueb2109')
      const context={slot:14,selector:'Arm_Muzzle',input:{...actor.sample,path:chain,site:numeric(site)}}
      const ordinal=cursor+1
      const [key,type,selector,...xyz]=take('binding',tick,actor,context)
      assert.deepEqual([key,type,selector],['1','string',context.selector])
      assert.deepEqual(numeric(xyz),actor.socket)
      bindings.push({ordinal,tick,entity:actor.entity,product,xyz:actor.socket})
    }
  }
  take('end',job.cap-1)
  assert.equal(cursor,left.length)
  assert(builders.every(t=>t.product&&t.progress>0))
  assert.deepEqual([periodic,bindings.length],job.probe?[3528,3]:[0,0])
  return {owners,describe:i=>inputs.get(i),summary:{periodic,focused,bindings}}
}

export function activateAfloat(job,events,add){
  add('xel0209','movement','move','water approach and interrupted return')
  add('xel0209','construction','order','three eligible submerged sites')
  add('xel0209','construction','work','focused work interrupted before completion')
  if(!job.probe)return
  add('xel0209','terrain','layer','land to water and back to land')
  add('xel0209','construction','binding','named beam socket at effect setup')
  for(const slot of chain)add('xel0209','attachment','point','construction path slot '+slot,events.points['xel0209/'+slot])
}
