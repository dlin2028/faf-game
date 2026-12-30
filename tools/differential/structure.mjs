import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const input=probe=>({id:'structure-457-'+(probe?'p':'a'),kind:'structure',field:'flat',probe})
export const structureCases=[false,true].map(input)
const order=['urb1301','uac1101','uec1501','urc1501','xsc1101']

export function structure(options){
  const {kind,field,probe}=options
  assert.equal(typeof probe,'boolean')
  assert.deepEqual(options,input(probe))
  const read=name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))
  const roster=read('v2/attachments/roster')
  const layouts=Map.groupBy(read('reference/fixtures/T457/controls'),r=>r.id)
  const actors=order.map((id,i)=>{
    const {model,count,scaleBits}=roster.find(r=>r.id===id)
    const labels=layouts.get(id).map((r,n)=>{
      assert(+r.slot===n&&+r.parent===(n?0:-1)&&r.scale===scaleBits)
      assert.match(r.selector,n?/^[A-Za-z][A-Za-z0-9_]*$/:/^-$/)
      return r.selector
    })
    assert.equal(new Set(labels).size,labels.length)
    assert.equal(labels.length,+count-(id==='urb1301'?4:0))
    return {id,x:64+i*32,model,count:+count,scaleBits,labels}
  })
  const plan={kind,field,probe,actors,cap:100,polls:[6,10]}
  return {plan,script:scenario(plan)}
}

function observer({actors,cap}){
  const names=actors.map(({id,labels})=>
    '    '+id+'={'+labels.slice(1).map((s,i)=>s+'='+(i+1)).join(',')+'},')
  return `
local labels={
${names.join('\n')}
}
local current,active
local serial=0
local function pose(u,id,n,role)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,n,role,x,y,z,q[4],q[1],q[2],q[3])
end
local function point(u,id,n,role,s)
    if s<u:GetBoneCount() then
        local x,y,z=u:GetPositionXYZ(s)
        local i,j,k=u:GetBoneDirection(s)
        mark('point',id,s,n,role,x,y,z,i,j,k)
    else mark('missing',id,s,n,role) end
end
local function endpoint(u,key,n,role,selector)
    local id=u:GetEntityId()
    local kind=type(selector)
    local slot=labels[key] and labels[key][selector]
    if kind=='number' and selector>=0 and selector==math.floor(selector) then slot=selector end
    mark('endpoint',id,n,role,key,kind,tostring(selector),slot or '-')
    pose(u,id,n,role)
    point(u,id,n,role,0)
    if slot and slot>0 then point(u,id,n,role,slot) end
    if kind=='string' then
        if u:IsValidBone(selector) then
            local x,y,z=u:GetPositionXYZ(selector)
            mark('named',id,n,role,x,y,z)
        else mark('named',id,n,role,'-','-','-') end
    end
end
local function identify(u)
    if not u then return end
    local ok,id=pcall(function() return u:GetUnitId() end)
    return ok and id or current
end
local function hook(name,beam)
    local original=_G[name]
    if not original then return false end
    _G[name]=function(...)
        if active and GetGameTick()<${cap-1} then
            local owner,first,other,last,army,effect=unpack(arg)
            local key=identify(owner)
            if labels[key] then
                if not beam then army,effect=other,last end
                serial=serial+1
                local n=serial
                mark('dispatch',owner:GetEntityId(),n,key,name,army,tostring(effect))
                endpoint(owner,key,n,'source',first)
                if beam then endpoint(other,identify(other) or '-',n,'destination',last) end
            end
        end
        return original(unpack(arg))
    end
    return true
end
local attached=hook('CreateAttachedEmitter',false)
local bone=hook('CreateEmitterAtBone',false)
local beam=hook('AttachBeamEntityToEntity',true)
local function poll(row,role)
    local u=row.unit
    local id=u:GetEntityId()
    pose(u,id,0,role)
    for s=0,row.last do point(u,id,0,role,s) end
end
`
}

function scenario(plan){
  const {probe,actors,cap,polls}=plan
  const rows=actors.map(({id,x,labels})=>
    `        {key='${id}',x=${x}${probe?',last='+(labels.length-1):''}},`)
  return `local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
${probe?observer(plan):''}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function run()
    WaitTicks(5)
    local rows={
${rows.join('\n')}
    }${probe?`
    active=true
    mark('hooks',attached,bone,beam)`:''}
    for _,row in ipairs(rows) do
        mark('place',row.key,1,row.x,16,80,0,0,0,1)${probe?'\n        current=row.key':''}
        local u=CreateUnit(row.key,1,row.x,16,80,0,0,0,1,'Land')
        mark('spawn',u:GetEntityId(),u:GetUnitId(),u:GetCurrentLayer(),u:GetHealth())${probe?`
        current=nil
        row.unit=u
        mark('layout',u:GetEntityId(),u:GetBoneCount(),u:IsValidBone('Floatation'))
        poll(row,'return')`:''}
    end
    while GetGameTick()<${cap-1} do${probe?`
        if ${polls.map(t=>'GetGameTick()=='+t).join(' or ')} then
            for _,row in ipairs(rows) do poll(row,'poll') end
        end`:''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
