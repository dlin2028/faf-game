import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const data=name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))
const eligible=data('reference/fixtures/T306/capabilities')
  .filter(row=>row.commands.split(',').includes('RULEUCC_Ferry'))
const pilots=['ura0104','uea0203']
const choices=eligible.map(r=>r.id)
assert.equal(new Set(choices).size,10)
for(const r of eligible){
  assert(r.abilities.split(',').includes('RULEUCC_Ferry'))
  assert.deepEqual([r.motion,r.load,r.unload],['RULEUMT_Air','1','1'])
}
const pair=carrier=>[false,true].map(probe=>({
  id:'ferry-445-'+carrier+'-'+(probe?'p':'a'),kind:'ferry',field:'flat',seed:445,carrier,probe
}))
export const ferryFamilies={
  ferryPilot:pilots.flatMap(pair),
  ferryRoster:choices.filter(id=>!pilots.includes(id)).flatMap(pair)
}

let controls, seats, roster
function routes(id) {
  roster??=new Map(data('v2/attachments/roster').map(r=>[r.id,r.model]))
  controls??=Map.groupBy(data('v2/attachments/controls'),r=>r.key)
  seats??=Map.groupBy(data('reference/fixtures/T267/seats'),r=>r.model)
  const points=controls.get(id)
  const paths=seats.get(roster.get(id)).map(({selector,slot,route})=>{
    assert.match(selector,/^[a-zA-Z0-9_]+$/)
    const chain=route.split(',').map(Number)
    assert.equal(chain.at(-1),+slot)
    for(const [i,n] of chain.entries()){
      assert.deepEqual([+points[n].slot,+points[n].parent],[n,i?chain[i-1]:-1])
    }
    return {selector,chain}
  })
  assert(paths.length&&new Set(paths.map(p=>p.selector)).size===paths.length)
  return paths
}

export function ferry(options){
  const {id,carrier,probe}=options
  assert(choices.includes(carrier)&&typeof probe==='boolean')
  assert.deepEqual(options,pair(carrier)[+probe])
  const plan={id,kind:'ferry',field:'flat',seed:445,carrier,probe,rider:'uel0101',
    routes:routes(carrier),load:10,dispatch:100,destination:[160,16,96],clear:550,cap:600}
  return {plan,script:scenario(plan)}
}

function observer(routes){
  const list=routes.map(({selector,chain})=>"['"+selector+"']={"+chain.join(',')+"}").join(',\n        ')
  return `
    local routes={
        ${list}
    }
    local function body(u)
        local a,b,c=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('body',u:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3])
    end
    local function sample()
        body(plane)
        body(rider)
        for _,n in ipairs(routes[occupied] or {}) do
            local x,y,z=plane:GetPositionXYZ(n)
            local a,b,c=plane:GetBoneDirection(n)
            mark('socket',plane:GetEntityId(),occupied,n,x,y,z,a,b,c)
        end
    end`
}

function scenario({carrier,rider,probe,routes,load,dispatch,destination,clear,cap}){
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
local function issue(action,units,to)
    if not action then return 'missing' end
    local ok,result=pcall(function()
        if to then return action(units,to) end
        return action(units)
    end)
    if not ok then return 'failed' end
    if result==false then return 'rejected' end
    return 'issued'
end
local function run()
    WaitTicks(5)
    local plane=CreateUnit('${carrier}',1,112,25,80,0,0,0,1,'Air')
    plane:SetFireState('1')
    local rider=CreateUnit('${rider}',1,112,16,84,0,0,0,1,'Land')
    rider:SetFireState('1')
    local owner,id=plane:GetEntityId(),rider:GetEntityId()
    mark('spawn',owner,plane:GetUnitId(),112,25,80)
    mark('spawn',id,rider:GetUnitId(),112,16,84)
    local occupied=false
    plane:AddOnTransportAttachCallback(function(u,seat,target)
        occupied=seat
        mark('attach',target:GetEntityId(),seat,u:GetEntityId())
    end)
    plane:AddOnTransportDetachCallback(function(u,seat,target)
        mark('detach',target:GetEntityId(),seat,u:GetEntityId())
        occupied=false
    end)${probe?observer(routes):''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        local x,y,z=plane:GetPositionXYZ()
        local a,b,c=rider:GetPositionXYZ()
        local list=plane:GetCommandQueue()
        local cargo=plane:GetCargo()
        local parent=rider:GetParent()
        local member=false
        for _,u in ipairs(cargo) do
            if u:GetEntityId()==id then member=true end
        end
        local attached=rider:IsUnitState('Attached')
        local parentId=parent and parent:GetEntityId() or -1
        mark('frame',owner,x,y,z,table.getn(list),list[1] and list[1].commandType or -1,
            table.getn(cargo),member,parentId,attached,rider:GetCurrentLayer(),a,b,c)${probe?`
        if occupied and attached and member and parentId==owner then sample() end`:''}
        if t==${load} then
            mark('order',id,'load',issue(IssueTransportLoad,{rider},plane))
        elseif t==${dispatch} then
            mark('order',owner,'ferry',issue(IssueFerry,{plane},{${destination.join(',')}}))
        elseif t==${clear} then
            mark('order',owner,'clear',issue(IssueClearCommands,{plane}))
        end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for n=1,2 do
        local commander=GetArmyBrain(n):GetListOfUnits(categories.COMMAND,false,true)[1]
        commander:SetFireState('1')
    end
    ForkThread(run)
end
`
}
