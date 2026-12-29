import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const spec=name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))
const fleet=spec('reference/fixtures/T306/capabilities')
  .filter(r=>r.commands.split(',').includes('RULEUCC_Dive'))
const models=new Map(spec('v2/attachments/roster').map(r=>[r.id,r]))
const controls=Map.groupBy(spec('v2/attachments/controls'),r=>r.key)
const actions=spec('v2/attachments/actions')
const pilots=['xss0304','uas0401']
const options=(unit,probe)=>({id:'dive-426-'+unit+'-'+(probe?'p':'a'),unit,kind:'dive',field:'beach',probe})
const pair=unit=>[options(unit,false),options(unit,true)]
export const diveFamilies={
  divePilot:pilots.flatMap(pair),
  diveRest:fleet.filter(r=>!pilots.includes(r.id)).flatMap(r=>pair(r.id))
}

export function dive(input){
  const {unit,probe,field}=input
  const row=fleet.find(r=>r.id===unit)
  assert(row&&typeof probe==='boolean')
  assert.deepEqual(input,options(unit,probe))
  assert(row.motion==='RULEUMT_SurfacingSub'&&row.layers==='Sub,Water'&&['Sub','Water'].includes(row.layer))
  assert(row.commands.split(',').includes('RULEUCC_Move'))
  const {model,count,scaleBits}=models.get(unit)
  const route=controls.get(unit)
  assert.equal(route.length,+count)
  const parents=route.map((r,i)=>{
    assert(+r.slot===i&&Number.isInteger(+r.parent)&&(i?+r.parent>=0&&+r.parent<i:+r.parent===-1))
    return +r.parent
  })
  const clips=actions.filter(r=>r.id===unit).map(r=>({group:+r.group,path:r.clip,roles:r.roles}))
  const plan={kind:'dive',unit,probe,field,model,scaleBits,parents,root:route[0].selector,clips,
    layer:row.layer,x:112,y:row.layer==='Sub'?8:12,z:192,
    orders:[[8,'toggle'],[108,'move',112,12,214],[168,'toggle']],cap:300}
  return {plan,script:script(plan)}
}

const observers=`
local function listen(u,id,event)
    local original=u[event]
    if not original then return false end
    u[event]=function(self,...)
        mark('change',id,event,arg[1] or '-',arg[2] or '-')
        return original(self,unpack(arg))
    end
    return true
end
local function sample(u,id,last)
    local q=u:GetOrientation()
    mark('pose',id,q[4],q[1],q[2],q[3])
    local a=u.CannonAnim
    local status,t,r,d,f='absent','-','-','-','-'
    if a then
        local ok,seconds,speed,length,phase=pcall(function()
            return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration(),a:GetAnimationFraction()
        end)
        if ok and seconds and speed and length and phase then
            status,t,r,d,f='ready',seconds,speed,length,phase
        else
            status='unavailable'
        end
    end
    mark('clock',id,status,t,r,d,f)
    for slot=0,last do
        local x,y,z=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,x,y,z,i,j,k)
    end
end
`

function script({unit,probe,layer,x,y,z,parents,orders,cap}){
  const issue=orders.map(([tick,action,...xyz])=>`
        if t==${tick} then
            local cleared=send(u,IssueClearCommands)
            mark('clear',id,cleared,queue(u))
            local result=send(u,${action==='toggle'?'IssueDive':'IssueMove,{'+xyz+'}'})
            mark('order',id,'${action}',result,queue(u))
        end`).join('')
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function send(u,action,where)
    if not action then return 'missing' end
    local ok,result=pcall(function()
        if where then return action({u},where) end
        return action({u})
    end)
    if not ok then return 'failed' end
    return result==false and 'rejected' or 'issued'
end
local function queue(u)
    local list=u:GetCommandQueue()
    return table.getn(list),list[1] and list[1].commandType or -1
end
${probe?observers:''}local function run()
    WaitTicks(5)
    local u=CreateUnit('${unit}',1,${x},${y},${z},0,0,0,1,'${layer}')
    local id=u:GetEntityId()
    u:SetFireState('1')
    mark('spawn',id,u:GetUnitId(),u:GetCurrentLayer(),GetSurfaceHeight(${x},${z}),GetTerrainHeight(${x},${z}))${probe?`
    local layer=listen(u,id,'OnLayerChange')
    local vertical=listen(u,id,'OnMotionVertEventChange')
    mark('listen',id,layer,vertical)`:''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        local a,b,c=u:GetPositionXYZ()
        mark('frame',id,u:GetCurrentLayer(),u:IsUnitState('Diving'),u:IsUnitState('Surfacing'),
            u:IsUnitState('Moving'),a,b,c,queue(u))${probe?`
        sample(u,id,${parents.length-1})`:''}${issue}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for i=1,2 do
        GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
