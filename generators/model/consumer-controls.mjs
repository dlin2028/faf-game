// T428–435 and T437. Keep the authored surfaces and recompute inverse
// binds under the measured gameplay transforms.
import { frame } from './frames.mjs'
import { civicMount } from './rig.mjs'
import { hasLandRoots, hasStaticRiderControls, hasUpgradeControls, hasResourceControls, hasSinkingControls, hasWaterEffects, hasStormControls } from '../../spec/inventory/edition.mjs'
import { measuredEventPaths } from './event-controls.mjs'

// Each placement controller reads a complete chain even when the target
// belongs to the upper leg. Omitted motion leaves the model slot intact.
const uef=[2,3,4,8,9,13,14,23,24], sera=[2,4,5,7,9,10,13,14,17,22,24]
const aeon=[2,3,5,8,9,12,13,20,21], cybran=[5,6]
const sourcesByPassenger=[
  ['T666','uel0001',uef,[4],['149',77,'40222222'],['150',17,'3f088889']],
  ['T666','xsl0001',sera,[7],['403',81,'402aaaab'],['404',81,'402aaaab']],
  ['T671','ual0001',aeon,[5],['74',81,'402aaaab'],['75',17,'3f088889']],
  ['T671','url0001',cybran,[5,6],['239',81,'402aaaab'],['240',17,'3f088889']],
  ['T680','uel0301',[1,2,4,5,9,11,12],[9],['160',51,'3fd55555']],
  ['T687','url0301',[1,2,4,5,14,15,20,22],[],['254',18,'3fd9999a','_afold01.sca']],
  ['T692','ual0301',[1,2,4,5,6,9,10,11,13],[6,11,13],['83',81,'402aaaab']],
  ['T692','ual0301',[6,11,13],[6,11,13],['84',17,'3f088889','_aunfold.sca']],
  ['T700','xsl0301',[3,4,5,8,9,10,11,13,16,17],[5,13,16,17],['424',76,'40200000'],['425',11,'3eaaaaab']]
]
const omittedPassengerTracks=new Map([
  ['404/24',['Right_Foot',13]],
  ['74/20',['Right_Exhaust',7]],['74/21',['Left_Exhaust',8]],
  ['75/20',['Right_Exhaust',7]],['75/21',['Left_Exhaust',8]]
])

export function passengerInputs(table) {
  return passengerMotions(table,'T666')
}

export function remainingPassengerInputs(table) {
  return passengerMotions(table,'T671')
}

export function supportFoldInputs(table) {
  return passengerMotions(table,'T680','T687')
}

export function releaseBuildInputs(table) {
  return passengerMotions(table,'T692')
}

export function seraphimReleaseInputs(table) {
  return passengerMotions(table,'T700')
}

function passengerMotions(table,...sources) {
  const inputs=sources.flatMap(source=>table(source+'/inputs',fixtures))
  const values=sources.flatMap(source=>table(source+'/values',fixtures))
  const expected=new Map(), numeric=new Map(), previous=new Map()
  const aliases=new Map([[10,'Left_Leg_B03'],[13,'Right_Leg_B03'],[14,'Left_Ankle'],[17,'Right_Ankle']])
  const extraInputs=[]
  let expectedRows=0
  for (const [set,id,slots,added,...actions] of sourcesByPassenger) {
    if (!sources.includes(set)) continue
    const base='/units/'+id+'/'+id
    for (const [index,[group,frames,bits,suffix]] of actions.entries()) {
      expectedRows+=slots.length
      const clip=base+(suffix??(index===0?'_afold.sca':'_aunfold.sca'))
      const list=inputs.filter(t=>t.group===group)
      if (list.length!==slots.length) throw Error('Incomplete passenger chain on '+clip)
      const retained=[]
      expected.set(group,retained)
      previous.set(clip,list)
      for (const [i,r] of list.entries()) {
        const slot=slots[i], key=group+'/'+slot
        const alias=id==='xsl0001'?aliases.get(slot):
          id==='ual0301' && slot===6?'Arm_Right_B01':
          ['uel0301','ual0301'].includes(id) && [1,2,4,5].includes(slot)?'Lug'+slot:null
        const omit=omittedPassengerTracks.get(key)
        const op=added.includes(slot)?'append':omit?'omit':'replace'
        if (r.id!==id || r.clip!==clip || r.model!==base+'_lod0.scm' || r.slot!==String(slot) ||
            r.op!==op || +r.frames!==frames || r.secondsBits!==bits ||
            (op==='append' ? r.previous!=='-1'||r.priorSha256!=='-' : !/^[0-9]+$/.test(r.previous)) ||
            (alias && r.selector!==alias)) throw Error('Unexpected passenger control at '+key)
        if (omit) {
          if (r.selector!==omit[0] || r.previous!==String(omit[1]) || r.refSha256!=='-' || r.source!=='-1')
            throw Error('Unexpected foot exclusion on '+clip)
          continue
        }
        if (alias) numeric.set(key,alias)
        const v=values[extraInputs.length]
        if (!v || v.id!==id || v.group!==group || v.slot!==r.slot ||
            v.frames!==r.frames || v.refSha256!==r.refSha256)
          throw Error('Unexpected passenger values on '+clip)
        retained.push(slot)
        extraInputs.push(r)
      }
    }
  }
  if (!expectedRows || previous.size!==expected.size || inputs.length!==expectedRows ||
      values.length!==extraInputs.length)
    throw Error('Unexpected passenger input count')
  const plan=measuredEventPaths(table,[],numeric,expected,{ordered:true,extraInputs,extraValues:values})
  return {...plan,previous,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T648 and T652. Keep the earlier ten control paths in place.
export function secondSinkInputs(table) {
  const controls=table('T648/inputs272',fixtures)
  const values=table('T648/channels272',fixtures)
  const actor='urs0201', group='272'
  const model='/units/urs0201/urs0201_lod0.scm'
  const clip='/units/urs0201/urs0201_asink03.sca'
  const slots=[1,3,7,9,11,12,13,14,15,16,19,21,22,23,24,25]
  const numeric=new Map([7,9,19,22,23,24,25].map(i=>[group+'/'+i,'Lug'+i]))
  if (controls.length!==slots.length || values.length!==slots.length)
    throw Error('Incomplete sinking controls')
  const extraInputs=controls.map((r,i)=>{
    const sample=values[i],slot=String(slots[i])
    if (r.id!==actor || r.group!==group || r.slot!==slot || r.track!==slot ||
        r.parent!==r.sim127Parent || r.bindExact!==(numeric.has(group+'/'+slot)?'0':'1') || r.mode!=='append' ||
        r.frames!=='1303' || r.duration!=='41ad999a' ||
        sample.id!==actor || sample.group!==group || sample.slot!==slot ||
        sample.track!==slot || sample.frames!==r.frames || sample.refSha256!==r.refSha256)
      throw Error('Unexpected sinking control at '+slot)
    return {...r,model,clip,scaleBits:r.scale}
  })
  for (const [slot,name] of [[3,'Leg_L02_B01'],[14,'Leg_L03_B02'],[15,'Leg_L02_B02'],
    [16,'Leg_L01_B02'],[21,'Leg_R01_B02']]) numeric.set(group+'/'+slot,name)
  const expected=new Map([[group,slots]])
  const plan=measuredEventPaths(table,[],numeric,expected,
    {ordered:true,extraInputs,extraValues:values})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T636–638. Death and creation can use the same named child at
// different times. Only bind the tracks on their respective actions.
// T644 and T646. The existing model names are independent of the
// numerical attachment selectors chosen at a damage transition.
export function launcherInputs(table) {
  const controls=table('T644/inputs',fixtures)
  const values=table('T644/channels',fixtures)
  const labels=['XEL0306','Lug1','Lug2','Lug3','B05_Launcher','Lug5','Lug6',
    'Lug7','Lug8','Lug9','AttachPoint','Projectile_01','Projectile_02','Projectile_03']
  const numeric=new Map(), expected=new Map(), extraInputs=[]
  const actor='xel0306', model='/units/xel0306/xel0306_lod0.scm'
  if (controls.length!==28 || values.length!==18) throw Error('Incomplete launcher controls')
  for (const [group,action,count,duration] of [
    ['312','aload','106','40600000'],['313','aopen','46','3fc00000']
  ]) {
    const clip='/units/xel0306/xel0306_'+action+'.sca'
    const slots=[1,2,3,4,5,6,7,8,9]
    expected.set(group,slots)
    const rows=controls.filter(r=>r.group===group)
    if (rows.length!==labels.length) throw Error('Missing launcher slots on '+group)
    for (const [i,r] of rows.entries()) {
      if (r.id!==actor || r.slot!==String(i) || r.sim126Bind!==labels[i] ||
          r.frames!==count || r.duration!==duration || r.sim126Track!==(i===4?'0':'-1'))
        throw Error('Unexpected launcher binding on '+group+' at '+i)
      if (!slots.includes(i)) {
        if (r.track!=='-1' || r.refSha256!=='-') throw Error('Unexpected launcher track')
        continue
      }
      const c=values.find(v=>v.group===group && v.slot===r.slot)
      if (!c || c.id!==actor || c.frames!==count || c.refSha256!==r.refSha256 ||
          c.track!==r.track || r.track!==r.slot || r.selector!==(i===4?labels[i]:'-'))
        throw Error('Unexpected launcher sample on '+group+' at '+i)
      numeric.set(group+'/'+i,labels[i])
      extraInputs.push({...r,model,clip,scaleBits:r.scale,selector:labels[i]})
    }
  }
  const plan=measuredEventPaths(table,[],numeric,expected,
    {ordered:true,extraInputs,extraValues:values})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

export function stormInputs(table) {
  const expected=new Map([['435',[0,1,2,4,5,6,8,10,12]],['436',[0,1,2,3,6,8,9,12]]])
  const numeric=new Map([['435/0','XSL0401'],['436/0','XSL0401']])
  const extraInputs=[], samples=new Map()
  for (const [trial,group,suffix] of [['T637','435','01'],['T638','436','02']]) {
    const inputs=table(trial+'/inputs',fixtures)
    const channels=table(trial+'/channels',fixtures)
    if (channels.length!==inputs.length) throw Error('Incomplete death samples on '+trial)
    for (const [i,r] of inputs.entries()) {
      const c=channels[i]
      if (r.group!==group || r.id!=='xsl0401' || r.frames!=='121' ||
          r.duration!=='40800000' || r.bindExact!=='1' ||
          r.mode!==(i?'append':'replace') || c.frames!==r.frames ||
          c.group!==group || c.id!==r.id || c.slot!==r.slot || c.track!==r.track ||
          c.refSha256!==r.refSha256 || (!i && r.selector!=='-'))
        throw Error('Unexpected death sample on '+trial+' at '+r.slot)
      const selector=i?r.selector:'XSL0401'
      extraInputs.push({...r,selector,scaleBits:r.scale,model:'/units/xsl0401/xsl0401_lod0.scm',
        clip:'/units/xsl0401/xsl0401_adeath'+suffix+'.sca'})
      const prior=samples.get(r.refSha256)
      if (prior && (i || ['X','Y','Z','QW','QX','QY','QZ'].some(k=>prior[k]!==c[k])))
        throw Error('Inconsistent shared death root')
      samples.set(r.refSha256,c)
    }
  }
  const plan=measuredEventPaths(table,[],numeric,expected,
    {ordered:true,extraInputs,extraValues:[...samples.values()]})
  const leaves=new Map([['xsl0402','Outer_Tentaclebase'],['ueb4203','Spinner'],['xsb1104','Blades']])
  const pins=table('T636/pins',fixtures)
  const rest=table('T636/inputs',fixtures)
  const anchors=[]
  if (pins.length!==leaves.size || rest.length!==2*leaves.size) throw Error('Missing effect inputs')
  for (const {id,model,count,scale} of pins) {
    const actor=plan.roster.get(id), name=leaves.get(id)
    const rows=rest.filter(r=>r.id===id)
    if (!name || actor?.model!==model || actor.count!==count || actor.scaleBits!==scale ||
        rows.length!==2)
      throw Error('Unexpected effect model on '+id)
    for (const [i,r] of rows.entries()) {
      const point=plan.local.get(id)[i]
      if (r.slot!==String(i) || r.parent!==String(i-1) || r.scale!==scale ||
          r.selector!==point.selector || point.slot!==r.slot || point.parent!==r.parent ||
          point.XYZ_WXYZ!==r.restXYZ_WXYZ || (i && r.selector!==name))
        throw Error('Unexpected effect attachment on '+id+' at '+i)
    }
    leaves.delete(id)
    // XSL0402 first needs the measured aim root in aimModel.
    if (id!=='xsl0402') anchors.push({id,key:id,slot:'1',parent:'0',name})
  }
  return {...plan,anchors,reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T631 and T632. The first launcher action drives the effect points.
// The second action also drives the attached satellite through release.
export function deploymentInputs(table) {
  const expected=new Map([['304',[1,2,6]],['305',[1,2,5,6]],['306',[6,14]]])
  const numeric=new Map()
  const extraInputs=[], extraValues=table('T632/channels',fixtures)
  for (const r of table('T632/controls',fixtures)) {
    if (r.referenceDigest===r.sim123Digest) continue
    const {group,slot}=r
    if (slot==='2'||slot==='6') numeric.set(group+'/'+slot,slot==='2'?'B01':'B02')
    const action=group==='304'?'aopen':'aopen01'
    extraInputs.push({...r,model:'/units/xeb2402/xeb2402_lod0.scm',
      clip:'/units/xeb2402/xeb2402_'+action+'.sca',refSha256:r.referenceDigest})
  }
  const fold=table('T355/other-inputs',fixtures).filter(t=>t.slot==='6'||t.slot==='14')
  const ids=new Set(fold.map(t=>t.refSha256))
  extraInputs.push(...fold)
  extraValues.push(...table('T355/other-values',fixtures).filter(t=>ids.has(t.refSha256)))
  const plan=measuredEventPaths(table,[],numeric,expected,{ordered:true,extraInputs,extraValues})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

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

// T617, T618 and T620. Match the measured local frames to the
// installed slots before looking up their optional action channels.
export function damagePointInputs(table, includeStructures=false) {
  const root=new URL('../../spec/reference/fixtures/',import.meta.url)
  const moving=new Map([
    ['51',[2,3,4,5,6,7,9,10,11,12,13,14]],['58',[3,4,5,8,12,13]],
    ['89',[2,3,7,8,11,12]],['262',[9,14,15,20,21,29,31,32]],['437',[7,22,23]]
  ])
  const rest=new Map([
    ['uab1104',moving.get('51').slice()],['uab2204',[3,4,5,6,8,12,13]],
    ['ual0205',[4,6]],['xel0209',[5,9]],['xsl0401',[7,22,23]],
    ['url0401',[14,15,20,21,29,31,32]]
  ])
  if (includeStructures) {
    // T622. XRB3301 has an existing binding for Lug1 and no
    // channel for slot 3, even when the opener is loaded.
    moving.set('59',[2,4,5,6,8,11,13])
    moving.set('60',[2,3,8,9,10])
    moving.set('61',[3,4,5,6,7,10,11,12])
    moving.set('327',[1,2])
    rest.set('uab2301',moving.get('59'))
    rest.set('uab2303',moving.get('60'))
    rest.set('uab2304',moving.get('61'))
    rest.set('urb2108',[1,2,3,4,5,6,7,8,13,14])
    rest.set('xsb2302',[3,4,5,6,7,8])
    rest.set('xsb2303',[3,4,5])
    rest.set('xsb2304',[4])
    rest.set('xrb3301',[1,2,3])
    rest.set('ueb2305',[1,2,3,4])
  }
  const actions=new Map(table('actions').map(r=>[r.group,r]))
  const evidence=['T617','T618','T620'].flatMap(k=>table(k+'/channels',root))
  const changes=table('T617/controls',root).filter(r=>r.group==='89' && r.trackExact==='0')
    .concat(table('T618/inputs',root),table('T620/inputs',root))
  if (includeStructures) {
    evidence.push(...table('T622/channels',root))
    changes.push(...table('T622/inputs',root))
  }
  const samples=new Map(), values=new Map(), numeric=new Map()
  const slots=new Set(), inputs=[], anchors=[]
  for (const row of evidence) {
    const key=row.group+'/'+row.slot
    if (samples.has(key)) throw Error('Repeated damage channel '+key)
    samples.set(key,row)
  }
  for (const r of changes) {
    const {id,group,slot,parent,selector:name,scale,restXYZ_WXYZ,refSha256}=r
    const key=group+'/'+slot
    const joint=rest.get(id)?.includes(+slot) ?? false
    const motion=moving.get(group)?.includes(+slot) ?? false
    if ((!joint && !motion) || slots.has(id+'/'+slot) || r.bindExact!==(joint?'0':'1'))
      throw Error('Unexpected damage control on '+id+' at '+slot)
    slots.add(id+'/'+slot)
    if (joint) anchors.push({id,key:id,slot,parent,name})
    if (!motion) {
      const unbound = id==='uab2204' && slot==='6' && group==='58' ||
        id==='xrb3301' && slot==='3' && group==='327'
      if (refSha256!=='-' || r.track!=='-1' || (group!=='-' && !unbound))
        throw Error('Unexpected motion on '+id+' at '+slot)
      continue
    }
    const action=actions.get(group), sample=samples.get(key)
    if (action?.id!==id || action.frames!==r.frames || action.secondsBits!==r.duration ||
        sample?.id!==id || sample.track!==r.track || sample.refSha256!==refSha256 ||
        sample.frames!==r.frames || r.trackExact!=='0' || r.status!=='moving')
      throw Error('Invalid damage channel '+key)
    samples.delete(key)
    if (name==='Lug'+slot) numeric.set(key,name)
    inputs.push({id,clip:action.clip,model:'/units/'+id+'/'+id+'_lod0.scm',group,slot,
      parent,scaleBits:scale,restXYZ_WXYZ,selector:name,refSha256})
    // Both claws use the same walk sequence before the two rotators.
    const prior=values.get(refSha256)
    if (prior && ['id','group','frames','X','Y','Z','QW','QX','QY','QZ'].some(k=>prior[k]!==sample[k]))
      throw Error('Conflicting damage samples '+key)
    values.set(refSha256,sample)
  }
  if (samples.size || anchors.length!==(includeStructures?80:33)) throw Error('Incomplete damage controls')
  const plan=measuredEventPaths(table,[],numeric,moving,{extraInputs:inputs,extraValues:[...values.values()]})
  for (const r of changes) {
    const point=plan.local.get(r.id)?.[+r.slot],actor=plan.roster.get(r.id)
    const label=point?.selector==='-'?'Lug'+r.slot:point?.selector
    if (actor?.scaleBits!==r.scale || point?.slot!==r.slot || point.parent!==r.parent ||
        point.XYZ_WXYZ!==r.restXYZ_WXYZ || label!==r.selector)
      throw Error('Invalid damage attachment on '+r.id+' at '+r.slot)
  }
  anchors.sort((a,b)=>+a.slot- +b.slot)
  return {...plan,anchors,reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T607, T611 and T612 share the event decoder. The signed bindings
// below are simulation controls. Preserve the existing shape and clock.
export function boardingEffectInputs(table) {
  const root=new URL('../../spec/reference/fixtures/',import.meta.url)
  const legs=[1,3,4,12,13,16]
  const additions=new Map([
    ['193',[19,22,27,30,37]],
    ['239',legs.slice()],['240',legs.slice()],
    ['262',[1,3,6,7,10,11,12,13,16,17,18,19,22,23,30,33,34]],
    ['265',[30,32,34]]
  ])
  const joints=new Map([
    ['262',[1,3,12,13,16,17,18,19,22,23,30,33,34]],
    ['265',[30,32,34]]
  ])
  const numeric=new Map()
  for (const [group,slots] of [['193',additions.get('193')],['262',[1,3,30,33,34]]])
    for (const slot of slots) numeric.set(group+'/'+slot,'Lug'+slot)

  const controls=['T611','T612'].flatMap(k=>table(k+'/controls',root))
  const samples=['T611','T612'].flatMap(k=>table(k+'/channels',root))
  const selected=controls.filter(r=>r.status==='moving' && r.trackExact==='0')
  const actions=new Map(table('actions').map(r=>[r.group,r]))
  const inputs=[], values=[], anchors=[]
  for (const r of selected) {
    const {id,group,slot,parent,scale,restXYZ_WXYZ,refSha256}=r
    const action=actions.get(group)
    const name=numeric.get(group+'/'+slot) ?? r.selector
    const hit=samples.filter(v=>v.group===group && v.slot===slot)
    const [sample]=hit
    if (action?.id!==id || action.frames!==r.frames || action.secondsBits!==r.duration ||
        hit.length!==1 || sample.id!==id || sample.track!==r.track ||
        sample.refSha256!==refSha256 || sample.frames!==r.frames ||
        (numeric.has(group+'/'+slot) && r.selector!=='-'))
      throw Error('Invalid contribution on '+group+'/'+slot)
    inputs.push({id,clip:action.clip,model:'/units/'+id+'/'+id+'_lod0.scm',group,slot,
      parent,scaleBits:scale,restXYZ_WXYZ,selector:name,refSha256})
    values.push(sample)
    const bind=joints.get(group)?.includes(+slot) ?? false
    if (r.bindExact!==(bind?'0':'1')) throw Error('Unexpected joint change on '+group+'/'+slot)
    if (bind) anchors.push({id,key:id,slot,parent,name})
  }
  anchors.sort((a,b)=>+a.slot- +b.slot)
  // Reuse the same checks against the action, model, parent, local and
  // channel inventories as the other measured controls.
  const plan=measuredEventPaths(table,['T607/ura0104-193-lift-'],numeric,additions,
    {extraInputs:inputs,extraValues:values})
  const channels=table('channels')
  for (const group of ['239','240']) {
    const ends=controls.filter(r=>r.group===group && r.status==='none')
    if (ends.length!==2 || ends.some((r,i)=>{
      const point=plan.local.get('url0001')[+r.slot]
      return +r.slot!==[20,23][i] || r.id!=='url0001' || r.parent!==point.parent ||
        r.selector!==point.selector || r.restXYZ_WXYZ!==point.XYZ_WXYZ ||
        r.scale!==plan.roster.get('url0001').scaleBits || r.refSha256!=='-' ||
        r.track!=='-1' || +r.sim119Track!==7+i ||
        !channels.some(v=>v.group===group && v.slot===r.slot &&
          v.reference==='none' && v.refSha256==='-')
    })) throw Error('Unexpected foot channel on '+group)
  }
  return {...plan,anchors,reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T604. Retain the existing flight clock. The opening below slot 1
// must keep contributing when the takeoff starts.
export function carrierLiftInputs(table) {
  const source='T604/ura0104-193-lift-'
  const slots=[18,21,23,26,29,31,38]
  const names=new Map([18,21,23,38].map(n=>['193/'+n,'Lug'+n]))
  const plan=measuredEventPaths(table,[source],names,new Map([['193',slots]]),{ordered:true})
  const rows=table(source+'remove',new URL('../../spec/reference/fixtures/',import.meta.url))
  const old=rows[0],point=plan.local.get('ura0104')[1],actor=plan.roster.get('ura0104')
  if(rows.length!==1 || old.operation!=='remove' || old.model!==actor.model ||
      old.scaleBits!==actor.scaleBits || plan.sources.get(old.clip)!=='193' ||
      old.selector!=='Lug1' || old.slot!=='1' || old.parent!==point.parent ||
      old.restXYZ_WXYZ!==point.XYZ_WXYZ ||
      !table('channels').some(r=>r.group==='193' && r.slot==='1' &&
        r.reference==='none' && r.refSha256==='-'))
    throw Error('Unexpected takeoff binding on URA0104')
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T594. Both aim points move during the opening, even with the chassis at rest.
export function activationTargetInputs(table) {
  const expected=new Map([['265',[27,33]]])
  const plan=measuredEventPaths(table,['T597/265-'],new Map(),expected,{ordered:true})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T584. The URA0104 landing and held opening share a numeric joint.
export function carrierTimerInputs(table) {
  const files=['T584/uea0104-120-timer-','T584/ura0104-191-timer-','T584/ura0104-192-timer-']
  const names=new Map([['120/26','Lug26'],['120/38','Lug38'],['191/36','Lug36'],['192/36','Lug36']])
  const expected=new Map([['120',[26,38]],['191',[36]],['192',[36,40]]])
  const plan=measuredEventPaths(table,files,names,expected,{ordered:true})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T481. The other release points inherit these controls from their parents.
export function yardInputs(table) {
  const path='T479/reference/products/minimal-'
  const names=new Map([
    ['91/1','Lug1'],['91/2','Lug2'],['91/4','Lug4'],
    ['169/4','Lug4'],['169/6','Lug6']
  ])
  const expected=new Map([['91',[1,2,4]],['169',[4,5,6]]])
  const plan=measuredEventPaths(table,[path],names,expected,{ordered:true})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T486. Each controller keeps its own playback clock and existing track order.
export function upgradeInputs(table) {
  const files=['T486/upgrade/local-','T486/url0101/parent-','T486/url0101/minimal-']
  const expected=new Map([
    ['53',[2,4]],['54',[1,2,3,4,6,7,8,9,10]],['56',[1,2,4,6,7,8,9,10]],
    ['137',[0,1,2,3,4,5,6,7,8,9,10,11]],['138',[1,2,3,4,5,6,7,8,9,10,11]],
    ['146',[0,1,2,6,7,8,9,10,11,12,13,14]],
    ['225',[1,2,3,4,5,6,7,8,9]],['226',[1,2,3,4,5,6,7,8,9]],
    ['243',[7,14]],['372',[1,2,3]]
  ])
  const names=new Map([['137/0','UEB1202'],['146/0','UEB4202']])
  for (const [group,slots] of expected) {
    for (const slot of slots) if (slot) names.set(group+'/'+slot,'Lug'+slot)
  }
  const roster=table('roster')
  const scout=roster.find(r=>r.id==='url0101')
  const shared=roster.find(r=>r.id==='urb3103')
  if (scout?.model!=='/units/url0101/url0101_lod0.scm' || scout.count!=='16' ||
      scout.scaleBits!=='3cdd2f1b' || shared?.model!==scout.model ||
      shared.count!==scout.count || shared.scaleBits!==scout.scaleBits)
    throw Error('Unexpected scout control owner')

  function inputs(name,root) {
    const rows=table(name,root)
    // V2 indexes controls by shared model and scale, actions by actor.
    if (name==='controls') {
      const points=rows.filter(r=>r.key===shared.id)
      if (points.length!==+scout.count || rows.some(r=>r.key===scout.id))
        throw Error('Unexpected scout control count')
      return rows.concat(points.map(r=>({...r,key:scout.id})))
    }
    if (name!=='T486/upgrade/local-values') return rows
    const [reuse,...other]=table('T486/upgrade/local-reuse',root)
    if (other.length || reuse?.group!=='56' || reuse.slot!=='6' ||
        reuse.path!=='spec/reference/fixtures/T388/values.tsv')
      throw Error('Unexpected shared pump control')
    const sample=table('T388/values',root)[Number(reuse.line)-2]
    if (sample?.refSha256!==reuse.refSha256) throw Error('Missing shared pump sample')
    return rows.concat(sample)
  }
  const plan=measuredEventPaths(inputs,files,names,expected)
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T465, T467, T469–476. The positive loads select complete measured
// channels, including active controls whose samples equal their rest.
export function landActionInputs(table,secondDeath=false) {
  const files=['T465/pair/all-','T462/target/305-','T468/pair/','T476/',
    'T469/reference/dynamic-','T469/reference/open-','T469/reference/urb3103-','T475/']
  const expected=new Map([
    ['230',[0]],['286',[0]],
    ['300',[12,14,17,18,20,21,22,23,25,91,94,95,96,97,98,99,100,101,102,
      103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,119]],
    ['305',[4]],['307',[1,4]],['309',[0,1,4,7,13]],
    ['328',[0]],['329',[0]],['330',[0]],['375',[0]],['384',[0]],
    ['400',[0]],['401',[0]],['402',[0]]
  ])
  const names=new Map([
    ['305/4','B03'],['309/0','XEL0305'],['328/0','XRC1101'],['329/0','XRC1101'],
    ['401/0','XSC1501'],['384/0','XSB2401'],['286/0','XAB1401'],
    ['375/0','xsb2108'],['400/0','XSC1301']
  ])
  if (secondDeath) {
    expected.set('308',[0,1,4])
    names.set('308/0','XEL0305')
  }
  const actions=table('actions').filter(r=>expected.has(r.group))
  const chosen=new Map(actions.map(r=>[r.clip,new Set(expected.get(r.group))]))
  const samples=new Set()
  function subset(name,root) {
    const rows=table(name,root)
    if (!root) return rows
    if (name.endsWith('inputs')) return rows.filter(r=>{
      if (!chosen.get(r.clip)?.has(+r.slot)) return false
      samples.add(r.refSha256)
      return true
    })
    if (!name.endsWith('values')) throw Error('Unexpected land data '+name)
    return rows.filter(r=>samples.delete(r.refSha256))
  }
  const plan=measuredEventPaths(subset,files,names,expected)
  const additions=new Set(['230','329'].map(group=>plan.actions.get(group).clip))
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions}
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

// T470–473. Only confirmed level-zero loads, including shared models.
// The effective scale belongs to the actor. Keep one unscaled pose per model.
const landSingles = [
  'uab5103','uac1201','uac1301','uac1501','uac1902','uec1101','uec1201','uec1301',
  'urb5103','urc1101','urc1201','urc1301','urc1302','urc1901','urc1902','xac1101',
  'xec1301','xec1401','xec1501','xsc1401','xsc9002',
  ...[['uec19',7],['xec80',20],['xec90',11],['xrc80',20],['xrc81',20],['xsc80',20]]
    .flatMap(([prefix,n])=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0')))
]
const landUnits = [
  ...landSingles.map(id=>[id,1]),['urc1401',1],['xac1401',1],
  ['uec0001',5],['urc0001',3],['uxb0000',31],['xab1401',2],['xrc1101',8],
  ['xrc1502',13],['xrc2201',10],['xsc0001',3],['xsc1201',2],['xsc1301',2],
  ['xsc1501',2],['xsc1901',19],['xsc2201',7]
]

function landRoots(table) {
  const models=Map.groupBy(table('roster'),r=>r.model)
  const controls=table('controls')
  const roots=Map.groupBy(controls.filter(r=>r.slot==='0'),r=>r.key)
  const paths=[
    ...landUnits.map(([id,n])=>['/units/'+id+'/'+id+'_lod0.scm',n,'units.scd']),
    ...['uef_condo01','uef_power01','uef_warehouse01'].map(id=>['/env/structures/props/'+id+'_lod0.scm',1,'env.scd'])
  ]
  const data=new Map()
  for (const [path,count,provider] of paths) {
    const aliases=models.get(path)
    if (!aliases || data.has(path)) throw Error('Invalid land model '+path)
    let point
    for (const actor of aliases) {
      const key=aliases.find(a=>a.scaleBits===actor.scaleBits).id
      const refs=roots.get(key)
      if (actor.provider!==provider || actor.count!==String(count) || actor.root!=='0' ||
          refs?.length!==1 || refs[0].parent!=='-1' ||
          (point && point.XYZ_WXYZ!==refs[0].XYZ_WXYZ))
        throw Error('Inconsistent land root '+actor.id)
      if (!point || point.selector==='-') point=refs[0]
      if (refs[0].selector!=='-' && point.selector!==refs[0].selector)
        throw Error('Inconsistent land selector '+actor.id)
    }
    // T544. OPE6003 shares the unscaled UEC0001 model.
    const id=path.split('/')[2]
    let children
    if (id==='uec0001' || id==='urc0001') {
      const rows=controls.filter(r=>r.key===id)
      if (rows.length!==count || rows.some((r,i)=>+r.slot!==i || (i && r.parent!=='0')))
        throw Error('Invalid static rider layout '+id)
      children=rows.map(localPose)
    }
    data.set(path,{count,selector:point.selector,children,...localPose(point)})
  }
  return data
}

function landModel(record,point,edition) {
  const {design,path,lod}=record
  const {id}=design
  const bones=design.bones.slice()
  const mounted=id==='urc1401' || id==='xac1401'
  if (lod!==0 || design.path!==path || bones.length!==point.count || design.linked ||
      design.structureBase || (mounted && (design.kind!=='civic' || bones.length!==1)) ||
      (point.selector!=='-' && point.selector!==bones[0].name))
    throw Error('Unexpected land provider '+path)
  for (const [i,joint] of bones.entries()) {
    if (joint.i!==i || joint.parent!==(i===0?-1:0) || joint.aft || joint.restRotation ||
        (id!=='urc1401' && (joint.pitch || joint.rotation)))
      throw Error('Unexpected land hierarchy '+id+' at '+i)
    const child=i && hasStaticRiderControls(edition) && point.children?.[i]
    if (child && joint.name!=='Lug'+i) throw Error('Unexpected rider selector '+id+' at '+i)
    const local=(i===0 ? point.local : child ? child.local : joint.local).slice()
    if (mounted) {
      // Keep the existing pitch-based civilian bind, including UAC1401 on XAC1401.
      bones[0]={...joint,local,rest:local}
      if (id==='xac1401') civicMount({id:'uac1401',bones})
      if (!bones[0].pitch || !point.rotation.every((v,k)=>Object.is(v,bones[0].rotation[k])))
        throw Error('Unexpected civilian root '+id)
    } else {
      const rotation=i===0 ? point.rotation.slice() : child ? child.rotation.slice() : [1,0,0,0]
      bones[i]={...joint,local,rotation,...frame(bones[joint.parent],local,rotation)}
    }
  }
  return {...record,design:{...design,bones,edition,linked:true,structureBase:design,artwork:design.artwork??design}}
}

const extractors=new Map([
  ['uab1302',['3e19999a',[-1,0,0,0,0,0,0,1,1,1,1]]],
  ['ueb1302',['3d75c28f',[-1,0,1,1,1,1,4,4,5,5,6,8]]],
  ['urb1302',['3dcccccd',[-1,0,1,1,2,2,2,3,3,3]]],
  ['xsb1302',['3d4ccccd',[-1,0,0,0]]]
])

function extractorModel(record,table,edition) {
  const {design,path}=record
  const {id}=design
  const [scale,parents]=extractors.get(id)
  const actor=table('roster').find(r=>r.id===id)
  const points=table('controls').filter(r=>r.key===id)
  if (actor?.model!==path || path!==design.path || path!=='/units/'+id+'/'+id+'_lod0.scm' ||
      actor.scaleBits!==scale || +actor.count!==parents.length || points.length!==parents.length ||
      design.bones.length!==parents.length || design.structureBase || !design.linked)
    throw Error('Unexpected extractor model '+path)
  const bones=design.bones.slice()
  for (const [i,parent] of parents.entries()) {
    const point=points[i],joint=bones[i]
    if (point.slot!==String(i) || point.parent!==String(parent) || point.selector!=='-' ||
        joint.i!==i || joint.parent!==(i?0:-1) || joint.name!==(i?'Lug'+i:id.toUpperCase()) ||
        joint.pitch || joint.aft) throw Error('Invalid extractor control '+id+' at '+i)
    const {local,rotation}=localPose(point)
    if (i===0) {
      if (local.some((v,j)=>!Object.is(v,joint.local[j])) ||
          rotation.some((v,j)=>!Object.is(v,joint.rotation[j])))
        throw Error('Unexpected extractor root '+id)
      continue
    }
    bones[i]={...joint,parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  return {...record,design:{...design,bones,edition,linked:true,structureBase:design,artwork:design.artwork??design}}
}

let land
// T491–492. The two registered actions use the existing numeric layout.
const resources=new Map([
  ['uab1102',28],['ueb1102',6],['urb1102',5],['xsb1102',10],
  ['uab1105',3],['uab1106',2],['xsb1105',4],['xsb1106',5]
])
const fixtures=new URL('../../spec/reference/fixtures/',import.meta.url)
export function resourceInputs(table) {
  const values=table('T491/plants',fixtures)
  const local=Map.groupBy(table('controls'),r=>r.key)
  const roster=new Map(table('roster').map(r=>[r.id,r]))
  const actions=new Map(table('actions').map(r=>[r.group,r]))
  const sources=new Map()
  const bindings=[]
  for (const [id,group] of [['uab1102','48'],['xsb1102','367']]) {
    const action=actions.get(group)
    const rows=values.filter(r=>r.id===id)
    if (action?.id!==id || rows.length!==resources.get(id)) throw Error('Missing hydro action '+id)
    sources.set(action.clip,group)
    for (const [slot,r] of rows.entries()) {
      const point=local.get(id)[slot]
      const name=point.selector==='-' ? (slot?'Lug'+slot:id.toUpperCase()) : point.selector
      if (r.clip!==action.clip || r.group!==group || r.frames!==action.frames ||
          r.secondsBits!==action.secondsBits || r.scaleBits!==roster.get(id).scaleBits ||
          +r.slot!==slot || r.parent!==point.parent || r.binding!==name)
        throw Error('Unexpected hydro track '+id+' at '+slot)
      bindings.push({clip:r.clip,slot:r.slot,name,sha256:r.sha256})
    }
  }
  if (values.length!==bindings.length) throw Error('Unused hydro samples')
  return {bindings,values,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}

function resourceModel(record,table,edition) {
  const {design,path}=record
  const {id}=design
  const actor=table('roster').find(r=>r.id===id)
  const points=table('controls').filter(r=>r.key===id)
  const bones=design.bones.slice()
  if (!design.linked || design.structureBase || path!==design.path || actor?.model!==path ||
      actor.provider!=='units.scd' || +actor.count!==resources.get(id) ||
      bones.length!==points.length || points.length!==+actor.count)
    throw Error('Unexpected production model '+path)
  for (const [i,point] of points.entries()) {
    const joint=bones[i],parent=+point.parent
    if (joint.i!==i || +point.slot!==i || parent>=i || parent<(i?0:-1) ||
        joint.parent!==(i?0:-1) || !joint.restRotation || joint.pitch || joint.aft ||
        (point.selector!=='-' && point.selector!==joint.name))
      throw Error('Unexpected production slot '+id+' at '+i)
    const {local,rotation}=localPose(point)
    if (i===0) {
      if (!local.every((v,k)=>Object.is(v,joint.local[k])) ||
          !rotation.every((v,k)=>Object.is(v,joint.rotation[k]))) throw Error('Changed production root '+id)
    } else bones[i]={...joint,parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  return {...record,design:{...design,bones,edition,structureBase:design,artwork:design.artwork??design}}
}

// T495. The shield itself attaches at -1. The work emitter uses the torso leaf.
function backUpgrade(record,table,edition) {
  const {design,path}=record
  const actor=table('roster').find(r=>r.id===design.id)
  const point=table('controls').find(r=>r.key===design.id && r.slot==='7')
  const bones=design.bones.slice(),joint=bones[7]
  if (!design.linked || design.structureBase || path!==design.path || actor?.model!==path ||
      actor.scaleBits!=='3c9374bc' || bones.length!==24 || joint.name!=='Back_Upgrade' ||
      joint.parent!==1 || bones[1].parent!==0 || bones.some(b=>b.parent===7) ||
      point?.selector!==joint.name || point.parent!=='1' || !joint.restRotation)
    throw Error('Unexpected Aeon commander back control')
  const {local,rotation}=localPose(point)
  bones[7]={...joint,local,rotation,...frame(bones[1],local,rotation)}
  return {...record,design:{...design,bones,edition,structureBase:design,artwork:design.artwork??design}}
}

// T499 and T501. Each record replaces a previously generated leaf.
// The UEF emitter at 27 inherits the revised attachment at 17.
const leaves = new Map([
  ['ual0001',[[16,5],[18,6]]],
  ['uel0001',[[12,7],[17,1],[27,0]]],
  ['url0001',[[17,2]]],
  ['xsl0001',[[6,3],[16,8]]],
  ['url0303',[[21,0]]]
])

function attachmentModel(record,table,edition) {
  const {path,design}=record, id=design.id
  const actor=table('roster').find(r=>r.id===id)
  const points=table('controls').filter(r=>r.key===id)
  const bones=design.bones.slice()
  if (!design.linked || path!==design.path || actor?.model!==path ||
      actor.provider!=='units.scd' || +actor.count!==bones.length || points.length!==bones.length)
    throw Error('Unexpected attachment model '+path)
  for (const [slot,previous] of leaves.get(id)) {
    const joint=bones[slot], point=points[slot], parent=+point.parent
    const name=point.selector==='-'?'Lug'+slot:point.selector
    if (joint.i!==slot || joint.name!==name || joint.parent!==previous ||
        +point.slot!==slot || parent<0 || parent>=slot || !joint.restRotation ||
        bones.some(b=>b.parent===slot))
      throw Error('Unexpected attachment on '+id+' at '+slot)
    const {local,rotation}=localPose(point)
    bones[slot]={...joint,parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  return {...record,design:{...design,bones,edition,
    structureBase:design.structureBase??design,artwork:design.artwork??design}}
}

// Waterline checks can select a parent as well as an exhaust or shell.
const aircraftLosses=new Map([['daa0206',3],['xea0002',13],['xsa0402',2]])

function aircraftWaterModel(record,table,edition) {
  const {design,path}=record, id=design.id
  const actor=table('roster').find(r=>r.id===id)
  const rows=table('T507/corrections',fixtures).filter(t=>t.unit===id)
  const points=table('controls').filter(r=>r.key===id)
  const bones=design.bones.slice()
  if (!design.linked || path!==design.path || actor?.model!==path || actor.provider!=='units.scd' ||
      +actor.count!==bones.length || points.length!==bones.length || rows.length!==aircraftLosses.get(id))
    throw Error('Unexpected aircraft controls on '+path)
  let previous=0
  for (const r of rows) {
    const slot=+r.slot, parent=+r.parent, joint=bones[slot], point=points[slot]
    if (slot<=previous || point?.slot!==r.slot || !Number.isInteger(parent) || parent<0 || parent>=slot ||
        r.scaleBits!==actor.scaleBits || r.parent!==point.parent || r.requiredXYZ_WXYZ!==point.XYZ_WXYZ ||
        joint.i!==slot || joint.name!==r.generatedSelector || joint.parent!==+r.priorParent || !joint.restRotation)
      throw Error('Unexpected waterline joint '+id+'/'+r.slot)
    const before=localPose({XYZ_WXYZ:r.priorXYZ_WXYZ})
    const expected=[...before.local,...before.rotation]
    if (![...joint.local,...joint.rotation].every((x,i)=>Object.is(Math.fround(x),expected[i])))
      throw Error('Unexpected prior aircraft pose '+id+'/'+r.slot)
    const {local,rotation}=localPose(point)
    bones[slot]={...joint,parent,local,rotation,...frame(bones[parent],local,rotation)}
    previous=slot
  }
  return {...record,design:{...design,bones,edition,
    structureBase:design.structureBase??design,artwork:design.artwork??design}}
}

export function structureModel(record,table,edition) {
  const result=structureRest(record,table,edition)
  if (record.lod===0 && hasWaterEffects(edition) && aircraftLosses.has(result.design?.id))
    return aircraftWaterModel(result,table,edition)
  if (record.lod===0 && hasSinkingControls(edition) && leaves.has(result.design?.id))
    return attachmentModel(result,table,edition)
  return result
}

function structureRest(record,table,edition) {
  if (record.lod===0 && hasResourceControls(edition) && record.design?.id==='ual0001')
    return backUpgrade(record,table,edition)
  if (record.lod===0 && hasResourceControls(edition) && resources.has(record.design?.id))
    return resourceModel(record,table,edition)
  if (hasLandRoots(edition)) {
    land??=landRoots(table)
    const point=land.get(record.path)
    if (point) return landModel(record,point,edition)
  }
  const {design,lod,path}=record
  const id=design?.id
  if (lod===0 && hasUpgradeControls(edition) && extractors.has(id))
    return extractorModel(record,table,edition)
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
  const bindings=slots.map((slot,i)=>[slot,slots[i-1]??-1])
  if (id==='xsl0402' && hasStormControls(design.edition)) {
    if (bones.some(b=>b.parent===1)) throw Error('Unexpected creation branch on '+id)
    bindings.push([1,0])
  }
  for (const [slot,parent] of bindings) {
    const point=points[slot],joint=bones[slot]
    if (point.slot!==String(slot) || +point.parent!==parent ||
        joint.name!==point.selector || joint.i!==slot || joint.parent!==(slot===0?-1:0) ||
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
export function receivingInputs(table,flight=false,torpedoes=false,{rear=false}={}) {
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
  // T626 confirmed both launcher parents during the reverse transition.
  // T640 also observed slot 7 during rear targeting and defensive fire.
  let extra
  if (torpedoes) {
    const prefix='T431/urs0201-273-other-'
    const slots=rear ? [7,9,11] : [9,11]
    const extraInputs=table(prefix+'inputs',fixtures).filter(t=>slots.includes(+t.slot))
    const digests=new Set(extraInputs.map(t=>t.refSha256))
    const extraValues=table(prefix+'values',fixtures).filter(t=>digests.has(t.refSha256))
    if (rear) names.set('273/7','Lug7')
    names.set('273/9','Lug9')
    expected.set('273',[0,...slots])
    // T629 observed the same launch-time dependency on the awakening
    // XRL0403. Its mesh comes from the resolved XRL0404 package.
    const group='342',clip='/units/xrl0403/xrl0403_awake.sca'
    expected.set(group,Array.from({length:17},(_,i)=>25+i))
    for(const t of table('T629/controls',fixtures)){
      if(t.slot==='0'||t.slot==='24') continue
      extraInputs.push({model:'/units/xrl0404/xrl0404_lod0.scm',clip,group,
        slot:t.slot,parent:t.parent,scaleBits:t.scale,restXYZ_WXYZ:t.restXYZ_WXYZ,
        selector:t.selector,refSha256:t.refSha256})
    }
    extraValues.push(...table('T629/channels',fixtures))
    extra={extraInputs,extraValues}
  }
  const {bindings,values,sources}=measuredEventPaths(table,files,names,expected,extra)
  return {anchors,bindings,values,sources,reads:new Set(sources.keys()),additions:new Set()}
}
