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

function Wreck(unit,bp,fraction)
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
    -- Overkill reduces both the available mass and the time per unit
    -- of remaining mass. Apply the loss to the yield before multiplying.
    hull.salvage=bp.Economy.BuildCostMass*(fraction*.9)
    hull.remaining=fraction
    hull.plume={phase=Random(),duration=100+900*Random(),scale=.25+.75*Random()}
    return hull
end

function BreakUp(unit,bp,excess)
    -- The death thread and the scatter thread run in separate scheduler passes.
    local delay=.5*Random()
    coroutine.yield(math.max(2,math.floor(delay*10)))
    if unit:BeenDestroyed() then return end
    -- All hulls schedule a death delay, including those caught in the
    -- final blast. Only light vehicles currently model physical debris.
    if not EntityCategoryContains(categories.MOBILE-categories.COMMAND,unit) then
        unit:Destroy()
        return
    end
    if excess<1 then
        Wreck(unit,bp,1-excess)
    end
    -- Keep the destruction in the original thread. When another hull
    -- breaks on the next tick this preserves entity insertion order.
    ForkThread(scatter,unit,bp)
    coroutine.yield(2)
    unit:Destroy()
end
