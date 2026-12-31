import assert from 'node:assert/strict'
import { injury } from './injury.mjs'

const actors=[
  {id:'urb1201',route:[0,1,2]},
  {id:'xsb1101',route:[0,1]},
  {id:'xsb1201',route:[0,1]},
  {id:'xsb1301',route:[0,1,2,3,4]},
]

export const wreckCases=[false,true].map(probe=>({
  id:'wreck-564-'+(probe?'p':'a'),kind:'wreck',actors,probe,field:'flat',start:20,span:35,stride:3,cap:240,bounded:true,
}))

export function wreck(request) {
  assert.deepEqual(request,wreckCases.find(r=>r.id===request.id))
  const {plan,script}=injury(request,request.probe?{source:wreckProbe,spawn:'bindWreck(row)',update:'resample(t)'}:undefined)
  return {plan:{...plan,id:request.id,kind:'wreck',seed:9821},script}
}

export const wreckProbe=`
local sources={}
local byProp={}
local transfers={}
local function capture(row,e,reason)
    local function pose()
        local count=e:GetBoneCount()
        local x,y,z=e:GetPositionXYZ()
        local q=e:GetOrientation()
        mark('wreck-body',row.id,e:GetEntityId(),reason,count,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs(row.route) do
            if slot<count then
                local a,b,c
                if e==row.unit then a,b,c=row.xyz(e,slot) else a,b,c=e:GetPositionXYZ(slot) end
                local i,j,k=e:GetBoneDirection(slot)
                mark('wreck-point',row.id,e:GetEntityId(),reason,slot,a,b,c,i,j,k)
            else
                mark('unavailable',row.id,reason,slot)
            end
        end
    end
    local ok=pcall(pose)
    if not ok then mark('unavailable',row.id,reason,-1) end
end
local function bindWreck(row)
    sources[row.id]=row
    local function trace(key)
        local f=row.unit[key]
        if not f then return end
        row.unit[key]=function(u,...)
            mark('factory',row.id,key,arg[1] or -1)
            local function result(...)
                local prop=arg[1]
                local id=-1
                if prop and type(prop)~='boolean' and prop.GetEntityId then id=prop:GetEntityId() end
                mark('returned',row.id,key,id)
                return unpack(arg)
            end
            return result(f(u,unpack(arg)))
        end
    end
    trace('CreateWreckage')
    trace('CreateWreckageProp')
end
local copy=TryCopyPose
_G.TryCopyPose=function(u,prop,world,...)
    local row=sources[u:GetEntityId()]
    if not row then return copy(u,prop,world,unpack(arg)) end
    local id=prop:GetEntityId()
    byProp[id]=row
    table.insert(transfers,{owner=row,object=prop,tick=GetGameTick()})
    mark('copy',row.id,id,tostring(world))
    capture(row,u,'before')
    capture(row,prop,'before')
    local accepted=copy(u,prop,world,unpack(arg))
    mark('copied',row.id,id,tostring(accepted))
    capture(row,u,'after')
    capture(row,prop,'after')
    return accepted
end
local emit=CreateEmitterAtBone
_G.CreateEmitterAtBone=function(e,slot,...)
    local row=e and e.GetEntityId and byProp[e:GetEntityId()]
    if row then
        mark('debris',row.id,e:GetEntityId(),type(slot),slot)
        capture(row,e,'emission')
    end
    return emit(e,slot,unpack(arg))
end
local function resample(t)
    for _,pair in ipairs(transfers) do
        local d=t-pair.tick
        if d==1 or d==2 then capture(pair.owner,pair.object,'follow'..d) end
    end
end
`
