-- Remains measured by GetReclaimCosts and GetCollisionExtents.
-- Mass denotes build cost. The recovered amount is 90 percent of it.
Disabled = {}
local hulls=Disabled
local function hull(id,hp,mass,x,y,z,dy,dz,parts)
    hulls[id]={hp=hp,mass=mass,x=x,y=y,z=z,dy=dy,dz=dz,parts=parts}
end

hull('uel0202',1500,198,0.9,0.6,1.2)
hull('uel0303',1200,480,0.9,1.2,0.9,0,0,{'shield'})
hull('ual0303',4600,840,1,1.5,1.2,0,0,{'shield'})
hull('xal0203',1050,220,0.9,0.5,1.2)
hull('url0202',1150,198,0.9,0.5,1.2,0,-0.075,{'port','starboard'})
hull('url0303',3100,480,0.9,1.2,0.9,0,0,{'mount'})
hull('uel0309',1500,490,0.85,0.9,0.9,-0.25,-0.1)
hull('uea0104',2500,150,2,2,7,-1)
hull('uea0107',500,80,1.4,1.8,4.5,-0.7)
hull('uea0203',1100,240,1,0.5,1,0,0.3)
hull('uea0302',1150,195,0.8,0.25,1.8,0.07)
hull('uaa0310',48000,45000,21,3,21,-1.5,0,{'mount'})
hull('urs0201',6050,2250,1.5,1.3,5.4,-0.29,0,{'mast'})
hull('uab1303',6000,3000,1.75,1.75,1.75,-0.25,0,{'converter'})

-- Vessels with no reclaimable remains on the surveyed shorelines.
local function vessel(id,hp,mass,x,y,z,dy,dz,parts)
    hull(id,hp,mass,x,y,z,dy,dz,parts)
    hulls[id].removed=true
end
vessel('uas0102',750,120,0.65,0.65,1.65,-0.25,0.1)
vessel('uas0103',1800,270,0.6,1.1,4.3,-0.375)
vessel('uas0201',7500,2250,1.5,1.3,5.4,-0.375)
vessel('uas0202',3250,2000,1.6,1.5,5.7,-0.4)
vessel('ues0103',2120,260,0.6,1.1,4.3,-0.4,0,{'mast'})
vessel('ues0201',7200,2250,1.5,1.3,5.4,-0.375)
vessel('ues0202',2500,2000,1.6,1.5,6.2,-0.375)
vessel('urs0103',1900,250,0.6,1.1,4.3,-0.375)
hulls.uab1303.pad=1
hulls.uaa0310.large=true

-- Idle mounts persist in the simulation's weapon list even after the
-- abandoned vehicle is stripped. These are never installed on live units.
local slots={
    uel0202=1,uel0303=1,ual0303=1,xal0203=1,url0202=1,url0303=3,
    uea0104=4,uea0203=1,uaa0310=9,urs0201=4,
    uas0102=1,uas0103=3,uas0201=4,uas0202=4,
    ues0103=2,ues0201=5,ues0202=4,urs0103=2,
}

function RegisterDerelicts()
    local ids={}
    for id in pairs(hulls) do table.insert(ids,id) end
    table.sort(ids)
    for _,id in ipairs(ids) do
        local cfg=hulls[id]
        local mounts={}
        for i=1,slots[id] or 0 do mounts[i]={Label='Inert'..i} end
        RegisterUnitBlueprint {
            BlueprintId=id, ScriptModule='/lua/sim/SalvageSites.lua',ScriptClass='Derelict',
            Categories={'SALVAGEONLY'}, Defense={MaxHealth=cfg.hp},
            Economy={BuildCostMass=cfg.mass}, Weapon=mounts,
            SizeX=cfg.x, SizeY=cfg.y, SizeZ=cfg.z,
            Physics={MotionType='RULEUMT_None'},
        }
    end
end
