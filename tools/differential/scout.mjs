import assert from 'node:assert/strict'
import { targetRoute } from './ground-targets.mjs'

function pair(cloak) {
  return [false,true].map(probe=>({
    id:'fire-cloak-'+cloak+(probe?'-p':'-a'),kind:'fire',field:'flat',seed:714,probe,cloak,
    start:30,cap:200,health:[31,35,40,60,80,100,150,198],
    actors:[{id:'xsl0101',x:64,z:96,dx:12,dz:0,heading:90}]
  }))
}

export const scoutFamilies={
  scoutCloak:[...pair('visible'),...pair('hide')],
  scoutReveal:[...pair('reveal'),...pair('move')]
}

export function scoutPlan(options) {
  if(!options.id?.startsWith('fire-cloak-')) {
    assert.equal(options.cloak,undefined)
    return
  }
  const {id,kind,field,seed,probe,cloak,start,cap,health,actors}=options
  const expected=Object.values(scoutFamilies).flat().find(r=>r.id===id)
  assert(expected,'unknown scout command')
  if(!options.ground)assert.deepEqual(options,expected)
  else {
    assert.equal(actors.length,1)
    const {id:key,x,z,dx,dz,heading}=actors[0]
    assert.deepEqual({id,kind,field,seed,probe,cloak,start,cap,health,actors:[{id:key,x,z,dx,dz,heading}]},expected)
  }
  return {cloak,seed,ground:targetRoute('uab0101',36)}
}

function steps(cloak) {
  const actions=[]
  if(cloak!=='visible')actions.push([6,'clear'])
  if(cloak==='reveal')actions.push([32,'set'])
  if(cloak==='move')actions.push([32,'move'])
  return actions
}

export function scoutCommands(cloak) {
  return steps(cloak).map(([tick,action])=>`
        if t==${tick} then
            local row=rows[1]
            mark('scout',row.id,'${action}')
            ${action==='move'?'IssueMove({row.actor},{64,16,100})':"row.actor:SetScriptBit('RULEUTC_CloakToggle',"+(action==='set')+")"}
        end`).join('')
}

export const observeGate=`
    local enable=gun and gun.SetEnabled
    if enable then
        gun.SetEnabled=function(self,value,...)
            if GetGameTick()<199 then mark('gate',id,index,value) end
            return enable(self,value,unpack(arg))
        end
    end`

export const scoutSample=`            local scout=row.actor
            mark('sight',row.id,scout:GetScriptBit('RULEUTC_CloakToggle'),
                scout:IsIntelEnabled('Cloak'),scout:IsIntelEnabled('RadarStealth'),
                scout:GetIntelRadius('Vision'),scout:GetIntelRadius('Radar'),
                scout:IsMoving(),scout:IsUnitState('Attacking'))
`

export function scoutReader(job,actor,{take,observe,group,bool,finite}) {
  const {entity}=actor
  const actions=new Map(steps(job.cloak))
  if(job.probe) {
    actor.sight=[]
    actor.gates=[]
  }
  function note(event,input) {
    observe({entity,input:{branch:job.cloak,...input}},group(actor.events,event))
  }
  return {
    order(t) {
      const action=actions.get(t)
      if(!action)return
      take(t,'scout',entity,action)
      note('scout',{action})
    },
    gate(t) {
      const [index,enabled]=take(t,'gate',entity)
      assert(job.probe&&index==='1')
      bool(enabled)
      actor.gates.push({tick:t,index:+index,enabled:enabled==='true'})
      note('gate',{index})
    },
    sample(t) {
      if(!job.probe)return
      const [bit,cloak,stealth,vision,radar,moving,attacking]=take(t,'sight',entity)
      for(const flag of [bit,cloak,stealth,moving,attacking])bool(flag)
      finite([vision,radar])
      assert(+vision>=0&&+radar>=0)
      actor.sight.push({tick:t,bit,cloak,stealth,vision,radar,moving,attacking})
      note('sight',{bit})
    }
  }
}
