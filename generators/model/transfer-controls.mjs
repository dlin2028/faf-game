// T410, T414–416, T418, T421–422, T424. Controls for docking, work, launch and water impact.
import { measuredEventPaths } from './event-controls.mjs'

const fixtures = new URL('../../spec/reference/fixtures/',import.meta.url)

// T516. The held fold precedes the selected death action on the rider.
export function cargoLossInputs(table) {
  const expected=new Map([
    ['411',[4,6,11,18]],
    ['412',[0,1,3,6,8,11,15,18]],
    ['414',[3,4,8,15]]
  ])
  const names=new Map([
    [0,'XSL0104'],[1,'Torso'],[3,'Leg_Upper_04'],[4,'Leg_Upper_03'],
    [6,'Leg_Upper_01'],[8,'Leg_Lower_04'],[11,'Leg_Lower_01']
  ])
  const numeric=new Map()
  for(const [group,slots] of expected)
    for(const slot of slots) if(names.has(slot))numeric.set(group+'/'+slot,names.get(slot))
  const {bindings,values,sources}=measuredEventPaths(table,['T516/'],numeric,expected,{ordered:true})
  return {bindings,values,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}

// T519. Observe the rider before the loss and through each selected death.
export function alternateRiderInputs(table) {
  const expected=new Map([
    ['245',[0,1,2,4,5,7]],
    ['288',[1,3,4,5,6,9,10,11,14,15]],
    ['289',[0,1,4,5,6,9,10,11,14]],
    ['290',[0,1,3,4,5,8,9,10,12,14]],
    ['291',[3,4,5,6,8,9,10,11,12,14,15]]
  ])
  const light=new Map([[0,'URL0106'],[7,'Leg_Right_B02']])
  const heavy=new Map([[0,'XAL0305'],[1,'Torso']])
  const numeric=new Map()
  for(const [group,slots] of expected) {
    const names=group==='245'?light:heavy
    for(const slot of slots)numeric.set(group+'/'+slot,names.get(slot)??'Lug'+slot)
  }
  const {bindings,values,sources}=measuredEventPaths(table,['T519/'],numeric,expected,{ordered:true})
  return {bindings,values,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}

// T523. The three XSL0304 deaths are separate selections on the same model.
export function walkerLossInputs(table) {
  const expected=new Map([
    ['427',[0,1,2,3,4,8,9,13]],
    ['428',[1,4,5,6,9,11,13]],
    ['429',[0,1,2,3,4,7,9,13]]
  ])
  const names=['XSL0304','Torso','Back_Left_Leg_B01','Front_Left_Leg_B01',null,
    'Front_Right_Leg_B01','Back_Right_Leg_B01']
  const numeric=new Map()
  for(const [group,slots] of expected)
    for(const slot of slots)if(names[slot])numeric.set(group+'/'+slot,names[slot])
  const {bindings,values,sources}=measuredEventPaths(table,['T523/'],numeric,expected,{ordered:true})
  return {bindings,values,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}

// T540. Preserve matched controls on each alternative death and the folded root.
export function extraRiderInputs(table) {
  const fold=[2,3,4,5,6,7,8,9]
  const legs=[3,4,5,6,7,8,9,10,11,12,13,14]
  const expected=new Map([
    ['335',fold.slice()],['336',[1,...fold]],
    ['337',[0,1,2,...legs,16,17]],['338',[0,1,2,...legs,16,17]],
    ['339',[...legs,17]],['407',[4,8]],['433',[1,2,3]]
  ])
  const numeric=new Map([['433/2','AttachPoint']])
  numeric.set('336/1','torso')
  for (const group of ['335','336']) for (const slot of fold) numeric.set(group+'/'+slot,'Lug'+slot)
  for (const group of ['337','338','339']) {
    if (group!=='339') {
      numeric.set(group+'/0','XRL0305')
      numeric.set(group+'/1','Torso')
      numeric.set(group+'/16','Lug16')
    }
    for (const [i,limb] of ['Right_Leg02','Right_Leg01','Left_Leg02','Left_Leg01'].entries()) {
      numeric.set(group+'/'+(3+i),limb+'_B01')
      numeric.set(group+'/'+(7+i),limb+'_B02')
    }
  }
  const {bindings,values,sources}=measuredEventPaths(table,['T540/'],numeric,expected,{ordered:true})
  const anchors=fold.slice(1).map(slot=>({
    id:'xrl0302',key:'xrl0302',slot:String(slot),parent:String(slot<6 ? 1 : slot-4),name:'Lug'+slot
  }))
  return {bindings,values,sources,anchors,reads:new Set(sources.keys()),additions:new Set()}
}

export function transferInputs(table) {
  const expected = new Map([
    ['87',[0,1,2,3,6,7,8,11,12]],['88',[2,3,7,8,11,12]],
    ['94',[0,1,2,3,4,6,9,10,11,12,13,14,19,22,24]],
    ['141',[4,5,10]],['162',[0,1,3,4,5,8,9,10,12,14]],
    ['163',[0,1,2,3,4,6,7,8,10,11,12,14,16,17,18]],
    ['164',[1,2,4,5,6,7,10,11,14,16,17]],
    ['168',[3,4,5,6,13,14,15]],['191',[21,22,29,30]],['192',[21,22,29,30]],['200',[2]],['249',[11]],['265',[26,28,29]],
    ['408',[4,8]],['413',[0,1,2,5,6,7,10,11,12,17,18]],['414',[5,6,10,11,17,18]]
  ])
  const files = ['T422/ual0303-87-cargo-','T422/ual0303-88-cargo-',
    'T422/xsl0101-408-cargo-','T422/xsl0104-413-cargo-','T422/xsl0104-414-cargo-',
    'T415/ual0401-94-death-','T415/ual0401-94-feet-',
    'T418/ueb2401-141-active-','T415/uel0303-162-death-',
    'T415/uel0303-162-timer-','T415/uel0303-163-death-','T415/uel0303-163-leg-',
    'T415/uel0303-163-timer-','T415/uel0303-164-leg-',
    'T422/uel0303-162-timer-','T422/uel0303-163-timer-','T422/uel0303-164-timer-',
    'T422/ura0104-191-impact-','T422/ura0104-192-impact-',
    'T416/uel0309-168-active-','T415/ura0401-200-landing-',
    'T415/url0107-249-boarding-','T415/url0402-265-launch-']
  const numeric = new Map([['94/0','UAL0401'],['94/11','Left_Foot'],
    ['94/14','Right_Foot'],
    ['168/4','Lug4'],['168/6','Lug6'],['200/2','Lug2']])
  const riderNames = ['UEL0303','LegR_B01','LegL_B01',null,'LegR_B02','PisR_01',
    'LegL_B02','PisL_01','ArmL_B02','ArmR_B02','LegR_B03','LegL_B03','ArmL_B03',
    null,null,null,null,'PisL_02']
  for(const group of ['162','163','164']) {
    for(const slot of expected.get(group))
      if(riderNames[slot])numeric.set(group+'/'+slot,riderNames[slot])
  }
  for(const group of ['191','192']) {
    for(const slot of [21,22,30])numeric.set(group+'/'+slot,'Lug'+slot)
  }
  for (const group of ['87','88']) {
    for(const slot of [2,3,7,8,11,12]) numeric.set(group+'/'+slot,'Lug'+slot)
  }
  for (const group of ['413','414']) {
    for(const [slot,name] of [[0,'XSL0104'],[1,'Torso'],[5,'Leg_Upper_02'],[6,'Leg_Upper_01'],
      [10,'Leg_Lower_02'],[11,'Leg_Lower_01'],[12,'AttachPoint']])
      if(expected.get(group).includes(slot))numeric.set(group+'/'+slot,name)
  }
  const {roster,local,bindings,values,sources}=measuredEventPaths(
    table,files,numeric,expected)
  const reads = new Set(sources.keys())
  const rows = table('T410/aircraft-roots',fixtures).filter(r=>r.id==='ura0302')
  const r = rows[0], unit = roster.get('ura0302'), point = local.get('ura0302')?.[0]
  if (rows.length!==1 || r.use!=='rootFallback' || r.slot!=='0' || r.parent!=='-1' ||
      r.model!==unit?.model || r.scaleBits!==unit.scaleBits || r.parent!==point?.parent ||
      r.selector!==point.selector || r.rawXYZ_WXYZ!==point.XYZ_WXYZ ||
      r.rawXYZ_WXYZ!==r.scaledXYZ_WXYZ || !r.rawXYZ_WXYZ.startsWith('00000000 00000000 00000000 '))
    throw Error('Invalid aircraft root fallback')
  const rotation = r.rawXYZ_WXYZ.split(' ').slice(3).map(word=>{
    if (!/^[a-f0-9]{8}$/.test(word)) throw Error('Invalid aircraft rotation word')
    return Buffer.from(word,'hex').readFloatBE()
  })
  if (rotation.length!==4 || !(Math.abs(Math.hypot(...rotation)-1)<1e-5))
    throw Error('Invalid aircraft rotation')
  const roots = new Map([[r.model,{selector:r.selector,rotation}]])
  function anchor(id,scale,slot,parent,name) {
    const point=local.get(id)?.[slot]
    if (roster.get(id)?.scaleBits!==scale || point?.parent!==String(parent) ||
        (point.selector==='-'?'Lug'+slot:point.selector)!==name)
      throw Error('Unexpected consumer path on '+id+' at '+slot)
    return {id,key:id,slot:String(slot),parent:String(parent),name}
  }
  const anchors = [
    ...[1,2,3,4,5,6,13,14,15,16,17,18,28,29].map(slot=>
      anchor('ura0401','3e4ccccd',slot,slot>=13 && slot<=18 ? slot-12 : 0,'Lug'+slot)),
    ...[2,3,4,5,6,7,8,9,11].map(slot=>
      anchor('url0306','3dcccccd',slot,slot===8 || slot===9 ? 0 : slot>=5 && slot<=7 ? slot-3 : 1,'Lug'+slot)),
    anchor('xsa0304','3da3d70a',1,0,'Left_Exhaust'),
    anchor('xsa0304','3da3d70a',2,0,'Left_Projectile'),
    anchor('xsa0304','3da3d70a',4,0,'Right_Projectile'),
    anchor('xsa0304','3da3d70a',5,0,'Right_Exhaust'),
    anchor('xel0209','3d4ccccd',6,0,'Arm02'),
    anchor('xel0209','3d4ccccd',8,6,'Lug8'),
    anchor('xel0209','3d4ccccd',14,8,'Arm_Muzzle')
  ]
  return {anchors,roots,bindings,values,sources,reads,additions:new Set()}
}

// Only the simulation local rotation changes. Keep the independently
// designed bind matrices, vertices and child transforms byte-identical.
export function transferRoot(record,roots) {
  const change = roots.get(record.path)
  if (!change) return record
  const {design,lod} = record
  const [root,...children] = design.bones
  if (lod!==0 || design.linked || root.parent!==-1 || root.name!==change.selector ||
      root.rotation || root.restRotation || !root.local.every(v=>Object.is(v,0)))
    throw Error('Unexpected transfer root on '+record.path)
  const bones = [{...root,rotation:change.rotation.slice()},...children]
  return {...record,design:{...design,bones}}
}
