-- Keep the disabled hull during the short collapse interval. Its wreck is
-- neutral, so either side may recycle what survives the blast.
local Flash = Prototype(moho.entity_methods)

function Scatter(wreck, cfg, point, reactor)
    wreck.hotspots = wreck.hotspots or {}
    for i=2,3 do
        wreck.hotspots[i] = {point()}
    end
    -- Inferred from the changes in fragment count across hull widths.
    local count
    if reactor then
        count = math.floor(2.665+1.665*Random())
    else
        count = math.floor(cfg.SizeX*(3.332+1.332*Random()))
    end
    for i=1,count do
        local port,h,z = point()
        local dx,dy,dz = point()
        -- The exit lies on the diagonal x=y. Scale the launch vector
        -- before the engine quantizes and normalizes it in fixed point.
        local chip = wreck:CreateProjectile('/signals/chip_proj.bp',
            h,h,z,10*dx,10*(dy+0.45),10*dz)
        chip.port = port
    end
end

local function leaveMetal(unit, amount)
    -- The flash and the permanent wreck have distinct entity IDs.
    local flash = Flash()
    _c_CreateEntity(flash)
    Warp(flash,unit:GetPosition())
    local p = flash:GetPosition()
    flash:Destroy()
    local metal = CreatePropHPR('/salvage/hull_prop.bp',p[1],p[2],p[3],0,0,0)
    metal:SetOrientation(unit:GetOrientation(),true)
    local strength = unit:GetMaxHealth()
    metal:SetMaxHealth(strength)
    metal:SetHealth(nil,strength*0.9)
    metal.MaxMassReclaim=amount
    -- The first flash is part of the collapse. Simultaneous wrecks both
    -- start before either schedules the remaining bursts and fragments.
    local cfg = unit:GetBlueprint()
    local function point()
        return (Random()-0.5)*cfg.SizeX, Random()*cfg.SizeY, (Random()-0.5)*cfg.SizeZ
    end
    metal.hotspots = {{point()}}
    ForkThread(Scatter,metal,cfg,point)
end

function Start(unit, overkill)
    local mass = unit:GetBlueprint().Economy.BuildCostMass or 0
    local remaining = unit:GetFractionComplete()*math.max(0,1-(overkill or 0))
    ForkThread(function()
        local due = GetGameTick()+math.max(1,math.floor(Random()*5)-1)
        while GetGameTick()<due do coroutine.yield(1) end
        if unit:BeenDestroyed() then return end
        if mass>0 and remaining>0 then leaveMetal(unit,0.9*mass*remaining) end
        coroutine.yield(1)
        if not unit:BeenDestroyed() then
            unit:Mark(false)
            unit:Destroy()
        end
    end)
end
