import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { rotate } from '../../spec/v2/evaluate.mjs'
import { table } from './tables.mjs'
import { watches } from './walk.mjs'
import { boardingContact } from './boarding-contact.mjs'

export const boardingFields={
  redirect:'rider x y z',halt:'rider',settle:'rider x y z moving',
  floor:'serial slot terrainY',draw:'serial first second value',
  spawn:'entity id x y z',load:'rider carrier',unload:'cargo x y z',move:'rider x y z',
  attach:'rider seat',detach:'rider seat',cargo:'cargo',beam:'carrier slot',motion:'new old',
  'approach-load':'rider second carrier','approach-attach':'rider carrier seat',
  'approach-cargo':'carrier cargo','approach-beam':'rider carrier slot','approach-motion':'rider new old',
  pose:'serial call rider x y z w qx qy qz layer moving cargo',
  clock:'serial walkTime walkDuration walkFraction walkRate transportTime transportDuration transportFraction transportRate',
  point:'serial slot x y z forwardX forwardY forwardZ',
  collision:'serial selector localX localY localZ',read:'serial selector x y z',
  tread:'serial offsetX offsetY offsetZ angle sizeX sizeZ level life army',end:''
}
export const boardingProbes=['floor','draw','beam','motion','pose','clock','point','collision','read','tread']
const read=name=>table(new URL('../../spec/reference/fixtures/T612/'+name+'.tsv',import.meta.url))
const slots=[0,1,3,4,12,13,16,20,23]
const footprints={Left_Footprint:20,Right_Footprint:23}
const calls=['collision','read','tread','draw']
const samples=['pose','clock','point','floor',...calls]

const boots={Left_Foot:10,Right_Foot:11}
const turnSlots=[0,1,3,4,8,9,10,11]

function admitTurn(job,rows){
  const {cap,carrier,rider,digest,...options}=job
  const {script,plan}=boardingContact(options)
  assert.deepEqual(job,{...plan,digest:sha256(script)})
  const controls=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))
  const paths=new Map()
  for(const p of controls('controls').filter(r=>r.key===rider&&turnSlots.includes(+r.slot))){
    const chain=+p.parent<0?[]:paths.get(+p.parent).chain
    paths.set(+p.slot,{slot:+p.slot,selector:p.selector,chain:[...chain,+p.slot]})
  }
  assert.deepEqual([...paths.keys()],turnSlots)
  assert.deepEqual(watches(rider).map(({name,slot})=>[name,slot]),Object.entries(boots))
  for(const [selector,slot]of Object.entries(boots))assert.equal(paths.get(slot).selector,selector)
  const clips=new Map(controls('actions').filter(r=>r.id===rider).map(r=>[Buffer.from(r.secondsBits,'hex').readFloatBE(),r]))
  assert.deepEqual([...clips.values()].map(r=>+r.group),[424,425,426])
  const single=stage=>{
    const matches=rows.filter(r=>r.marker.split('|')[0]===stage)
    assert.equal(matches.length,1,stage)
    const [{tick,marker}]=matches
    return [+tick,...marker.split('|').slice(1)]
  }
  const [d,id,seat]=single('detach')
  const [load,unit,plane]=single('load')
  assert.equal(load,10)
  assert.equal(unit,id)
  const units=rows.filter(r=>r.marker.startsWith('spawn|'))
  assert.deepEqual(units.map(r=>[+r.tick,r.marker]),[
    [5,'spawn|'+plane+'|ura0104|274|45.890625|170'],
    [5,'spawn|'+id+'|xsl0301|274|36.90625|174']
  ])
  const [a,p,b]=single('attach')
  assert(d>200&&a>10&&a<200&&p===id&&b===seat)
  assert.deepEqual(single('unload'),[200,'1','322','36.9140625','186'])
  for(const [stage,delay,x]of [['move',1,'334'],['redirect',job.turn,'310']]){
    const [tick,unit,px,y,z]=single(stage)
    assert.deepEqual([tick,unit,px,z],[d+delay,id,x,'198'])
    assert(y.length&&Number.isFinite(+y))
  }
  assert.deepEqual(single('halt'),[d+80,id])
  assert.deepEqual(single('cargo'),[377,'0'])
  assert.deepEqual(single('settle').slice(0,2),[377,id])
  assert.deepEqual(single('end'),[cap-1])
  const ticks=rows.filter(r=>r.marker.startsWith('pose|')&&r.marker.split('|')[2]==='tick')
  assert.deepEqual(ticks.map(r=>+r.tick),job.probe?Array.from({length:cap-6},(_,i)=>i+5):[])
  const group=Map.groupBy(rows,r=>r.marker.split('|',1)[0])
  const poses=group.get('pose')??[]
  const stage=kind=>poses.filter(t=>t.marker.split('|')[2]===kind)
  assert.equal(poses.length,ticks.length+(job.probe?2:0)+stage('contact').length)
  for(const [name,n]of [['attach',a],['detach',d]])assert.deepEqual(stage(name).map(t=>+t.tick),job.probe?[n]:[])
  for(const [name,n]of [['clock',1],['point',8],['floor',2]])assert.equal(group.get(name)?.length??0,poses.length*n)
  assert.equal(group.get('collision')?.length??0,stage('contact').length)
  return {paths,clips,feetSlots:boots}
}

function admit(job,rows){
  if(job.turn)return admitTurn(job,rows)
  const {digest,cap,rider,carrier,...options}=job
  const {plan,script}=boardingContact(options)
  const r=read(job.approach?'approach-reference':'reference').find(r=>r.id===job.id)
  assert.deepEqual({cap,rider,carrier,digest},{cap:plan.cap,rider:plan.rider,carrier:plan.carrier,digest:sha256(script)})
  assert.deepEqual([digest,cap,rows.length],[r.scriptSHA256,+r.cap,+r.markers])
  const bytes='tick\tmarker\n'+rows.map(r=>r.tick+'\t'+r.marker+'\n').join('')
  assert.equal(sha256(bytes),r.eventsSHA256,'T612 reference marker sequence')
  const paths=new Map()
  for(const p of read('controls').filter(p=>p.id===rider&&p.group==='239')){
    const chain=+p.parent<0?[]:paths.get(+p.parent).chain
    paths.set(+p.slot,{slot:+p.slot,selector:p.selector,chain:[...chain,+p.slot]})
  }
  assert.deepEqual([...paths.keys()],slots)
  const clips=new Map(read('pins').map(r=>[Buffer.from(r.duration,'hex').readFloatBE(),r]))
  return {paths,clips,feetSlots:footprints}
}

function clock(values,clips){
  if(['-','absent'].includes(values[0])){
    assert(values.slice(1).every(v=>v==='-'))
    return null
  }
  const [time,duration,fraction,rate]=values.map(Number)
  assert([time,duration,fraction,rate].every(Number.isFinite))
  const clip=clips.get(duration)
  const last=clip?+clip.frames-1:null
  const frame=clip?Math.min(last,Math.fround(Math.fround(last/duration)*time)):null
  return {group:clip?+clip.group:null,time,duration,fraction,rate,frame,held:time===duration}
}

function localFoot(point,body){
  const xyz=point.slice(0,3).map((v,i)=>Math.fround(v-body[i]))
  return rotate(xyz,[+body[3],...body.slice(4).map(v=>-v)])
}

// The detector uses the committed body. In transit, a script poll already
// exposes the next body alongside the previous step's evaluated rig.
function watchOverlap(sample,polls,feetSlots){
  const {rider,tick,feet}=sample
  const previous=polls.get(rider+'/'+(tick-1)),earlier=polls.get(rider+'/'+(tick-2))
  if(!previous||!earlier)return
  sample.detectorTick=tick-1
  sample.ownerBody=previous.body
  sample.watch={}
  for(const slot of Object.values(feetSlots)){
    if(!feet[slot]||!previous.feet[slot])continue
    const before=localFoot(previous.feet[slot],earlier.body)
    const after=localFoot(feet[slot],previous.body)
    const limit=Math.fround(0.1)
    sample.watch[slot]={before,after,falling:before[1]>=limit&&after[1]<limit,
      rising:before[1]<limit&&after[1]>=limit}
  }
}

// Polls, callback samples and the calls made inside a callback have different
// consumers. An extra contact renumbers subsequent samples, even on other lanes.
function trace(job,rows,{paths,clips,feetSlots}){
  const owners=new Map(),planes=new Map(),beams=new Map(),sequence=[],index=new Map(),seen=new Map()
  const polls=new Map(),controllers=new Map()
  const totals={samples:0,contacts:{},localExact:0,reads:0,worldExact:0,treads:0,
    attached:0,detached:0,overlap:[],held:{},orders:{}}
  let current
  for(const [i,row] of rows.entries()){
    const tick=+row.tick,[stage,...args]=row.marker.split('|')
    const schema=(job.approach&&boardingFields['approach-'+stage])||boardingFields[stage]
    assert(typeof schema==='string'&&args.length===(schema?schema.split(' ').length:0),row.marker)
    const [a,b,c]=args
    let entity=a,input={},binding={},call='',value=args
    if(stage==='spawn'){
      assert(!owners.has(a)&&[job.rider,job.carrier].includes(b),'T612 spawn')
      owners.set(a,b)
    }
    if(stage==='load'){
      const riders=args.slice(0,-1),plane=args.at(-1)
      assert.equal(owners.get(plane),job.carrier)
      for(const rider of riders){
        assert(!planes.has(rider)&&owners.get(rider)===job.rider,'T612 rider')
        planes.set(rider,plane)
      }
      input={riders,plane}
    }
    if(stage==='cargo'||stage==='unload')entity=job.approach?a:'1'
    if(stage==='motion')entity=job.approach?a:'2'
    if(stage==='beam'||stage==='attach'||stage==='detach'){
      const rider=stage==='beam'&&!job.approach?'2':a
      entity=job.approach?b:stage==='beam'?a:'1'
      if(stage==='beam')beams.set(rider,{tick,slot:+args.at(-1)})
      else totals[stage==='attach'?'attached':'detached']++
      input={rider,plane:entity,beam:beams.get(rider)}
      binding=stage==='beam'?{slot:+args.at(-1)}:{selector:args.at(-1)}
    }
    if(stage==='end')entity=undefined
    if(stage==='pose'){
      assert.equal(+a,++totals.samples,'T612 sample serial')
      assert(owners.get(c)===job.rider&&['tick','contact','attach','detach'].includes(b),'T612 sample owner or call')
      current={serial:+a,tick,call:b,rider:c,plane:planes.get(c)??'1',beam:beams.get(c),
        body:args.slice(3,10),layer:args[10],moving:args[11],cargo:+args[12],feet:{},reads:0}
      if(b==='tick')polls.set(c+'/'+tick,current)
    }
    if(samples.includes(stage)){
      assert(current&&current.tick===tick&&current.serial===+a,'T612 detached observation')
      input=current
      entity=current.rider
      call=current.call
      value=args.slice(1)
      if(stage==='clock'){
        const walk=current.walk=clock(args.slice(1,5),clips)
        const transport=current.transport=clock(args.slice(5),clips)
        if(transport?.held)totals.held[transport.group]=(totals.held[transport.group]??0)+1
        const active=[walk,transport].filter(Boolean).map(c=>c.group)
        // An existing transport handle can outlive a stopped walk. Keep
        // observed controller creation order when walk starts again.
        const retained=(controllers.get(entity)??[]).filter(group=>active.includes(group))
        current.order=[...new Set([...retained,...active])]
        controllers.set(entity,current.order)
        const key=current.order.join('+')||'rest'
        totals.orders[key]=(totals.orders[key]??0)+1
        // T717's final release key still contributes while the walk advances.
        if(call==='tick'&&walk&&transport?.time>0&&(job.turn||!transport.held))totals.overlap.push(current)
      }
      if(stage==='point'){
        binding=paths.get(+b)
        assert(binding,'unknown foot path')
        if(Object.values(feetSlots).includes(+b))current.feet[b]=args.slice(2)
      }
      if(stage==='floor') {
        assert(job.turn&&current.feet[b]&&c.length&&Number.isFinite(+c))
        assert(current.terrain?.[b]===undefined)
        binding=paths.get(+b)
        current.terrain??={}
        current.terrain[b]=+c
      }
      if(calls.includes(stage)){
        assert.equal(call,'contact')
        if(stage==='collision'){
          current.selector=b
          current.local=args.slice(2)
          const world=current.feet[feetSlots[b]]
          if(world){
            current.recovered=localFoot(world,current.body)
            if(current.recovered.every((v,i)=>Object.is(v,+current.local[i])))totals.localExact++
          }
          totals.contacts[current.layer]=(totals.contacts[current.layer]??0)+1
        }
        const selector=stage==='tread'||stage==='draw'?current.selector:b
        binding=paths.get(feetSlots[selector])??{selector}
        if(stage==='read'){
          binding={...binding,read:++current.reads}
          totals.reads++
          if(selector===current.selector&&current.feet[binding.slot]?.slice(0,3).every((v,i)=>v===args[i+2]))
            totals.worldExact++
        }
        if(stage==='tread'){
          totals.treads++
          current.life=+args[8]
        }
      }
    }
    const base=[tick,entity,stage,call,stage==='point'||stage==='floor'?binding.slot:''].join('/')
    const n=seen.get(base)??0
    seen.set(base,n+1)
    const key=base+'/'+n
    const observation={i,row,key,stage,value:value.join('|'),context:{entity,id:owners.get(entity),input,...binding}}
    index.set(key,observation)
    sequence.push(observation)
  }
  for(const sample of totals.overlap)watchOverlap(sample,polls,feetSlots)
  return {owners,sequence,index,totals}
}

function poseFieldsOnly(ref,kit){
  if(ref.sequence.length!==kit.sequence.length)return false
  return ref.sequence.every(({key,stage,row},i)=>{
    const b=kit.sequence[i]
    if(key!==b.key)return false
    if(row.marker===b.row.marker)return true
    if(stage!=='pose'&&stage!=='point')return false
    const values=b.row.marker.split('|')
    return row.marker.split('|').every((v,j)=>v===values[j]||
      (stage==='pose'?j>=4&&j<=10:j>=3))
  })
}

const count=()=>({rows:0,reference:0,candidate:0,missing:0,extra:0,changed:0,different:0})

export function inspectBoarding(job,left,right,difference){
  const model=admit(job,left)
  const ref=trace(job,left,model),kit=trace(job,right,model)
  const stages={},points={},first={}
  const summary={reference:ref.totals,candidate:kit.totals,first,poseFieldsOnly:poseFieldsOnly(ref,kit)}
  // The main comparator retains strict ordinal comparison, including serials.
  // Align a second time by owner and call to distinguish omissions from new poses.
  for(const key of new Set([...ref.index.keys(),...kit.index.keys()])){
    const a=ref.index.get(key),b=kit.index.get(key)
    const {stage,i,context}=a??b
    const stats=stages[stage]??=count()
    const point=stage==='point'?(points[job.rider+'/'+context.slot]??={...count(),first:null}):null
    const reason=!a?'extra':!b?'missing':a.value!==b.value?'changed':null
    for(const t of [stats,point])if(t){
      t.rows++
      if(a)t.reference++
      if(b)t.candidate++
      if(reason){t.different++;t[reason]++}
    }
    if(!reason)continue
    const delta={...difference(job,stage,i,a?.row,b?.row),...context,reason,candidateInput:b?.context.input}
    if(a&&b&&delta.field==='serial')
      delta.field=boardingFields[stage].split(' ')[1+a.value.split('|').findIndex((v,j)=>v!==b.value.split('|')[j])]
    if(!first[stage]||first[stage].tick>delta.tick)first[stage]=delta
    if(point&&(!point.first||point.first.tick>delta.tick))point.first=delta
  }
  function describe(i){
    const a=ref.sequence[i],b=kit.sequence[i]
    return {...(a??b).context,candidateInput:b?.context.input}
  }
  return {owners:ref.owners,summary,points,stages,describe}
}

export function activateBoarding(job,events,add){
  for(const [path,counts] of Object.entries(events.points))
    add(job.rider,'attachment','point','sampled footprint chain '+path,counts)
  for(const [stage,mechanic,scope] of [
    ['collision','collision','OnAnimCollision owner-local foot coordinates'],
    ['read','attachment','GetPosition inside foot callback'],
    ['tread','effect','CreateSplatOnBone arguments at foot callback'],
    ['draw','random','Lua Random inside foot callback'],
    ['floor','terrain','sampled terrain height below each foot'],
    ['clock','animation','walk and transport clock samples']
  ]){
    const counts=events.alignedStages[stage]
    if(counts)add(job.rider,mechanic,stage,scope,{...counts,first:events.boardingContact.first[stage]??null})
  }
}
