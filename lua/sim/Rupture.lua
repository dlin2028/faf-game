-- Physical response of a failed command reactor. The headless engine
-- simulates all these bodies, including those unable to inflict damage.
local function wait(tick)
    while GetGameTick()<tick do coroutine.yield(1) end
end

local function spawn(parent,kind,x,y,z,dx,dy,dz)
    return parent:CreateProjectile('/signals/'..kind..'_proj.bp',x,y,z,dx,dy,dz)
end

local function pulse(center)
    -- Each ring starts at the positive Z axis, then rotates towards +X.
    for index=0,11 do
        local a=index*math.pi/6
        local x,z=math.sin(a),math.cos(a)
        local p=spawn(center,'pulse',8*x,1.5,8*z,x,0,z)
        p:SetVelocity(5)
        p:SetAcceleration(-0.5)
    end
end

local function swell(center,results)
    for index=0,31 do
        local a=index*math.pi/16
        local x,z=math.sin(a),math.cos(a)
        local p=spawn(center,'front',8*x,2.5,8*z,x,0,z)
        p:SetVelocity(7)
        table.insert(results.front,p)
    end
    -- The tangent must have unit length before fixed-point conversion.
    for index=0,9 do
        local a=index*math.pi/5
        local x,z=math.sin(a),math.cos(a)
        local p=spawn(center,'curl',10*x,-5,10*z,10*x,0,10*z)
        p:SetVelocity(1)
        table.insert(results.curl,{body=p,turn=OrientFromDir({-z,0,x})})
    end
end

local function eject(center,jets)
    local sector=math.pi/4
    local angle=Random()*sector
    for i=1,8 do
        local x=math.sin(angle+sector*1.5*(Random()-0.5))
        local y=0.2+0.8*Random()
        local z=math.cos(angle+sector*1.5*(Random()-0.5))
        local speed=3.4+y*(2+3*Random())
        local p=spawn(center,'jet',0,0,0,x,y,z)
        p:SetVelocity(speed)
        table.insert(jets,p)
        angle=angle+sector
    end
end

local function disperse(center)
    for i=0,7 do
        local angle=(i-0.5)*math.pi/4
        local variance=3*math.pi/16
        Random() -- Observed draw before the two horizontal offsets.
        local x=2*math.sin(angle+variance*Random())
        local z=2*math.cos(angle+variance*Random())
        local speed=3+6*Random()
        local p=spawn(center,'drift',x,2+Random(),z,x,0,z)
        p:SetVelocity(x*speed,0,z*speed)
    end
end

local function expand(center,origin,slug,vent)
    local rings={front={},curl={},jets={}}
    swell(center,rings)
    eject(center,rings.jets)
    for t=5,6 do
        wait(origin+t)
        if t==5 then Random() end -- One draw before the first pressure wave.
        DamageRing(center,center:GetPosition(),0.1,45,1,'Force',true)
    end
    wait(origin+10)
    for _,item in ipairs(rings.curl) do
        local p=item.body
        p:SetVelocityAlign(false)
        p:SetOrientation(item.turn,true)
        p:SetVelocity(0,3,0)
        p:SetBallisticAcceleration(-0.05)
    end
    wait(origin+30)
    for _,p in ipairs(rings.front) do p:SetAcceleration(-0.45) end
    for _,p in ipairs(rings.jets) do
        p:SetVelocity(2)
        p:SetBallisticAcceleration(-0.15)
    end
    wait(origin+40)
    slug:SetVelocity(0,3,0)
    slug:SetBallisticAcceleration(-0.5)
    vent:SetVelocity(0,3,0)
    wait(origin+94)
    disperse(center)
end

local Burst=Prototype(moho.entity_methods)
local function shatter(debris,cfg,point)
    import('/lua/sim/Breakup.lua').Scatter(debris,cfg,point,true)
    debris:Destroy()
end

local function dismantle(unit)
    local origin=GetGameTick()
    local delay=math.max(1,math.floor(Random()*5)-1)
    wait(origin+delay)
    if unit:BeenDestroyed() then return end
    local debris=Burst()
    _c_CreateEntity(debris)
    Warp(debris,unit:GetPosition())
    local cfg=unit:GetBlueprint()
    local function point()
        return (Random()-0.5)*cfg.SizeX, Random()*cfg.SizeY, (Random()-0.5)*cfg.SizeZ
    end
    ForkThread(shatter,debris,cfg,point)
    wait(origin+delay+19)
    if not unit:BeenDestroyed() then unit:Destroy() end
end

-- The controller exists at the instant of death. Area damage runs at
-- the next scheduling point. With simultaneous deaths each inner pulse
-- needs to start before the outer waves and debris take their entity IDs.
local function ignite(unit,center)
    local t=GetGameTick()
    local pos=unit:GetPosition()
    DamageArea(unit,pos,30,45000,'Deathnuke',true,true)
    DamageArea(unit,pos,40,5000,'Deathnuke',true,true)
    wait(t+1)
    local slug=spawn(center,'slug',0,-5,0,0,0,1)
    local vent=spawn(center,'vent',0,1,0,0,0,1)
    slug:SetVelocity(0,0.25,0)
    pulse(center)
    ForkThread(expand,center,t,slug,vent)
end

function Start(unit)
    local center=spawn(unit,'core',0,0,0)
    center:SetCollision(false)
    ForkThread(ignite,unit,center)
    ForkThread(dismantle,unit)
end
