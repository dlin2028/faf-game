-- A destroyed light vehicle leaves a stationary hull. Its fragment launcher is
-- a separate entity so the pieces can hit the departing chassis.
local entity={__index=moho.entity_methods}

local function scatter(unit,bp)
    local emitter=_c_CreateEntity(setmetatable({},entity), {Owner=unit})
    Warp(emitter,unit:GetPosition())
    -- Sample the burst before the fragment count. These particle parameters
    -- share the simulation's random stream even on a headless server.
    unit.burst={
        radius=6+4*Random(), height=10.5+4*Random(), heading=2*math.pi*Random(),
        phase=Random(), sparks=200+150*Random(), smoke=300+300*Random(),
    }
    -- Fragment density depends on chassis width. Keep the fractional
    -- contribution until the end. For example, a 0.7-wide tank needs
    -- a draw above roughly 0.716 for the third piece.
    local count=1+math.floor(1.665*bp.SizeX*(1+Random()))
    local ex,ey,ez=bp.SizeX*10,bp.SizeY*10,bp.SizeZ*10
    for i=1,count do
        local x=Random()*bp.SizeX-bp.SizeX/2
        local y=Random()*bp.SizeY
        local z=Random()*bp.SizeZ-bp.SizeZ/2
        local dx,dy,dz=Random()*ex-ex/2,Random()*ey+4.5,Random()*ez-ez/2
        -- The compatibility launch convention samples all three offsets,
        -- then uses the vertical draw for both the lateral and vertical axes.
        local piece=emitter:CreateProjectile(Shard,y,y,z,dx,dy,dz)
        piece.drift=x
        piece:SetMaxHealth(1)
        piece:SetHealth(unit,1)
    end
    emitter:Destroy()
end

function Wreck(unit,bp,excess)
    local p=unit:GetPosition()
    local hull=CreateProp({p[1],GetTerrainHeight(p[1],p[3]),p[3]},Hulk)
    hull:SetScale(bp.Display.UniformScale or 1)
    hull:SetOrientation(unit:GetOrientation(),true)
    hull:SetCollisionShape('Box',0,bp.CollisionOffsetY or 0,bp.CollisionOffsetZ or 0,
                           bp.SizeX/2,bp.SizeY/2,bp.SizeZ/2)
    local hp=bp.Defense.MaxHealth
    hull:SetMaxHealth(hp)
    hull:SetHealth(unit,hp*.9)
    hull.source=bp.BlueprintId
    -- The simulation rounds each step to a float. Deduct the destroyed
    -- mass before scaling the remainder by construction progress.
    local potential=bp.Economy.BuildCostMass*.9
    hull.potential=potential
    hull.salvage=(potential-potential*excess)*unit:GetFractionComplete()
    hull.remaining=1-excess
    -- The factory wreck has two emitters. Choose both before sampling
    -- their lifetimes and sizes, in that order.
    local count=EntityCategoryContains(categories.FACTORY,unit) and 2 or 1
    hull.plumes={}
    for i=1,count do hull.plumes[i]={phase=Random()} end
    for i=1,count do hull.plumes[i].duration=100+900*Random() end
    for i=1,count do hull.plumes[i].scale=.25+.75*Random() end
    return hull
end

-- A large structure crumples in stages. Each explosion draws a location
-- and schedules the next burst while projectiles continue to fly.
local function collapse(unit,bp)
    local count=1+math.floor(bp.SizeX*.333*(2+math.floor(4*Random())))
    local blasts={}
    unit.collapse=blasts
    for i=1,count do
        if unit:BeenDestroyed() then return end
        blasts[i]={
            dx=1.2*bp.SizeX*(Random()-.5),
            dy=1.2*bp.SizeY*Random(),
            dz=1.2*bp.SizeZ*(Random()-.5),
        }
        coroutine.yield(math.floor((.2+.5*Random())*10))
    end
    coroutine.yield(5)
end

-- A Skipper sheds debris on impact and again when its fall completes.
-- Completions run in reverse order when several land on the same tick.
local falling={}
local function fall(unit,bp,excess)
    unit:SetCollisionShape('None')
    unit.fall={side=Random(1,20),rate=Random(7,12)*.1}
    local frames=math.floor(8.4/unit.fall.rate+.5)
    local tick=GetGameTick()+frames
    local queue=falling[tick]
    if not queue then
        queue={}
        falling[tick]=queue
        ForkThread(function()
            coroutine.yield(frames+1)
            falling[tick]=nil
            if not queue[2] then return queue[1]() end
            for i=table.getn(queue),1,-1 do ForkThread(queue[i]) end
        end)
    end
    table.insert(queue,function()
        if unit:BeenDestroyed() then return end
        if excess<1 then Wreck(unit,bp,excess) end
        ForkThread(scatter,unit,bp)
        coroutine.yield(2)
        unit:Destroy()
    end)
end

function BreakUp(unit,bp,excess)
    if bp.BlueprintId=='uel0106' then fall(unit,bp,excess) end
    local delay=.5*Random()
    -- A generator's blast follows the killing blow by two ticks. It
    -- can ignite its neighbors before the randomly delayed wreck.
    local wait=math.max(2,math.floor(delay*10))
    if EntityCategoryContains(categories.ENERGYPRODUCTION,unit) and excess<1 then
        coroutine.yield(2)
        if unit:BeenDestroyed() then return end
        DamageArea(unit,unit:GetPosition(),2,250,'Normal',true,false)
        if wait>2 then coroutine.yield(wait-1) end
    else
        coroutine.yield(wait)
    end
    if unit:BeenDestroyed() then return end
    local structure=EntityCategoryContains(categories.STRUCTURE,unit)
    -- A factory begins collapsing even if its unfinished scaffold will
    -- decay before the second explosion.
    if structure and (excess<1 or EntityCategoryContains(categories.FACTORY+categories.DEFENSE,unit)) then
        if EntityCategoryContains(categories.FACTORY,unit) then
            collapse(unit,bp)
            if unit:BeenDestroyed() then return end
        elseif not EntityCategoryContains(categories.MASSEXTRACTION+categories.ENERGYPRODUCTION+categories.DEFENSE,unit) then
            unit:Destroy()
            return
        end
    elseif not EntityCategoryContains(categories.MOBILE-categories.COMMAND,unit) then
        unit:Destroy()
        return
    end
    if unit.fall then
        ForkThread(scatter,unit,bp)
        return
    end
    if excess<1 or (excess==1 and EntityCategoryContains(categories.DEFENSE,unit)) then
        Wreck(unit,bp,excess)
    end
    -- Schedule the fragment burst after deaths caused by the blast.
    ForkThread(scatter,unit,bp)
    coroutine.yield(2)
    unit:Destroy()
end
