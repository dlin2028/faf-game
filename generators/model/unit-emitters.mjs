import { hasActivationTargets, hasCarrierTimers } from '../../spec/inventory/edition.mjs'
import { frame } from './frames.mjs'
import { measuredEventPaths } from './event-controls.mjs'
import { wreckage } from './power-controls.mjs'

const fixtures=new URL('../../spec/reference/fixtures/',import.meta.url)
const slots=new Map([['ueb2108',[1,2,4,5,6,7]],['ueb4302',[2,3]],['xea3204',[1,5]]])
const hoverParents=new Map([[7,2],[12,9],[15,10]])
const podNames=new Map([[1,'Engine_Right'],[3,'Engine_Left'],[5,'Exhaust01'],[6,'Exhaust02']])
const moving=new Map([['139/1','Door_Left'],['139/2','Door_Right'],['147/2','B02']])

export function openingInputs(table) {
  const required=new Map([['139',[1,2]],['147',[2]]])
  const plan=measuredEventPaths(table,['T570/'],moving,required,{ordered:true})
  // Match the measured slot to the existing project label. Preserve order
  // on the two previously bound tracks and append only the omitted one.
  const bindings=plan.bindings.map(row=>({...row,name:'Lug'+row.slot}))
  return {...plan,bindings,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

function measurements(table) {
  const routes=Map.groupBy(table('T570/unit-controls',fixtures),r=>r.unit)
  const pods=table('T572/controls',fixtures)
  routes.set('xea3204',pods.map(r=>({...r,localXYZWXYZ:r.localXYZ_WXYZ})))
  const bases=Map.groupBy(table('T570/prop-controls',fixtures),r=>r.unit)
  if(routes.size!==3||bases.size!==2||bases.has('xea3204'))throw Error('Unexpected emitter roster')
  const actors=new Map(table('roster').map(r=>[r.id,r]))
  const controls=Map.groupBy(table('controls'),r=>r.key)
  return {routes,bases,actors,controls}
}

let data
export function emitterModel(record,edition,table,value) {
  const {path,lod,design}=record
  if(lod!==0)return record
  const id=design.id,pod=id==='xea3204',current=hasCarrierTimers(edition)
  if(current&&id==='xea0306'&&design.bones.some(b=>b.name==='Lug26'||b.name==='Lug38'))
    throw Error('Carrier takeoff controls would bind on XEA0306')
  const hover=id==='ual0205'&&hasActivationTargets(edition)
  const selected=hover?[...hoverParents.keys()]:pod&&current?[...podNames.keys()]:slots.get(id)
  if(!selected)return record
  data??=measurements(table)
  const actor=data.actors.get(id),points=data.controls.get(id)
  const route=hover ? table('T593/controls',fixtures).map(r=>({
    ...r,scaleBits:r.scale,localXYZWXYZ:r.XYZ_WXYZ
  })) : data.routes.get(id)
  if(design.path!==path||actor?.model!==path||+actor.count!==design.bones.length||
      design.powerBase||design.propBasis||points?.length!==design.bones.length||
      route?.length!==(id==='xea3204'?5:design.bones.length))
    throw Error('Invalid emitter model '+path)
  const bones=design.bones.slice()
  for(const i of selected) {
    const row=route.find(r=>r.slot===String(i)),control=points[i],old=bones[i]
    const label=!pod&&i===3?'Floatation':'Lug'+i
    const parent=hover ? hoverParents.get(i) : pod&&i===5?1:pod&&i===6?3:0
    if(hover&&(row?.sim117Label!==label||row.sim117Parent!=='0'||actor.scaleBits!=='3e000000'||
        route[parent]?.slot!==String(parent)||bones[parent]?.name!==route[parent].sim117Label))
      throw Error('Invalid hover timer binding at '+i)
    if(pod&&row?.selector!==podNames.get(i))
      throw Error('Invalid pod binding at '+i)
    if(old.name!==label||old.parent!==0||!row||row.scaleBits!==actor.scaleBits||
        control.slot!==row.slot||control.parent!==String(parent)||control.parent!==row.parent||
        row.localXYZWXYZ!==control.XYZ_WXYZ||row.model&&row.model!==path)
      throw Error('Invalid emitter binding on '+id+' at '+i)
    const pose=control.XYZ_WXYZ.split(' ').map(value)
    const local=pose.slice(0,3),rotation=pose.slice(3)
    if(pose.length!==7||Math.abs(Math.hypot(...rotation)-1)>1e-5)
      throw Error('Invalid emitter rotation on '+id+' at '+i)
    bones[i]={...old,parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  if(bones.some((b,i)=>selected.includes(b.parent)&&!selected.includes(i)))
    throw Error('Incomplete emitter path on '+id)
  const revised={...design,edition,bones,linked:true,powerBase:design,artwork:design.artwork??design}
  if(!pod&&!hover) {
    const names=route.map(r=>r.selector)
    revised.propBasis=wreckage(id,bones,data.bases,value,names)
  }
  return {...record,design:revised}
}
