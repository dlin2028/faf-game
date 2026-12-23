-- The simulation owns reservations, path tests and the ranking of deposits.
-- Supply a small layout for two kinds of structure and let the brain choose
-- its closest legal site each time.
local function layout(easy)
    local power = {{'Dynamo'}}
    for distance=1,3,2 do
        for x=0,2,2 do
            table.insert(power, {x,-distance,0})
            table.insert(power, {x,distance,0})
        end
    end
    local industry = {{'Factory'}, {-5,0,0}}
    table.insert(industry, easy and {7,0,0} or {3,-6,0})
    return {power,industry}
end

-- A base that never completed a factory can try a new yard on the
-- opposite side of its generators when the opening queue is exhausted.
local function restart(brain,unit,spec)
    coroutine.yield(59)
    if unit:BeenDestroyed() or unit:GetHealth()<=0 or not unit:IsIdleState() then return end
    if brain:GetCurrentUnits(categories.FACTORY)>0 then return end
    local count=brain.buildPriority==100 and 2 or 3
    local id=Random(1,count)==2 and spec.air or spec.land
    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local pos=brain:FindPlaceToBuild('Factory',id,{{{'Factory'},{3,6,0}}},true,unit,nil,home[1],home[3])
    if not pos then return end
    local job={id=id,at={home[1]+pos[1],home[3]+pos[2],0}}
    brain:BuildStructure(unit,id,job.at,false)
    IssueClearCommands({unit})
    unit.projects={list={job},brain=brain}
    unit.advance(unit)
end

local function nextProject(unit)
    local pending = unit.projects
    if not pending or unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
    while table.getn(pending.list)>0 do
        local job = table.remove(pending.list,1)
        local p={job.at[1],0,job.at[2]}
        if unit:CanPathTo(p) then
            local occupied=false
            for _,v in ipairs(pending.brain:GetUnitsAroundPoint(categories.MOBILE*categories.LAND,p,10,'Enemy')) do
                IssueReclaim({unit},v)
                occupied=true
            end
            if occupied then
                table.insert(pending.list,1,job)
            else
                pending.brain:BuildStructure(unit,job.id,job.at,false)
            end
            return
        end
    end
    unit.projects = nil
    if pending.spec and unit.underway==nil then ForkThread(restart,pending.brain,unit,pending.spec) end
end

local function survey(brain, unit, spec, easy)
    local start = unit:GetPosition()
    local plan, grid = {}, layout(easy)
    local function reserve(kind, id)
        local pos
        if kind == 'T1Resource' then
            pos = brain:FindPlaceToBuild(kind,id,grid,true,unit,'Enemy',start[1],start[3],5)
        else
            pos = brain:FindPlaceToBuild(kind,id,grid,true,unit,nil,start[1],start[3])
        end
        if not pos then return false end
        local at = {start[1]+pos[1],start[3]+pos[2],0}
        table.insert(plan, {id=id,at=at})
        brain:BuildStructure(unit,id,at,false)
        return true
    end
    local function power(count)
        for i=1,count do reserve('Dynamo',spec.generator) end
    end
    power(2)
    reserve('Factory',spec.land)
    if easy then power(1) end
    brain.expansion = {}
    for n=1,(easy and 1 or 2) do
        if not reserve('T1Resource',spec.extractor) then
            -- Explore other headings when no deposit can be claimed.
            local headings = {1,2,3,4,5,6,7,8}
            local order = {}
            for i=8,1,-1 do table.insert(order,table.remove(headings,Random(1,i))) end
            table.insert(brain.expansion,order)
        end
    end
    power(easy and 4 or 2)
    reserve('Factory',brain.buildPriority == 100 and spec.air or spec.land)
    IssueClearCommands({unit})
    unit.projects={list=plan,brain=brain,spec=spec}
    unit.advance=nextProject
    nextProject(unit)
end

-- Dispatch scouts by army in each five-second cycle. Their factory
-- waypoints must remain ahead of the first move to an enemy start.
local function dispatch(brain)
    coroutine.yield(brain.buildPriority==100 and 3 or 2)
    -- The initial search covers the first eight army slots on Delta.
    -- After the first dispatch, favor nearer unexplored enemy starts.
    local starts={}
    for index,army in ipairs(ArmyBrains) do
        if index<=8 and IsEnemy(brain:GetArmyIndex(),index) then
            table.insert(starts,Scenario.MasterChain._MASTERCHAIN_.Markers[army.Name].position)
        end
    end
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    local home=markers[brain.Name].position
    local function distance(p)
        local dx,dz=p[1]-home[1],p[3]-home[3]
        return dx*dx+dz*dz
    end
    local targets={}
    while true do
        coroutine.yield(51)
        local scout=brain.recon
        if scout and not scout:BeenDestroyed() and starts[1] then
            if not targets[1] then
                targets={}
                for i,p in ipairs(starts) do targets[i]=p end
            end
            -- Builder callbacks run before movement orders on a shared tick.
            local point=table.remove(targets,1)
            ForkThread(function() IssueMove({scout},point) end)
            table.sort(targets,function(a,b)
                local left,right=distance(a),distance(b)
                return left<right or (left==right and a[3]>b[3])
            end)
        end
        brain.recon=nil
    end
end

function OpenBase(brain, unit, spec)
    local easy = ScenarioInfo.ArmySetup[brain.Name].AIPersonality == 'easy'
    coroutine.yield(1)
    brain.scoutDelay = Random(0,150)
    brain.basePriority = easy and 100 or Random(98,100)
    coroutine.yield(9)
    brain.buildPriority = easy and 100 or Random(98,100)
    ForkThread(dispatch,brain)
    local plans = {survey}
    ForkThread(plans[Random(1,table.getn(plans))],brain,unit,spec,easy)
end

-- An idle commander can answer a call from the advance party. Match
-- the enemy structure survey to sectors with friendly construction, then
-- rank those sectors again by current total threat. The survey is stale
-- by the time a response is issued, especially after a builder is lost.
local function distress(brain,unit)
    local p=unit:GetPosition()
    local nearby=false
    local reach=brain.advanceParties==1 and 40 or 35
    local best,level=nil,1
    for _,structure in ipairs(brain:GetListOfUnits(categories.STRUCTURE,false)) do
        local pos=structure:GetPosition()
        local x=32*math.floor(pos[1]/32+.5)-16
        local z=32*math.floor(pos[3]/32+.5)-16
        local dx,dz=x-p[1],z-p[3]
        if dx*dx+dz*dz<reach*reach then
            for _,report in ipairs(brain.enemyBases or {}) do
                if report[1]==x and report[2]==z and report[3]>1 then nearby=true end
            end
        end
        local threat=brain:GetThreatAtPosition({x,0,z},0,true,'Overall')
        if threat>level then
            level=threat
            best={x,GetSurfaceHeight(x,z),z}
        end
    end
    if nearby then return best end
end

local function respond(brain,unit)
    while true do
        coroutine.yield(70)
        if unit:BeenDestroyed() then return end
        if not unit.responding and brain.outpost and unit.freeAt and GetGameTick()>=unit.freeAt and unit:IsIdleState() then
            local site=distress(brain,unit)
            if site then
                IssueClearCommands({unit})
                IssueAggressiveMove({unit},site)
                IssueMove({unit},brain.outpost)
                -- A lone forward team also calls the home garrison.
                -- Both rally orders contribute to the native queue.
                if brain.advanceParties==1 then
                    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
                    IssueClearCommands({unit})
                    IssueAggressiveMove({unit},site)
                    IssueMove({unit},home)
                end
                unit.responding=true
            end
        end
    end
end

function WatchBase(brain, unit)
    local p = unit:GetPosition()
    local origin = {p[1],0,p[3]}
    ForkThread(respond,brain,unit)
    coroutine.yield(10)
    while not unit:BeenDestroyed() do
        brain.enemyBases = brain:GetThreatsAroundPosition(origin,16,true,'StructuresNotMex')
        coroutine.yield(50)
    end
end

-- Reassess the base perimeter every three ticks. Stopping a platoon
-- resets the native target search. Release the commander to engage once
-- local enemy firepower falls below half the commander's threat.
local function resume(unit, site)
    if unit:BeenDestroyed() or site:BeenDestroyed() then return end
    IssueClearCommands({unit})
    local pos=site:GetPosition()
    if unit:CanPathTo({pos[1],0,pos[3]}) then IssueRepair({unit},site) end
end

-- Stop before resubmitting the project. A first interruption becomes
-- a repair, a second one releases the next site. Preserve unstarted orders.
local BUILD_MOBILE,RECLAIM=8,19
local function interrupt(group,unit)
    -- The engine releases the order queue before the death animation ends.
    if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
    local site=unit.underway
    local job=unit:GetCommandQueue()[1]
    group:Stop()
    if site and not site.retried and not site:BeenDestroyed() and site:GetFractionComplete()<1 then
        site.retried=true
        ForkThread(resume,unit,site)
    elseif site and site.retried and unit.projects then
        ForkThread(nextProject,unit)
    elseif not site and job and job.commandType==RECLAIM and unit.projects then
        ForkThread(nextProject,unit)
    elseif not site and job and job.commandType==BUILD_MOBILE and unit.projects then
        table.insert(unit.projects.list,1,{id=job.blueprintId,at={job.x,job.z,0}})
        ForkThread(nextProject,unit)
    end
end

function Alert(brain,unit)
    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local range=unit:GetBlueprint().Weapon[1].MaxRadius
    local function close(foe,radius)
        if not foe or foe:BeenDestroyed() then return false end
        local p=foe:GetPosition()
        return VDist2(home[1],home[3],p[1],p[3])<=radius
    end
    local limit=unit:GetBlueprint().Defense.SurfaceThreatLevel*.5
    coroutine.yield(2)
    while not unit:BeenDestroyed() and unit:GetHealth()>0 do
        if close(unit,26) and brain:GetNumUnitsAroundPoint(categories.LAND,home,range,'Enemy')>0 then
            local site=unit.underway
            local group=brain:MakePlatoon('','')
            brain:AssignUnitsToPlatoon(group,{unit},'Support','None')
            interrupt(group,unit)
            local foe=group:FindClosestUnit('Support','Enemy',true,categories.MOBILE)
            if close(foe,30) then
                unit.freeAt=GetGameTick()+2
                if brain:GetThreatAtPosition(foe:GetPosition(),1,true,'AntiSurface')<limit then
                    -- Reevaluate every five seconds while the commander
                    -- holds the site. Keep a fixed copy of the coordinates.
                    local x,_,z=unpack(unit:GetPosition())
                    local function holding()
                        local p=unit:GetPosition()
                        return unit.underway and close(foe,11) and VDist2(p[1],p[3],x,z)<1
                    end
                    unit.freeAt=GetGameTick()+52
                    coroutine.yield(50)
                    if unit:BeenDestroyed() then return end
                    while site and holding() and
                          brain:GetThreatAtPosition(foe:GetPosition(),1,true,'AntiSurface')<limit do
                        unit.freeAt=GetGameTick()+52
                        coroutine.yield(50)
                        if unit:BeenDestroyed() then return end
                    end
                    if not site or not holding() then interrupt(group,unit) end
                end
            end
        end
        coroutine.yield(4)
    end
end
