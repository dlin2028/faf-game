import assert from 'node:assert/strict'

export const sonarFields={
  spawn:'entity id army x y z',grant:'mass energy',progress:'entity id fraction focus made',
  order:'entity x operation target',skip:'entity x operation target',
  work:'entity id fraction focus made rate paused upgrading building layer',
  clock:'entity status seconds duration fraction rate',queue:'entity size command blueprint diving surfacing',
  sonar:'entity enabled radius',radar:'entity enabled radius',pose:'entity x y z qw qx qy qz',point:'entity slot x y z i j k',
  bank:'mass energy massIncome energyIncome massUsage energyUsage',
}
export const sonarProbes=['work','clock','queue','sonar','radar','pose','point','bank']
const last={uab3202:15,uas0305:16,xsb3102:5,xsb3202:5}
const truth=s=>s==='true'||s==='false'
const numeric=list=>list.every(v=>v!=='' && Number.isFinite(+v))
const partial=s=>s && s.focus!=='-1' && s.made>0 && s.made<1

function routeSummary(site,job,entities) {
  const {entity,source,target,x,role}=site
  const {check,samples}=entities.get(entity)
  const output={entity,source,target,x,role}
  if (role==='idle') {
    output.idle=check.get(job.cap-2)?.fraction===1 && [...check.values()].every(r=>r.focus==='-1')
    if (job.sensors && job.probe) {
      const state=t=>samples.get(t)?.intel
      const first=(start,end,expected)=>[...samples.keys()].find(t=>t>start && t<=end && state(t)===expected)
      const stopped=first(62,126,false),restored=first(126,job.cap-2,true)
      output.toggle={before:state(62)??null,off:stopped??null,on:restored??null}
      output.toggled=output.idle && state(62)===true && stopped!==undefined && restored!==undefined
    }
    return output
  }
  const retry=role==='retry'
  const active=check.get(retry && !job.sensors?48:37),resumed=check.get(126)
  const first=active?.focus,final=resumed?.focus
  const replacement=entities.get(final)
  output.first=first
  output.final=final
  output.started=!!partial(active) && entities.get(first)?.id===target
  const same=r=>r?.focus===first && r.made===active.made
  const clear=r=>r?.focus==='-1' && r.made===-1
  const priorHold=!job.sensors || (same(check.get(48)) && same(check.get(52)))
  output.interrupted=output.started && priorHold && (retry ?
    clear(check.get(62)) && clear(check.get(83)) && !entities.get(first).check.has(83) :
    same(check.get(48)) && same(check.get(job.sensors?52:62)))
  output.resumed=output.interrupted && !!partial(resumed) && replacement?.id===target &&
    (retry ? first!==final : first===final && resumed.made>active.made)
  output.finished=output.resumed && !check.has(job.cap-2) && replacement.check.get(job.cap-2)?.fraction===1
  if(job.probe) {
    const before=[...samples.values()].filter(s=>s.tick<=37 && partial(s))
    const after=[...samples.values()].filter(s=>s.tick>(retry?83:job.sensors?52:62) && partial(s))
    const gap=job.sensors?Array.from({length:15},(_,i)=>samples.get(38+i)):
      Array.from({length:retry?22:24},(_,i)=>samples.get((retry?62:39)+i))
    const emptied=!job.sensors || !retry || Array.from({length:22},(_,i)=>samples.get(62+i))
      .every(s=>s && clear(s) && !s.upgrading && s.status==='absent')
    const held=emptied && gap.every(s=>s && (retry && !job.sensors ? clear(s)&&!s.upgrading&&s.status==='absent' :
      same(s)&&s.paused&&s.status==='ready'&&s.seconds===gap[0].seconds&&s.rate===0))
    const grows=rows=>rows.length>=2 && rows[0].made<rows.at(-1).made &&
      rows.every(s=>s.focus===rows[0].focus) && rows.some(s=>s.status==='ready'&&s.rate===0&&s.seconds>0)
    output.firstWork=before[0]?.tick ?? null
    output.firstResume=after[0]?.tick ?? null
    output.heldSamples=held?gap.length:0
    output.confirmed=output.finished && held && grows(before) && grows(after)
    output.ready=[...samples.values()].filter(s=>s.status==='ready').length
    output.unavailable=[...samples.values()].filter(s=>s.status==='unavailable').map(s=>s.tick)
    output.completeAt=replacement && [...replacement.samples.values()].find(s=>s.fraction===1 && !s.building)?.tick || null
  }
  return output
}

export function inspectSonar(job,rows) {
  const limits=job.limits??last
  const sensor=(job.intel??'Sonar').toLowerCase()
  const entities=new Map(),sites=[],orders=[],grants=[],owners=new Map(),banks=[]
  const assign=(entity,id)=>{
    assert(Object.hasOwn(limits,id) && /^\d+$/.test(entity))
    if(!owners.has(entity)){
      owners.set(entity,id)
      entities.set(entity,{id,check:new Map(),samples:new Map(),sonar:0,dive:null,sub:null})
    }
    assert.equal(owners.get(entity),id)
    return entities.get(entity)
  }
  let cur
  for(const row of rows) {
    const t=+row.tick,[stage,key,id,...v]=row.marker.split('|')
    if(stage==='end')continue
    assert(Object.hasOwn(sonarFields,stage),stage)
    assert.equal(row.marker.split('|').length-1,sonarFields[stage].split(' ').length,stage)
    if(stage==='spawn'){
      const [source,target,x,role]=job.sites[sites.length]
      assert.deepEqual([t,id,...v],[5,source,'1',String(x),String(job.y??12),String(job.z??192)])
      assert(!owners.has(key))
      assign(key,id)
      sites.push({entity:key,source,target,x,role})
    } else if(stage==='grant'){
      grants.push([t,+key,+id])
    } else if(stage==='order'||stage==='skip'){
      const site=sites.find(s=>s.x===+id)
      assert.equal(key,stage==='skip'?'-1':site.entity)
      orders.push([t,+id,...v])
    } else if(stage==='progress'||stage==='work'){
      const entity=assign(key,id)
      const dst=stage==='work'?entity.samples:entity.check
      assert(!dst.has(t))
      assert(numeric(v.slice(0,3)))
      const sample={tick:t,fraction:+v[0],focus:v[1],made:+v[2]}
      dst.set(t,sample)
      if(stage==='work'){
        assert(job.probe && numeric([v[3]]) && v.slice(4,7).every(truth))
        Object.assign(sample,{paused:v[4]==='true',upgrading:v[5]==='true',building:v[6]==='true',layer:v[7]})
        if(v[7]==='Sub')entity.sub??=t
        cur={sample,key,entity,points:0}
      }
    } else if(stage==='bank'){
      assert(job.probe && numeric([key,id,...v]))
      assert.equal(t,5+banks.length)
      banks.push([+key,+id])
    } else {
      assert(job.probe && cur?.key===key && cur.sample.tick===t,stage)
      const {sample,entity}=cur
      if(stage==='clock'){
        assert(!sample.status && ['absent','unavailable','ready'].includes(id) && numeric(v))
        if(id!=='ready')assert(v.every(k=>k==='-1'))
        Object.assign(sample,{status:id,seconds:+v[0],rate:+v[3]})
      } else if(stage==='queue'){
        assert(!sample.queue && numeric([id,v[0]]) && v.slice(-2).every(truth))
        if(v[0]==='3')entity.dive??=t
        sample.queue=true
      } else if(stage===sensor){
        assert(truth(id) && numeric(v) && sample.intel===undefined)
        sample.intel=id==='true'
        entity.sonar++
      } else if(stage==='pose'){
        assert(!sample.pose && numeric([id,...v]))
        sample.pose=true
      } else {
        assert.equal(stage,'point')
        assert(numeric(v))
        assert.equal(+id,cur.points++)
        sample.last=+id
      }
    }
  }
  assert.equal(sites.length,job.sites.length)
  assert.deepEqual(orders,job.orders)
  const supplies=[[5,1000,1000000]]
  for(let t=20;t<job.cap-1;t+=20)supplies.push([t,1000,0])
  assert.deepEqual(grants,supplies)
  assert.equal(banks.length,job.probe?job.cap-6:0)
  const consumers=[]
  for(const [entity,record] of entities) {
    const {id,samples,sonar,dive,sub}=record
    for(const s of samples.values()){
      assert(s.status&&s.queue&&s.pose&&s.last===limits[id],'incomplete sonar sample')
      assert.equal(s.intel===undefined,s.building,'sensor status on incomplete entity')
    }
    if(job.probe){
      for(const [t,r] of record.check){
        const sample=samples.get(t)
        assert.deepEqual([sample?.fraction,sample?.focus,sample?.made],[r.fraction,r.focus,r.made])
      }
    }
    consumers.push({entity,id,samples:samples.size,sonar,dive,sub})
  }
  const routes=sites.map(site=>routeSummary(site,job,entities))
  const low=job.probe?[0,1].map(i=>Math.min(...banks.map(b=>b[i]))):null
  const summary={routes,consumers,low}
  if(job.sensors)Object.assign(summary,{intel:job.intel,draws:'unobserved'})
  return {owners,summary,input(entity,tick){
    const site=routes.find(s=>[s.entity,s.first,s.final].includes(entity))
    if(!site)return {field:job.field}
    const {x,source,target,role}=site
    return {field:job.field,x,source,target,role,order:job.orders.findLast(([t,k])=>t<tick&&k===x)??null}
  }}
}

export function activateSonar(job,events,add) {
  const sensor=(job.intel??'Sonar').toLowerCase()
  for(const site of events.sonar.routes){
    const {role,x,source,target,finished,confirmed}=site
    if(role==='idle'){
      if(job.sensors && job.probe) add(source,'intel',sensor,'disable and restore at X '+x,site.toggled?events.byStage[sensor]:null)
      continue
    }
    const ok=job.probe?confirmed:finished
    const counts=ok?events.byStage.progress:null
    add(source,'upgrade','progress','upgrade to '+target+' at X '+x,counts)
    add(source,'interruption','progress',role+' at X '+x,counts)
  }
  if(!job.probe)return
  const ids=new Set(events.sonar.consumers.map(r=>r.id))
  for(const id of ids){
    if(events.sonar.consumers.some(r=>r.id===id && r.sonar))
      add(id,'intel',sensor,'enabled state and radius')
    for(let slot=0;slot<=(job.limits??last)[id];slot++)
      add(id,'attachment','point','numeric slot '+slot,events.points[id+'/'+slot]??null)
  }
}
