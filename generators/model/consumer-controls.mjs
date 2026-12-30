// T428–435 and T437. Keep the authored surfaces and recompute inverse
// binds under the measured gameplay transforms.
import { frame } from './frames.mjs'
import { measuredEventPaths } from './event-controls.mjs'

// T454. The shared clip belongs to UAB2204. Its named emitter paths
// do not bind on the UAA0310 which also plays it.
export function chargeInputs(table) {
  const plan=measuredEventPaths(table,['T454/control/'],new Map(),new Map([['58',[15,16,18]]]))
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T458, T460, T462 and T463. Preserve existing track positions during replacement.
export function deathAndTargetInputs(table) {
  const files=['T444/land/ura0104-192-unresolved-','T462/target/265-','T458/paths/341-','T458/target/411-']
  const names=new Map([['192/25','Lug25'],['411/1','Torso']])
  const expected=new Map([
    ['192',[17,25,57]],
    ['265',[31]],
    ['341',[0,1,2,4,5,7,8,10,11,26,27,30,33]],
    ['411',[1,2]]
  ])
  const plan=measuredEventPaths(table,files,names,expected)
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

export function diveInputs(table) {
  const expected=new Map([['186',[1,2,3,4]],['187',[9,10,44]]])
  const files=[...expected.keys()].map(group=>'T430/ues0401-'+group+'-dive-')
  const names=new Map([
    ['186/1','B01'],['186/2','B02'],['186/3','B03'],['186/4','B04'],
    ['187/9','Back_Panel'],['187/10','AA_Platform'],['187/44','AA_Point']
  ])
  const {bindings,values,sources}=measuredEventPaths(table,files,names,expected)
  return {anchors:[],bindings,values,sources,reads:new Set(sources.keys()),additions:new Set()}
}

const targets=new Map([
  ['/units/xsl0402/xsl0402_lod0.scm',{id:'xsl0402',count:16,scale:'3dcccccd',slots:[0,15]}],
  ['/units/uxl0021/uxl0021_lod0.scm',{id:'uxl0021',count:4,scale:'3dc28f5c',slots:[0,1,2,3]}]
])

function localPose(point) {
  const values=point.XYZ_WXYZ.split(' ').map(word=>{
    if (!/^[a-f0-9]{8}$/.test(word)) throw Error('Invalid aim component')
    return Buffer.from(word,'hex').readFloatBE()
  })
  if (values.length!==7 || !values.every(Number.isFinite) ||
      Math.abs(Math.hypot(...values.slice(3))-1)>1e-5)
    throw Error('Invalid aim pose')
  return {local:values.slice(0,3),rotation:values.slice(3)}
}

// T457. The creation callbacks consume these static roots and children.
// URB1301 already has its root, first light and four targeting slots.
const structures=new Map([
  ['urb1301',[41,'3db851ec',2,36]],
  ['uac1101',[15,'3e0f5c29',0,14]],
  ['uec1501',[12,'3dcccccd',0,11]],
  ['urc1501',[13,'3dcccccd',0,12]],
  ['xsc1101',[15,'3d4ccccd',0,14]]
])

export function structureModel(record,table,edition) {
  const {design,lod,path}=record
  const id=design?.id
  const config=structures.get(id)
  if (!config || lod!==0) return record
  const [count,scale,first,last]=config
  const actor=table('roster').find(r=>r.id===id)
  const points=table('controls').filter(r=>r.key===id)
  if (actor?.model!==path || path!==design.path || actor.scaleBits!==scale ||
      points.length!==count || design.bones.length!==count || design.structureBase ||
      !!design.linked!==(first!==0)) throw Error('Unexpected structure model '+path)
  const bones=design.bones.slice()
  for (let i=first;i<=last;i++) {
    const point=points[i],joint=bones[i],parent=i===0?-1:0
    if (point.slot!==String(i) || point.parent!==String(parent) ||
        point.selector!==(i===0?'-':joint.name) || joint.i!==i || joint.parent!==parent ||
        joint.pitch || joint.aft) throw Error('Invalid structure control '+id+' at '+i)
    const {local,rotation}=localPose(point)
    bones[i]={...joint,local,rotation,...frame(bones[parent],local,rotation)}
  }
  return {...record,design:{...design,bones,edition,linked:true,structureBase:design,artwork:design.artwork??design}}
}

export function aimModel(record,table) {
  const target=targets.get(record.path)
  if (!target) return record
  const {design,lod}=record
  const {id,scale,slots,count}=target
  const actor=table('roster').find(r=>r.id===id)
  const points=table('controls').filter(r=>r.key===id)
  if (lod!==0 || design.linked || actor?.model!==record.path || actor.scaleBits!==scale ||
      design.bones.length!==count || points.length!==count)
    throw Error('Unexpected aim model '+record.path)
  const bones=design.bones.slice()
  for (const [i,slot] of slots.entries()) {
    const point=points[slot],joint=bones[slot]
    const parent=i===0?-1:slots[i-1]
    if (point.slot!==String(slot) || +point.parent!==parent ||
        joint.name!==point.selector || joint.i!==slot || joint.parent!==(i===0?-1:0) ||
        joint.rotation || joint.restRotation || joint.pitch || joint.aft)
      throw Error('Invalid aim control '+id+' at '+slot)
    bones[slot]={...joint,parent,...localPose(point)}
  }
  for (const [i,joint] of bones.entries()) {
    const {local,rotation=[1,0,0,0],parent}=joint
    if (joint.i!==i || parent>=i || (i===0?parent!==-1:parent<0) ||
        joint.pitch || joint.aft || joint.restRotation)
      throw Error('Unexpected aim hierarchy '+id+' at '+i)
    bones[i]={...joint,...frame(bones[parent],local,rotation)}
  }
  return {...record,design:{...design,bones,linked:true,aimBase:design}}
}

// Include the T433 target controls and the T432 water point in the
// existing movement hierarchy. Keep the action slots in numeric order.
export function receivingInputs(table,flight=false) {
  const roster=new Map(table('roster').map(r=>[r.id,r]))
  const points=Map.groupBy(table('controls'),r=>r.key)
  function anchor(id,scale,count,slot,parent,name) {
    const actor=roster.get(id),path=points.get(id)
    if (actor?.model!=='/units/'+id+'/'+id+'_lod0.scm' || actor.scaleBits!==scale ||
        path?.length!==count || path[slot]?.selector!==name ||
        path[slot].parent!==String(parent) || path[slot].slot!==String(slot))
      throw Error('Invalid target control '+id+' at '+slot)
    return {id,key:id,slot:String(slot),parent:String(parent),name}
  }
  const anchors=[
    anchor('uab1104','3dae147b',15,1,0,'Axis'),
    anchor('uab1104','3dae147b',15,8,1,'Ring'),
    ...[6,7,8,9].map(slot=>anchor('ueb2401','3da3d70a',11,slot,0,'Target0'+(slot-5))),
    anchor('xrb3301','3d6978d5',6,4,0,'TargetBone03'),
    anchor('xrb3301','3d6978d5',6,5,0,'TargetBone02'),
    anchor('ura0302','3eb33333',5,1,0,'Exhaust_Right'),
    anchor('ura0302','3eb33333',5,2,0,'Exhaust_Left'),
    anchor('ura0302','3eb33333',5,3,0,'Contrail_Right'),
    anchor('ura0302','3eb33333',5,4,0,'Contrail_Left')
  ]
  const arms=[1,2,3,4,5,6,13,14,15,16,17,18]
  const expected=new Map([
    ['51',[1,8]],['86',[0,1,2,3,4,6,7,8,9,11,12,13]],
    ['87',[4,9,13]],['88',[4,5,9,10,13,14]],
    ['198',arms],['273',[0]],['423',[1,2,4]]
  ])
  const names=new Map()
  for(const group of ['87','88','198']){
    for(const slot of expected.get(group))names.set(group+'/'+slot,'Lug'+slot)
  }
  for(const slot of [2,3,4,7,8,9,11,12,13])names.set('86/'+slot,'Lug'+slot)
  const files=['T433/uab1104-51-aim-','T437/ual0303-86-timer-',
    'T435/ual0303-87-siblings-',
    'T435/ual0303-88-timer-','T435/ual0303-88-siblings-',
    'T434/ura0401-198-timer-','T431/urs0201-273-transform-','T431/xsl0205-423-sink-']
  if (flight) {
    expected.set('265',[4,6,7,9,13,14,15,16,17,18,20,21,22,23,24,25,38,39,40,41,42,43])
    files.push('T447/url0402-265-foot-')
    const landing=[1,2,19,23,27,31,33,34,35,37,38]
    for(const [group,slots,path] of [
      ['89',[4,5,9,10,13,14],'ual0303-89-walk-'],
      ['120',[6,7,25,32,33,37],'uea0104-120-timer-'],
      ['191',landing,'ura0104-191-timer-'],
      ['192',[...landing,39],'ura0104-192-timer-']
    ]) {
      if (expected.has(group)) throw Error('Duplicate flight group '+group)
      expected.set(group,slots)
      for(const slot of slots) names.set(group+'/'+slot,'Lug'+slot)
      files.push('T444/'+path)
    }
  }
  const {bindings,values,sources}=measuredEventPaths(table,files,names,expected)
  return {anchors,bindings,values,sources,reads:new Set(sources.keys()),additions:new Set()}
}
