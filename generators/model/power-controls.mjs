import { frame } from './frames.mjs'
import { measuredEventPaths } from './event-controls.mjs'

const fixtures = new URL('../../spec/reference/fixtures/',import.meta.url)

// T564. The original root remains first on both actions.
export function powerLossInputs(table) {
  const expected=new Map([['369',[1]],['371',[1]]])
  const plan=measuredEventPaths(table,['T564/'],new Map([['369/1','B01']]),expected,{ordered:true})
  return {...plan,anchors:[],reads:new Set(plan.sources.keys()),additions:new Set()}
}

// T560, T563 and T566. Include the seven numeric wreckage points
// that did not receive a named request during production.
const slots=new Map(Object.entries({
  uab1201:[1], uab1303:[1,2,3,4], ueb1101:[2,3,4,5,6], ueb1303:[1],
  urb1201:[1,2], urb1303:[1], xab1401:[1], xsb1101:[1], xsb1201:[1],
  xsb1301:[1,2,3,4], xsb1303:[1,2,3], xsb2401:[1,2,3,4]
}))
const wrecks=new Set(['urb1201','xsb1101','xsb1201','xsb1301'])

function measurements(table) {
  const controls=Map.groupBy(table('controls'),r=>r.key)
  const names=Map.groupBy(table('T562/bindings',fixtures),r=>r.unit)
  const bases=Map.groupBy(table('T564/prop-controls',fixtures),r=>r.unit)
  const roster=new Map(table('roster').map(r=>[r.id,r]))
  if (bases.size!==wrecks.size) throw Error('Unexpected wreckage models')
  return {controls,names,bases,roster}
}

export function wreckage(id,bones,bases,value,names) {
  const rows=bases.get(id)
  if (rows?.length!==bones.length) throw Error('Missing wreckage frame on '+id)
  return rows.map((row,i)=>{
    const {slot,selector,inverseAxisX,inverseAxisY,inverseAxisZ,inverseOriginXYZWXYZ}=row
    const axes=[inverseAxisX,inverseAxisY,inverseAxisZ].map(axis=>axis.split(' '))
    const origin=inverseOriginXYZWXYZ.split(' ')
    if (slot!==String(i) || selector!==(names?.[i]??bones[i].name) || origin.length!==7 || axes.some(axis=>axis.length!==3))
      throw Error('Invalid wreckage binding on '+id+' at '+i)
    return [...axes.flat(),...origin.slice(0,3)].map(value)
  })
}

let data
export function powerModel(record,edition,table,value) {
  const {path,design,lod}=record
  const id=design.id, selected=slots.get(id)
  if (lod!==0 || !selected) return record
  data??=measurements(table)
  const actor=data.roster.get(id), controls=data.controls.get(id), bindings=data.names.get(id)
  if (actor?.model!==path || path!==design.path || design.powerBase ||
      +actor.count!==design.bones.length || controls?.length!==design.bones.length)
    throw Error('Unexpected production model '+path)
  const bones=design.bones.slice()
  for (const i of selected) {
    const original=bones[i], point=controls[i], parent=+point.parent
    let name=point.selector
    if (point.slot!==String(i) || !Number.isInteger(parent) || parent<0 || parent>=i)
      throw Error('Invalid production parent on '+id+' at '+i)
    if (id!=='xsb2401') {
      const label=bindings?.[i]
      if (label?.model!==path || label.scale!==actor.scaleBits || label.slot!==point.slot ||
          label.rawXYZWXYZ!==point.XYZ_WXYZ || label.parent!==point.parent ||
          label.sim114Selector!==original.name || +label.sim114Parent!==original.parent ||
          (name!=='-' && label.selector!==name) || !(+label.requests>0 || wrecks.has(id)))
        throw Error('Invalid production binding on '+id+' at '+i)
      name=label.selector
    }
    if (!name || name==='-' || (original.name!==name && original.name!=='Lug'+i))
      throw Error('Unexpected production label on '+id+' at '+i)
    const pose=point.XYZ_WXYZ.split(' ').map(value)
    const local=pose.slice(0,3), rotation=pose.slice(3)
    if (pose.length!==7 || Math.abs(Math.hypot(...rotation)-1)>1e-5)
      throw Error('Invalid production pose on '+id+' at '+i)
    bones[i]={...original,name,parent,local,rotation,...frame(bones[parent],local,rotation)}
  }
  if (bones.some((b,i)=>selected.includes(b.parent) && !selected.includes(i)))
    throw Error('Missing dependent production control on '+id)
  const revised={...design,bones,edition,linked:true,powerBase:design,artwork:design.artwork??design}
  if (wrecks.has(id)) revised.propBasis=wreckage(id,bones,data.bases,value)
  return {...record,design:revised}
}
