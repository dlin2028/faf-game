import assert from 'node:assert/strict'

const observed = {
  request:'entity method type selector slot',
  control:'entity method slot axis goal speed acceleration target extra',
  callback:'entity method',
  pose:'entity x y z w qx qy qz',
  point:'entity slot reason x y z forwardX forwardY forwardZ',
  angle:'entity slot ordinal degrees',
}

export const generationProbes=Object.keys(observed)
export const generationFields={
  spawn:'entity unit x y z',
  balance:'when resource stored ratio income usage requested',
  adjust:'resource total added taken',
  toggle:'entity bit',
  status:'entity layer completion fraction energy mass upkeep bit',
  ...observed,
}

const calls={
  uab:[18,12,0],ueb:[8,3,4],urb:[49,1,0],xsb:[11,4,0],xab:[4,1,0],
}
const kinds=['ENERGY','MASS']

function decode(job,rows) {
  return rows.map(({tick,marker})=>{
    const [stage,...values]=marker.split('|')
    assert(stage==='end'||Object.hasOwn(generationFields,stage),'Unknown production event '+stage)
    assert(job.probe||!Object.hasOwn(observed,stage),'Unexpected probe '+stage)
    const names=stage==='end'?[]:generationFields[stage].split(' ')
    assert.equal(names.length,values.length,marker)
    return {stage,tick:+tick,...Object.fromEntries(names.map((key,i)=>[key,values[i]]))}
  })
}

function finite(row,fields) {
  for (const name of fields.split(' ')) {
    const v=row[name]
    assert(v!==''&&Number.isFinite(+v),'Invalid '+row.stage+' '+name+' at '+row.tick)
  }
}

function factoryState(unit,t) {
  const active=n=>n>=5 && !(n>=13&&n<24 || n>=40&&n<111 || n>=181&&n<192)
  if (unit.fab) return [Number(t>=7&&active(t-1)),0,16,active(t)?1500:0,String(t>=40&&t<110)]
  if (unit.key==='xab1401') return [0,t===5?0:1000,t===5?0:20,0,'-']
  const energy=Number(unit.expected[0].split('=')[1])
  return [0,energy,0,0,'-']
}

function observations(job,rows,owners,units) {
  const requests=[],rotations=[],sliders=[],callbacks=[]
  const direct={},motions=new Map()
  function same(row,first,stage) {
    assert(row && row.stage===stage && row.tick===first.tick && row.entity===first.entity,
      'Missing '+stage+' at '+first.tick+' on '+first.entity)
  }
  function point(row,first,slot,reason) {
    same(row,first,'point')
    assert.equal(+row.slot,slot)
    assert.equal(row.reason,reason)
    finite(row,'x y z forwardX forwardY forwardZ')
  }
  for (let i=0;i<rows.length;i++) {
    const row=rows[i], {stage,entity,tick}=row
    const unit=units.get(entity)
    if (stage==='request') {
      const {method,type,selector}=row
      const slot=type==='number'?+selector:unit.names.find(v=>v.name===selector)?.slot
      assert(['string','number'].includes(type)&&Number.isSafeInteger(slot)&&slot>=0,'Unresolved '+selector)
      assert.equal(+row.slot,slot)
      requests.push([tick,unit.key,method,slot])
      point(rows[++i],row,slot,method)
      const key=unit.key+'/'+slot
      direct[key]=(direct[key]??0)+1
      if (method==='CreateRotator'||method==='CreateSlider') {
        const control=rows[++i]
        same(control,row,'control')
        assert.equal(control.method,method)
        assert.equal(+control.slot,slot)
        if (method==='CreateRotator') {
          assert.match(control.axis,/^-?[xyz]$/)
          rotations.push({entity,slot,axis:control.axis,ordinal:rotations.length+1})
        } else sliders.push(slot)
      } else assert(['CreateAttachedEmitter','CreateEmitterAtBone'].includes(method))
    } else if (stage==='status') {
      same(rows[++i],row,'pose')
      finite(rows[i],'x y z w qx qy qz')
      for(const {slot} of unit.path)point(rows[++i],row,slot,'poll')
      for(const rotor of rotations) {
        if(rotor.entity!==entity)continue
        const angle=rows[++i]
        same(angle,row,'angle')
        assert(+angle.slot===rotor.slot && +angle.ordinal===rotor.ordinal,'Rotator order')
        finite(angle,'degrees')
        const key=entity+'/'+tick
        if(!motions.has(key))motions.set(key,[])
        motions.get(key).push([rotor.slot,rotor.axis,angle.degrees])
      }
    } else if (stage==='callback') callbacks.push([tick,unit.key,row.method])
    else assert(!Object.hasOwn(observed,stage),'Orphan '+stage+' at '+tick)
  }
  assert.deepEqual([requests.length,rotations.length,sliders.length],calls[job.prefix])
  if (job.prefix==='ueb') assert.deepEqual(sliders,[3,5,6,4])
  const factory=job.sites.find(u=>u.fab)
  const transitions=[]
  if(factory)for(const t of [13,24,40,111,181,192]){
    const on=[24,111,192].includes(t)
    if(t!==40)transitions.push([t,factory.key,on?'OnExcessEnergy':'OnNoExcessEnergy'])
    transitions.push([t,factory.key,on?'OnProductionUnpaused':'OnProductionPaused'],
      [t,factory.key,on?'OnConsumptionActive':'OnConsumptionInActive'])
  }
  assert.deepEqual(callbacks,transitions)
  return {summary:{direct,rotators:rotations.length,sliders,transitions:callbacks.length},motions}
}

function validate(job,rows,reference) {
  const select=stage=>rows.filter(r=>r.stage===stage)
  const spawns=select('spawn'),owners=new Map(),units=new Map()
  assert.equal(spawns.length,job.sites.length)
  for (const [i,unit]of job.sites.entries()){
    const r=spawns[i]
    assert.match(r.entity,/^\d+$/)
    assert.deepEqual([r.tick,r.unit,+r.x,+r.y,+r.z],[5,unit.key,unit.x,16,104])
    assert(!owners.has(r.entity))
    owners.set(r.entity,unit.key)
    units.set(r.entity,unit)
  }
  for (const r of rows) if (r.entity!==undefined) assert(owners.has(r.entity),'Unknown owner '+r.entity)
  const fab=spawns.find(r=>units.get(r.entity).fab)
  assert.deepEqual(select('toggle').map(r=>[r.tick,r.entity,r.bit]),
    fab?[[40,fab.entity,'true'],[110,fab.entity,'false']]:[])
  assert.deepEqual(select('adjust').map(r=>[r.tick,r.resource,+r.added]),
    [[12,'ENERGY',0],[12,'MASS',0],[32,'ENERGY',20000],[32,'MASS',2000],
      [125,'MASS',0],[180,'ENERGY',0],[180,'MASS',0]])
  for (const r of select('adjust')) {
    finite(r,'total added taken')
    assert.equal(r.total,r.taken)
  }
  const bank=select('balance'),status=select('status')
  let b=0,s=0
  for(let t=5;t<job.cap-1;t++){
    const change=[12,32,125,180].includes(t) || fab && (t===40||t===110)
    for (const when of change?['before','after']:['before']) for (const kind of kinds){
      const r=bank[b++]
      assert(r?.tick===t && r.resource===kind && r.when===when,'Missing balance at '+t)
      finite(r,'stored ratio income usage requested')
    }
    for(const {entity} of spawns) {
      const r=status[s++]
      assert(r?.tick===t && r.entity===entity && r.layer==='Land' && r.completion==='1','Missing status at '+t)
      finite(r,'fraction energy mass upkeep')
      if(reference)assert.deepEqual([+r.fraction,+r.energy,+r.mass,+r.upkeep,r.bit],factoryState(units.get(entity),t),
        owners.get(entity)+' at '+t)
    }
  }
  assert.equal(bank.length,b)
  assert.equal(status.length,s)
  const measured=job.probe?observations(job,rows,owners,units):{}
  return {owners,units,...measured}
}

export function inspectGeneration(job,left,right) {
  const source=decode(job,left),other=decode(job,right)
  const a=validate(job,source,true),b=validate(job,other,false)
  const describe=i=>{
    const {entity,slot,tick,reason,method,resource}=source[i]??other[i]
    const u=a.units.get(entity)
    const key=entity+'/'+tick
    const where=slot===undefined?{}:{slot:+slot}
    const parent=u?.path.find(r=>r.slot===+slot)?.parent
    return {entity,...where,input:{parent,operation:reason??method,resource,
      referenceAngles:a.motions?.get(key),candidateAngles:b.motions?.get(key)}}
  }
  return {owners:a.owners,describe,summary:{reference:a.summary,candidate:b.summary}}
}

export function activateGeneration(job,events,add) {
  for(const {key,fab} of job.sites){
    add(key,'economy','status','Per-tick output, consumption and resource fraction')
    add(key,'economy','balance','Bank and flow of the producing army')
    if(fab)add(key,'special','callback','Manual and automatic production changes')
    for(const [where,count] of Object.entries(events.generation.reference.direct)){
      if(!where.startsWith(key+'/'))continue
      add(key,'attachment','point',count+' production requests at '+where,events.points[where])
    }
  }
}
