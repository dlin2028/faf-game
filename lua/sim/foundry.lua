-- Factory connections and the moving assembly fixtures are simulation entities.
local entity = {__index=moho.entity_methods}

-- Four connector locations divide each eight-cell edge of a factory.
local function tap(axis,span,offset)
    local cell=span*.25
    return axis-span*.5 + cell*((offset+3)*.5) + cell*.5
end

local function connector(x,z,owner)
    local point = {x,GetSurfaceHeight(x,z)+.05,z}
    local node = _c_CreateEntity(setmetatable({},entity), {Owner=owner})
    Warp(node,point)
    return {point=point,node=node}
end

-- A change in adjacency also returns any unused grant to an idle
-- factory. Radar maintenance is updated separately.
local function reprice(station)
    if station.underway then
        station:PriceBuild(station.underway)
    elseif not EntityCategoryContains(categories.RADAR,station) then
        station:SetConsumptionActive(false)
    end
end

local function conduit(factory, supply)
    local p = factory:GetPosition()
    local g = supply:GetPosition()
    local bp, other = factory:GetBlueprint(),supply:GetBlueprint()
    local x,z = g[1]-p[1],g[3]-p[3]
    -- A generator centered on a corner has no edge tap.
    local vertical=math.abs(z)==5 and math.abs(x)<4
    local a,b
    local radar=EntityCategoryContains(categories.RADAR,factory)
    if radar then
        if math.abs(x)+math.abs(z)~=2 or x*z~=0 or not EntityCategoryContains(categories.ENERGYPRODUCTION,supply) then return end
        a=connector(p[1]+x*bp.SizeX*.25,p[3]+z*bp.SizeZ*.25)
        b=connector(g[1]-x*other.SizeX*.25,g[3]-z*other.SizeZ*.25)
    elseif vertical then
        local side=z>0 and .5 or -.5
        a=connector(tap(p[1],bp.SizeX,x),p[3]+side*bp.SizeZ)
        b=connector(g[1],g[3]-side*other.SizeZ)
    elseif math.abs(x)==5 and math.abs(z)<4 then
        local side=x>0 and .5 or -.5
        -- A straight feed into the hangar has two possible doglegs.
        -- Offsetting the endpoints keeps both middle joints distinct.
        local offset=0
        if z==0 and bp.BlueprintId=='ueb0102' then offset=Random()<.5 and .12248 or -.12248 end
        a=connector(p[1]+side*bp.SizeX,tap(p[3],bp.SizeZ,z)-offset)
        b=connector(g[1]-side*other.SizeX,g[3]+offset)
    else
        return
    end
    if EntityCategoryContains(categories.MASSEXTRACTION,supply) then
        factory.mines=(factory.mines or 0)+1
    else
        factory.feeds=(factory.feeds or 0)+1
    end
    -- Apply the new adjacency rate to the chassis already on the rail.
    reprice(factory)
    local u,v=a.point,b.point
    local path={}
    local function place(px,pz)
        table.insert(path,connector(px,pz,factory))
    end
    if bp.BlueprintId=='ueb0101' or bp.BlueprintId=='ueb0102' or bp.BlueprintId=='ueb3101' then
        if vertical then
            local mid=.5*(u[3]+v[3])
            place(u[1],mid)
            place(v[1],mid)
        else
            local mid=.5*(u[1]+v[1])
            place(mid,u[3])
            place(mid,v[3])
        end
    else
        a.node.style=math.floor(3*Random())+1
        local sign=Random()<.5 and 1 or -1
        local dx,dz=v[1]-u[1],v[3]-u[3]
        for i=1,3 do
            local offset=(i==2 and .39 or .27)*sign
            place(u[1]+dx*(i*.25) - (dz*.35)*offset,
                  u[3]+dz*(i*.25) + (dx*.35+(p[2]-g[2]))*offset)
        end
    end
    supply.branches=supply.branches or {}
    local link={station=factory,a.node}
    for _,joint in ipairs(path) do table.insert(link,joint.node) end
    table.insert(link,b.node)
    table.insert(supply.branches,link)
    for _,joint in ipairs(link) do table.insert(factory.grid,joint) end
    -- Face the preceding joint along each line segment.
    local prev=b.point
    for i=table.getn(path),1,-1 do
        local point=path[i].point
        local x,y,z=point[1]-prev[1],point[2]-prev[2],point[3]-prev[3]
        local inv=1/math.max(.00001,math.sqrt(x*x+y*y+z*z))
        local facing=OrientFromDir({x*inv,y*inv,z*inv})
        path[i].node:SetOrientation(facing,true)
        prev=point
    end
end

function Feed(site)
    for _,station in ipairs(site:GetAIBrain():GetListOfUnits(categories.FACTORY,false)) do
        if station.grid then conduit(station,site) end
    end
end

-- The supply and the receiver each create a set of joints. Charge the
-- radar only once per adjacent generator.
function PowerSensor(site)
    site.grid={}
    site:SetConsumptionActive(true)
    local count=0
    for _,supply in ipairs(site:GetAIBrain():GetListOfUnits(categories.ENERGYPRODUCTION,false)) do
        if supply:GetFractionComplete()==1 then
            local prior=site.feeds or 0
            conduit(site,supply)
            if (site.feeds or 0)>prior then
                conduit(site,supply)
                count=count+1
            end
        end
    end
    site:SetConsumptionPerSecondEnergy(site:GetBlueprint().Economy.MaintenanceConsumptionPerSecondEnergy*(1-count/16))
end

function Connect(site)
    site.grid={}
    local supplies=site:GetAIBrain():GetListOfUnits(categories.ENERGYPRODUCTION+categories.MASSEXTRACTION,false)
    for _, source in ipairs(supplies) do
        if source:GetFractionComplete()==1 then conduit(site,source) end
    end
end

-- Welding on a moving chassis uses local coordinates. Each fabrication
-- cycle picks its own cadence, then chooses a new point on each pass.
local function weld(site)
    local bp=site:GetBlueprint()
    local point=_c_CreateEntity(setmetatable({},entity), {})
    site.welder=point
    local cadence=math.floor(3+12*Random())
    while site.welder and not site.aborted and not site:BeenDestroyed() do
        local p=site:GetPosition()
        local yaw=site:GetHeading()
        local dx=Random()*bp.SizeX-bp.SizeX/2
        local y=Random()*bp.SizeY+(bp.CollisionOffsetY or 0)
        local dz=Random()*bp.SizeZ-bp.SizeZ/2
        local c,s=math.cos(yaw),math.sin(yaw)
        Warp(point,{p[1]+(c*dx-s*dz),p[2]+y,p[3]+(s*dx-c*dz)})
        coroutine.yield(cadence)
    end
end

-- Start welding after the first production tick's other jobs.
local function startWeld(site)
    coroutine.yield(1)
    if not site:BeenDestroyed() then ForkThread(weld,site) end
end

local function rail(site)
    if EntityCategoryContains(categories.INDIRECTFIRE,site) then return 'Battery' end
    if EntityCategoryContains(categories.BOT,site) then return 'Cradle' end
    if EntityCategoryContains(categories.DIRECTFIRE,site) then return 'Track' end
    return EntityCategoryContains(categories.SCOUT,site) and 'Scout' or 'Rail'
end

local function lightRail(site,station)
    local p=station:GetPosition(rail(site))
    local light=site:CreateProjectile(Foundation,0,0,0)
    site.railLight=light
    light:SetCollision(false)
    light:SetMaxHealth(1)
    light:SetHealth(site,1)
    Warp(light,{p[1],p[2]-site:GetBlueprint().SizeY*.5-.05,p[3]})
    -- Mass shortages slow progress. Keep pulsing until the hull reaches
    -- four fifths of its build, then allow a final interval to fade.
    coroutine.yield(2)
    while not site:BeenDestroyed() and site:GetFractionComplete()<.8 do
        coroutine.yield(5)
    end
    coroutine.yield(5)
    if not light:BeenDestroyed() then light:Destroy() end
    site.railLight=nil
end

function Dock(site,station)
    station.product=site
    site:AttachBoneTo(-1,station,rail(site))
    -- Install the tooling after the current round of build callbacks.
    -- Other jobs can create entities and sample the simulation RNG first.
    local id=station:GetBlueprint().BlueprintId
    local effect=(id==Commanders[1].land or id==Commanders[1].air) and startWeld or lightRail
    ForkThread(function() ForkThread(effect,site,station) end)
end

function Release(site)
    if site.welder then
        site.welder:Destroy()
        site.welder=nil
    end
    site:DetachFrom(true)
end

local expansion=import('/lua/sim/expansion.lua')

local function staff(station, spec)
    expansion.Survey(station:GetAIBrain())
    coroutine.yield(1)
    if station:BeenDestroyed() then return end
    local brain=station:GetAIBrain()
    local n=brain:GetCurrentUnits(categories.ENGINEER-categories.COMMAND)
    local land=station:GetBlueprint().BlueprintId==spec.land
    -- The first land line always staffs the base. Once three engineers
    -- are active, defer extra air-factory staff during mass starvation.
    local funded=brain:GetEconomyIncome('MASS')>=brain:GetEconomyRequested('MASS')
    -- An air line waits for a worker already in training. Recheck
    -- at the factory's 19-tick polling interval, independent of rally.
    if not land and expansion.TrainingEngineer(brain) then
        ForkThread(function()
            repeat
                coroutine.yield(20)
                if station:BeenDestroyed() then return end
            until not expansion.TrainingEngineer(brain)
            if brain:GetCurrentUnits(categories.ENGINEER-categories.COMMAND)<3 then
                local jobs={spec.engineer}
                IssueBuildFactory({station},jobs[Random(1,table.getn(jobs))],1)
            end
        end)
    elseif land or n<3 or funded or (n==3 and ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy') then
        local tank=brain.hostile and brain:GetCurrentUnits(categories.SCOUT)>0
        local product=spec.engineer
        if land and (n>=3 or expansion.TrainingEngineer(brain)) then
            product=n>=3 and tank and spec.tank or spec.scout
            local armor=brain:GetListOfUnits(categories.DIRECTFIRE*categories.MOBILE,false)
            if spec==Commanders[2] and table.getn(armor)>=5 then product='ual0106' end
        end
        local jobs={product}
        IssueBuildFactory({station},jobs[Random(1,table.getn(jobs))],1)
    end
    coroutine.yield(9)
    if station:BeenDestroyed() then return end
    IssueClearFactoryCommands({station})
    IssueFactoryRallyPoint({station},station:GetPosition())
end

function Commission(station)
    ForkThread(Connect,station)
    local army=ScenarioInfo.ArmySetup[station:GetAIBrain().Name]
    local spec=Commanders[army.Faction]
    -- A captured foreign yard does not accept the new owner's roster.
    local id=station:GetBlueprint().BlueprintId
    if not army.Human and (id==spec.land or id==spec.air) then
        ForkThread(staff,station,spec)
    end
end

Assist=expansion.Assist

function Launch(unit,factory)
    local id=factory:GetBlueprint().BlueprintId
    local offset=id==Commanders[2].land
    local p=factory:GetPosition()
    local z=p[3]+(offset and .35 or 0)
    local reach=offset and 2.75 or 3
    expansion.Deploy(unit,factory)
    if id==Commanders[1].air then return IssueMove({unit},{p[1],p[2],p[3]+3}) end
    return IssueMove({unit},{p[1]+reach,p[2],z})
end

function Disconnect(site)
    for _,branch in ipairs(site.branches) do
        for _,node in ipairs(branch) do
            if not node:BeenDestroyed() then node:Destroy() end
        end
        local station=branch.station
        local key=EntityCategoryContains(categories.MASSEXTRACTION,site) and 'mines' or 'feeds'
        if not station:BeenDestroyed() then
            station[key]=station[key]-1
            reprice(station)
        end
    end
    site.branches=nil
end
