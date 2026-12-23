-- These are inert hulls in a scenario's WRECKAGE group. Their physical
-- remains have a much smaller set of properties than a functioning unit.
local Frame = Prototype(moho.entity_methods)
local hulls=import('/lua/Derelicts.lua').Disabled
local DisabledGun=Prototype(moho.weapon_methods)
function DisabledGun:OnCreate()
    self:SetEnabled(false)
end
Derelict=Prototype(moho.entity_methods,moho.unit_methods)
function Derelict:GetWeaponClass()
    return DisabledGun
end

local function component(kind)
    local obj=Frame()
    _c_CreateEntity(obj)
    obj.kind=kind
    return obj
end

function Stage(id,entry,army)
    local cfg=hulls[id]
    if not cfg then return end
    local p,o=entry.Position,entry.Orientation
    local frame=CreateUnitHPR(id,army,p[1],GetTerrainHeight(p[1],p[3]),p[3],o[1],o[2],o[3])
    if id=='uaa0310' then
        -- The carrier has a production queue even on its way to salvage.
        -- Assign its air wing a rendezvous five units ahead at flight height.
        local pos=frame:GetPosition()
        IssueFactoryRallyPoint({frame},{pos[1]+5*math.sin(o[2]),pos[2]+25,pos[3]+5*math.cos(o[2])})
    end
    frame.parts={}
    for _,kind in ipairs(cfg.parts or {}) do
        local part=component(kind)
        part:AttachTo(frame,-1)
        table.insert(frame.parts,part)
    end
    if id=='uab1303' then
        frame.drive={mode=Random(0,2),timing={}}
        for i=1,4 do frame.drive.timing[i]=Random(0,20) end
        frame.foundation={style=Random(1,1),quarterTurn=Random(1,4)}
    end
    return frame,cfg
end

function Release(frame)
    -- This model also has an outer shield indicator. The field is
    -- dismantled after the remaining wrecks have been placed.
    if frame:GetUnitId()=='ual0303' then
        local pos=frame:GetPosition()
        ForkThread(function()
            local rim=component('shield')
            Warp(rim,pos)
            rim:Destroy()
        end)
    end
    for _,part in ipairs(frame.parts) do part:Destroy() end
    frame:Destroy()
end
