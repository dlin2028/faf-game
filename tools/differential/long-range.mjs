import assert from 'node:assert/strict'
import { targetRoute } from './ground-targets.mjs'

const modes={normal:'xsl0305',sniper:'xsl0305',change:'xsl0305',disrupt:'dal0310',cannon:'xeb2306'}
function pair(precision) {
  return [false,true].map(probe=>({
    id:'fire-precision-'+precision+(probe?'-p':'-a'),kind:'fire',field:'flat',seed:716,probe,precision,
    start:30,cap:360,health:[31,35,42,60,76,100,125,150,200,250,300,358],
    actors:[{id:modes[precision],x:64,z:96,dx:40,dz:0,heading:90}]
  }))
}

export const precisionFamilies={
  sniperModes:[...pair('normal'),...pair('sniper')],
  sniperSwitch:pair('change'),
  longDirect:[...pair('disrupt'),...pair('cannon')]
}

export function precisionPlan(options) {
  if(!options.id?.startsWith('fire-precision-')) {
    assert.equal(options.precision,undefined)
    return
  }
  const {id,kind,field,seed,probe,precision,start,cap,health,actors}=options
  const expected=Object.values(precisionFamilies).flat().find(r=>r.id===id)
  assert(expected,'unknown long-range firing case')
  if(!options.ground) assert.deepEqual(options,expected)
  else {
    assert.equal(actors.length,1)
    const {id:key,x,z,dx,dz,heading}=actors[0]
    assert.deepEqual({id,kind,field,seed,probe,precision,start,cap,health,actors:[{id:key,x,z,dx,dz,heading}]},expected)
  }
  return {precision,seed,ground:targetRoute('ueb1301',36),support:[{id:'uel0105',x:104,z:84}]}
}

// The cannon's aim and exhaust are separate from its launch path.
export function precisionRoute(actor) {
  assert.deepEqual(actor.route,[0,1,2,5])
  actor.route=[0,1,2,3,4,5,6]
}

export const sniper=precision=>modes[precision]==='xsl0305'
export const switchTick=precision=>({sniper:6,change:60})[precision]

export function selectMode(precision) {
  const tick=switchTick(precision)
  return tick?`
        if t==${tick} then
            local row=rows[1]
            mark('switch',row.id,true)
            row.actor:SetScriptBit('RULEUTC_WeaponToggle',true)
        end`:''
}

export const modeSample=`            mark('stance',row.id,row.actor:GetScriptBit('RULEUTC_WeaponToggle'))
`
export const ammoSample=`
                local bp=p:GetBlueprint()
                mark('ammo',n,bp and bp.BlueprintId or '-')`
