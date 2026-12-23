-- A construction check belongs to the builder. A repair, a retry of
-- the same site, or even a new assignment can inherit a sleeping check.
local function watchWork(unit)
    if unit.workCheck then return end
    unit.workCheck=true
    ForkThread(function()
        coroutine.yield(5)
        while not unit:BeenDestroyed() and unit:GetHealth()>0 do
            if not (unit.processing or unit.resuming or unit.recalled or unit:IsUnitState('Building') or unit:IsUnitState('Repairing')
                    or unit:IsUnitState('Attacking') or unit:IsUnitState('Capturing')
                    or unit:IsUnitState('Reclaiming')) then
                unit.workCheck=nil
                if unit.onIdle and unit:IsIdleState() then
                    ForkThread(unit.onIdle)
                    unit.onIdle=nil
                end
                return
            end
            coroutine.yield(30)
        end
    end)
end

-- Opening reservations are relative to the army's start.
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

-- A reservation tests for enemy builders before the site is in range.
-- The engine can reject a reclaim order and still run target selection.
local function obstructed(brain,unit,at)
    local blocked,retry=false,false
    for _,v in ipairs(brain:GetUnitsAroundPoint(categories.ENGINEER,{at[1],0,at[2]},10,'Enemy')) do
        IssueReclaim({unit},v)
        blocked=true
        if not EntityCategoryContains(categories.COMMAND,v) then retry=true end
    end
    return blocked,retry
end

-- Later yards use the commander's current position. Generate the full
-- search lattice in tie order and let the engine test skirts and reservations.
local yardLayout={{'Factory'}}
for x=-29,29,2 do
    for z=-30,30,2 do
        table.insert(yardLayout,{x,z,0})
    end
end

local function factoryJob(brain,unit,id)
    local home=unit:GetPosition()
    local pos=brain:FindPlaceToBuild('Factory',id,{yardLayout},true,unit,nil,home[1],home[3])
    if not pos then return end
    return {id=id,at={home[1]+pos[1],home[3]+pos[2],0}},pos
end

-- Reassign the commander when a defense alert exhausted its queue.
-- A commander released from a five-second hold has already waited for
-- the job survey. Others first check power and then reconsider factories.
-- After building power or pausing a second land factory, reassess
-- immediately on release. The latter opens an air production line.
local function restart(brain,unit,spec,continuing,followup)
    local urgent=brain.urgent
    local easy=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy'
    local industry=import('/lua/sim/expansion.lua')
    local function possible()
        return not unit:BeenDestroyed() and unit:GetHealth()>0 and unit:IsIdleState()
    end
    local function factoryReady()
        return brain:GetCurrentUnits(categories.FACTORY)>0
    end
    local released=followup~='interrupted' and brain.samples and unit.freeAt and unit.freeAt-GetGameTick()==3
    local function buildPower()
        local jobs={spec.generator}
        local origin=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
        local at={origin[1],origin[3]+3,0}
        if followup=='air' or easy then
            at=industry.PowerSite(brain,unit,spec)
            if not at then return end
        end
        local job={id=jobs[Random(1,table.getn(jobs))],at=at}
        local function place()
            if followup=='contested' then obstructed(brain,unit,at) end
            brain:BuildStructure(unit,job.id,at,false)
            unit.projects={list={job},brain=brain,assigned=GetGameTick(),power=spec}
            unit.advance(unit)
        end
        if released and not easy then
            ForkThread(function() ForkThread(place) end)
        else
            ForkThread(place)
        end
    end
    if followup=='contested' then
        coroutine.yield(10)
        while possible() and not unit.projects do
            if industry.PowerShortfall(brain) then buildPower() return end
            coroutine.yield(50)
        end
        return
    end
    if released and possible() and factoryReady() and industry.NeedsPower(brain) and
       (easy or (brain.buildPriority==100 and not industry.CanRetry(brain))) then
        buildPower()
        return
    end
    if not continuing and not released and followup~='ready' then coroutine.yield(followup=='interrupted' and 11 or 10) end
    local recovery=not followup and not released and unit.freeAt and possible() and factoryReady() and industry.NeedsPower(brain)
    -- Commander factory assignments outrank power production.
    if recovery and not industry.CanRetry(brain) then
        buildPower()
        return
    end
    -- Defense can interrupt a second factory while the first keeps
    -- producing. Recheck the income available per production line.
    -- Without any operating factory there is no income history yet.
    -- A nearly full energy store can fund the first replacement.
    local reserves=not brain.samples and brain:GetEconomyStoredRatio('ENERGY')>.9
    local rebuild=unit.freeAt and not easy and (reserves or (factoryReady() and industry.CanRetry(brain)))
    -- A first factory lost under fire needs both stores to be full
    -- enough for an immediate replacement.
    if urgent and not factoryReady() and not brain.samples and brain:GetEconomyStoredRatio('MASS')<.9 then
        urgent=false
        rebuild=false
        brain.urgent=false
    end
    if rebuild and reserves then brain.urgent=true end
    local choices
    local choose
    local function place(id)
        local job,pos=factoryJob(brain,unit,id)
        if not job then return end
        IssueClearCommands({unit})
        obstructed(brain,unit,job.at)
        brain:BuildStructure(unit,id,job.at,false)
        unit.projects={list={job},brain=brain,assigned=GetGameTick(),rebuild=rebuild and not followup}
        unit.advance(unit)
        -- A failed reservation may inherit a check that is already
        -- asleep. Evaluate funding only when that check wakes.
        if unit.projects and table.getn(unit.projects.list)==0 and table.getn(unit:GetCommandQueue())==0 then
            local project=unit.projects
            unit.onIdle=function()
                if unit:BeenDestroyed() or unit.projects~=project then return end
                IssueClearCommands({unit})
                if not possible() then return end
                if industry.CanRetry(brain) then
                    choose()
                elseif not continuing then
                    unit.projects=nil
                    coroutine.yield(50)
                    -- An existing hangar ends the air-yard retry. The commander
                    -- still checks for a power shortfall on each idle survey.
                    if followup=='air' and table.getn(brain:GetListOfUnits(categories.FACTORY*categories.AIR,false))>0 then
                        while possible() and not unit.projects and factoryReady() do
                            if industry.NeedsPower(brain) then
                                buildPower()
                                return
                            end
                            coroutine.yield(50)
                        end
                        return
                    end
                    -- The first pass still follows the previous order's idle
                    -- check. Later surveys own a fresh thread before the wait.
                    local function survey(resumed)
                        if unit.projects or not possible() then return end
                        if industry.CanRetry(brain) then
                            if resumed and not followup then choose() else ForkThread(choose) end
                        else
                            ForkThread(function()
                                coroutine.yield(50)
                                survey(true)
                            end)
                        end
                    end
                    survey()
                end
            end
            return
        end
        -- An order placed directly under the commander requires it to
        -- clear the site. Recheck that path before it reaches the edge.
        if math.abs(pos[1])>1 or math.abs(pos[2])>1 then return end
        local project=unit.projects
        coroutine.yield(15)
        if project and unit.projects==project and not unit:BeenDestroyed() and not unit.underway and not unit:IsIdleState() then
            IssueClearCommands({unit})
            if unit:CanPathTo({job.at[1],0,job.at[2]}) then
                brain:BuildStructure(unit,id,job.at,false)
            end
        end
    end
    choose=function()
        local job=choices[Random(1,table.getn(choices))]
        -- A released commander chooses on the current pass, then
        -- places after the other builders have received their jobs.
        if released then
            ForkThread(function() ForkThread(place,job) end)
        else
            ForkThread(place,job)
        end
    end
    -- Each idle survey starts a fresh thread before waiting. This keeps
    -- simultaneous assignments in order with other builders and wrecks.
    -- The manager still owns the timer while the commander answers
    -- a defense call. A funded project can supersede that move.
    local function assign(wait)
        if wait then coroutine.yield(50) end
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
        if followup=='air' and table.getn(brain:GetListOfUnits(categories.FACTORY,false))>=4 then return end
        if not recovery and not rebuild and (factoryReady() or brain.hasYard) and
           not (followup=='air' and industry.CanRetry(brain)) and not industry.HasSurplus(brain) then
            if unit.freeAt then ForkThread(assign,true) end
            return
        end
        -- Easy replaces a missing production line even on a thin income.
        -- With an operating yard the next line must pass the income test.
        if not easy and not followup and factoryReady() and unit.freeAt and not continuing and
           not industry.CanRetry(brain) and (wait or not released) then
            if wait then ForkThread(assign,true) end
            return
        end
        if easy and (table.getn(brain:GetListOfUnits(categories.FACTORY,false))>=2 or
           (factoryReady() and not industry.CanRetry(brain))) then return end
        choices=brain.buildPriority==100 and {spec.land,spec.air} or {spec.land,spec.air,spec.land}
        if easy then choices={spec.land} end
        -- An air opening with a single surviving yard first restores
        -- ground production. Other rebuilds can pick either yard.
        if brain.buildPriority==100 and (recovery or (not continuing and factoryReady())) then choices={spec.land} end
        if followup=='air' then choices={spec.air} end
        -- Both ground-production assignments remain eligible while
        -- someone else is already building the hangar.
        if followup=='land' then choices={spec.land,spec.land} end
        if followup=='interrupted' then ForkThread(choose) else choose() end
    end
    if followup or continuing or urgent or released or recovery or rebuild then
        assign(false)
    else
        ForkThread(assign,true)
    end
end

local function danger(brain,p)
    for _,v in ipairs(brain:GetUnitsAroundPoint(categories.MOBILE*categories.LAND,p,10,'Enemy')) do
        if EntityCategoryContains(categories.SCOUT+categories.COMMAND,v) then return true end
    end
    return brain:GetNumUnitsAroundPoint(categories.STRUCTURE,p,10,'Enemy')>0 and
        brain:GetNumUnitsAroundPoint(categories.ENGINEER,p,10,'Enemy')==0
end

-- A commander who has lost every generator can return to power
-- production after clearing a raider. Keep the six-tick build survey
-- aligned with the previous job. A failed income check starts a new
-- thread for the slower reassignment cycle.
local function restorePower(brain,unit,spec,assigned)
    local origin=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local at={origin[1],origin[3]+3,0}
    local pos={at[1],0,at[2]}
    local industry=import('/lua/sim/expansion.lua')
    local jobs={spec.generator}
    local function place(id)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
        id=id or jobs[Random(1,table.getn(jobs))]
        IssueClearCommands({unit})
        obstructed(brain,unit,at)
        brain:BuildStructure(unit,id,at,false)
        IssueClearCommands({unit})
        if unit:CanPathTo(pos) and not obstructed(brain,unit,at) and not danger(brain,pos) then
            brain:BuildStructure(unit,id,at,false)
        end
    end
    local function attempt(waiting)
        while not unit:BeenDestroyed() and not unit.projects and unit:GetHealth()>0 do
            coroutine.yield(waiting and 50 or 7-math.mod(GetGameTick()-assigned-4,6))
            if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects or not unit:IsIdleState() then return end
            if industry.NeedsPower(brain) or industry.PowerShortfall(brain) then
                -- The reassignment picks before placement. The fast
                -- queue selects its job on the placement pass itself.
                local choice=waiting and jobs[Random(1,table.getn(jobs))]
                ForkThread(place,choice)
                waiting=false
            else
                if not waiting then
                    IssueClearCommands({unit})
                    ForkThread(attempt,true)
                end
                return
            end
        end
    end
    attempt(false)
end

-- A scout in the yard interrupts the replacement order. Check for idle
-- work three ticks into each six-tick cycle. A blocked site is surveyed
-- again every fifteen ticks, independent of the first idle check.
local function resurvey(brain,unit,site,spec,assigned,occupied)
    local jobs=brain.buildPriority==100 and {spec.air} or {spec.land,spec.air,spec.land}
    local p={site[1],0,site[2]}
    assigned=assigned or GetGameTick()
    local denied=not occupied and brain:GetCurrentUnits(categories.FACTORY)>0 and
                 brain:GetNumUnitsAroundPoint(categories.ENERGYPRODUCTION,p,10,'Enemy')>0
    if denied and unit.freeAt and unit.freeAt<GetGameTick() and
       brain:GetCurrentUnits(categories.ENERGYPRODUCTION)==0 then
        return restorePower(brain,unit,spec,assigned)
    end
    local retryAt
    local function survey()
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or not unit:IsIdleState() then return end
        local job=jobs[Random(1,table.getn(jobs))]
        ForkThread(function()
            -- A destroyed structure can free a closer footprint even
            -- when the commander has not moved since the last check.
            local origin=unit:GetPosition()
            local offset=brain:FindPlaceToBuild('Factory',job,{yardLayout},true,unit,nil,origin[1],origin[3])
            if offset then
                site={origin[1]+offset[1],origin[3]+offset[2],0}
                p={site[1],0,site[2]}
            end
            obstructed(brain,unit,site)
            brain:BuildStructure(unit,job,site,false)
            IssueClearCommands({unit})
            -- Only an ordinary engineer can actually be reclaimed. A
            -- commander still receives the initial target check. Retry
            -- reclamation every three ticks without restarting the survey.
            local function check()
                if not unit:CanPathTo(p) then
                    unit.clearing=nil
                    return
                end
                local blocked,retry=obstructed(brain,unit,site)
                if blocked then
                    if not retry then
                        retryAt=GetGameTick()+15
                        unit.clearing=nil
                        return
                    end
                    unit.clearing=true
                    local function resumeCheck()
                        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
                        IssueClearCommands({unit})
                        check()
                    end
                    unit.retryCheck=resumeCheck
                    coroutine.yield(4)
                    if unit.retryCheck==resumeCheck then
                        unit.retryCheck=nil
                        ForkThread(resumeCheck)
                    end
                    return
                end
                if unit.clearing then
                    unit.clearing=nil
                elseif not (brain.wasDisplaced and brain.sent and brain.incursion) and not danger(brain,p) then
                    unit.onIdle=nil
                    unit.projects={list={},placing={id=job,at=site},brain=brain,assigned=GetGameTick()}
                    brain:BuildStructure(unit,job,site,false)
                    watchWork(unit)
                end
            end
            check()
            if denied then
                coroutine.yield(7)
                if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
                IssueClearCommands({unit})
                restart(brain,unit,spec,false,'contested')
            end
        end)
    end
    local function checkSite()
        unit.lastSurvey=GetGameTick()
        if occupied or (brain.wasDisplaced and brain.sent) or brain:GetNumUnitsAroundPoint(categories.STRUCTURE,p,10,'Enemy')>0 then
            survey()
        else
            ForkThread(survey)
        end
    end
    if denied then
        -- A captured generator blocks the yard. Clear the reservation
        -- before handing the job back to the economy survey.
        coroutine.yield(16)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
        IssueClearCommands({unit})
        coroutine.yield(10)
        -- Only the first loss of a site opens another survey.
        if not unit.lastSurvey and not unit:BeenDestroyed() and not unit.projects then checkSite() end
        return
    end
    if occupied then
        -- Disbanding a new platoon postpones assignment by nine ticks.
        -- A watcher can also retire an older platoon between alerts.
        local function reconsider()
            if unit:BeenDestroyed() or unit.projects then return end
            IssueClearCommands({unit})
            local function assign()
                if unit:BeenDestroyed() or unit.projects then return end
                checkSite()
                unit.onIdle=reconsider
            end
            if unit.platoonTick==GetGameTick() then
                ForkThread(function()
                    coroutine.yield(10)
                    assign()
                end)
            else
                assign()
            end
        end
        unit.onIdle=reconsider
        return
    elseif math.mod(GetGameTick()+1-assigned,6)==3 then
        coroutine.yield(2)
        checkSite()
        coroutine.yield(15)
    else
        coroutine.yield((brain.urgent or not occupied) and 16 or 15)
    end
    local function tryAgain()
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
        -- The last abandoned reclaim starts a new survey interval.
        if retryAt and retryAt>GetGameTick() and not unit.clearing then
            coroutine.yield(retryAt-GetGameTick()+1)
            if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
        end
        if not unit.clearing then
            if not unit:IsIdleState() then return end
            checkSite()
        end
        -- Wait seven ticks for the queue check, then eight for the
        -- assignment. The split determines draw order with welders.
        coroutine.yield(8)
        ForkThread(function()
            coroutine.yield(9)
            tryAgain()
        end)
    end
    tryAgain()
end

-- Each assignment, including a single eligible factory, takes a
-- random selection. Placement follows in a separate scheduler pass.
local function replaceFactory(unit,brain,interval,funded)
    if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.projects then return end
    local spec=Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction]
    local jobs={brain:GetCurrentUnits(categories.FACTORY)==0 and spec.land or spec.air}
    if funded then jobs={spec.land,spec.air} end
    local id=jobs[Random(1,table.getn(jobs))]
    ForkThread(function()
        if unit:BeenDestroyed() then return end
        local job=factoryJob(brain,unit,id)
        if not job then return end
        if interval then obstructed(brain,unit,job.at) else IssueClearCommands({unit}) end
        brain:BuildStructure(unit,id,job.at,false)
        unit.projects={list={job},brain=brain,interval=interval}
        unit.advance(unit)
    end)
end

-- A scout denies the site without becoming a reclaim target. An
-- interruption restarts the six-tick survey. Otherwise keep its phase.
local function recheck(unit,pending)
    local brain=pending.brain
    local wait=6-math.mod(GetGameTick()+4,6)
    if unit.freeAt and unit.freeAt>=GetGameTick() then wait=6 end
    local funded=brain.samples and brain:GetEconomyStored('MASS')>=100 and brain:GetCurrentUnits(categories.FACTORY)==0
    coroutine.yield(1+(funded and wait or pending.interval or wait))
    if unit:BeenDestroyed() or unit.projects~=pending then return end
    if table.getn(pending.list)>0 then
        ForkThread(unit.advance,unit)
        return
    end
    unit.projects=nil
    if funded then
        ForkThread(replaceFactory,unit,brain,nil,true)
    elseif pending.interval or pending.assigned then
        IssueClearCommands({unit})
        -- At a displaced base the commander checks the site first,
        -- then returns to the job queue nine ticks later.
        coroutine.yield(7)
        ForkThread(function()
            coroutine.yield(4)
            replaceFactory(unit,brain,6)
        end)
    elseif brain.samples and import('/lua/sim/expansion.lua').CanRetry(brain) then
        ForkThread(replaceFactory,unit,brain)
    else
        IssueClearCommands({unit})
    end
end

local function nextProject(unit)
    unit.processing=nil
    local pending = unit.projects
    if not pending or unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
    local easy=ScenarioInfo.ArmySetup[pending.brain.Name].AIPersonality=='easy'
    IssueClearCommands({unit})
    while table.getn(pending.list)>0 do
        local job = table.remove(pending.list,1)
        local p={job.at[1],0,job.at[2]}
        if unit:CanPathTo(p) then
            if not pending.spec and not easy and danger(pending.brain,p) then
                local spec=Commanders[ScenarioInfo.ArmySetup[pending.brain.Name].Faction]
                local blocked,active=obstructed(pending.brain,unit,job.at)
                if active and not unit:IsIdleState() then
                    table.insert(pending.list,1,job)
                    return
                end
                unit.projects=nil
                ForkThread(resurvey,pending.brain,unit,job.at,spec,pending.assigned,blocked)
                return
            end
            local occupied=false
            local targets=easy and categories.ENGINEER or categories.MOBILE*categories.LAND
            for _,v in ipairs(pending.brain:GetUnitsAroundPoint(targets,p,10,'Enemy')) do
                IssueReclaim({unit},v)
                occupied=true
            end
            if easy and not occupied and danger(pending.brain,p) then
                pending.denied=true
                ForkThread(recheck,unit,pending)
                return
            end
            if occupied then
                if unit:IsIdleState() then
                    unit.onIdle=function()
                        if not unit:BeenDestroyed() and unit.projects==pending and unit:IsIdleState() then nextProject(unit) end
                    end
                else
                    table.insert(pending.list,1,job)
                end
            else
                pending.placing=job
                watchWork(unit)
                if job.repair and not job.repair:BeenDestroyed() then
                    IssueRepair({unit},job.repair)
                else
                    pending.brain:BuildStructure(unit,job.id,job.at,false)
                end
            end
            return
        end
    end
    unit.projects = nil
    if pending.power and not unit.underway then
        ForkThread(restart,pending.brain,unit,pending.power,false,'power')
    elseif pending.spec and not unit.underway then
        if unit.freeAt and unit.freeAt==GetGameTick()+3 then
            restart(pending.brain,unit,pending.spec)
        else
            ForkThread(restart,pending.brain,unit,pending.spec)
        end
    elseif pending.placing and not unit.underway then
        -- A replacement yard can lead directly into another placement.
        -- The existing job has already paid the initial survey delay.
        local brain=pending.brain
        local holding=unit.freeAt and unit.freeAt>GetGameTick()+3
        local industry=import('/lua/sim/expansion.lua')
        local addingAir=holding and brain.buildPriority~=100 and brain:GetCurrentUnits(categories.FACTORY)>0 and
                        table.getn(brain:GetListOfUnits(categories.FACTORY,false))>1
        if not brain.samples and not holding and not easy then
            ForkThread(restart,brain,unit,Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction])
        elseif addingAir or (not holding and pending.rebuild and industry.CanRetry(brain)) then
            local spec=Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction]
            ForkThread(restart,brain,unit,spec,false,not holding and pending.placing.id==spec.air and 'land' or 'air')
        elseif industry.HasSurplus(brain) then
            ForkThread(restart,brain,unit,Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction],true)
        end
    end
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

function DispatchScouts(brain)
    coroutine.yield(11)
    local easy=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy'
    if easy then
        coroutine.yield(2)
    elseif brain.buildPriority==100 then coroutine.yield(2) end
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
    local reserve={}
    for name,marker in markers do
        local number=tonumber(string.sub(name,6))
        if string.sub(name,1,5)=='ARMY_' and number and number>8 then table.insert(reserve,marker.position) end
    end
    -- A round visits the known enemy starts, then one of the remaining
    -- markers. The initial order comes from the map. Sort the unvisited
    -- positions by distance only after dispatching the first scout.
    local function closer(a,b)
        local left,right=distance(a),distance(b)
        return left<right or (left==right and a[3]>b[3])
    end
    local targets={}
    local function nextPoint()
        if not targets[1] then
            targets={}
            for i,p in ipairs(starts) do targets[i]=p end
            local first=table.remove(targets,1)
            table.sort(targets,closer)
            if reserve[1] then
                table.insert(targets,table.remove(reserve,1))
                table.sort(reserve,closer)
            end
            return first
        end
        return table.remove(targets,1)
    end
    local begun=false
    local function patrol(scout)
        if scout:BeenDestroyed() or scout:GetHealth()<=0 then return end
        if begun and not scout.scouting and not targets[1] and not reserve[1] then
            scout.scouting=true
            ForkThread(function()
                coroutine.yield(10)
                patrol(scout)
            end)
            return
        end
        begun=true
        local subsequent=scout.scouting
        scout.scouting=true
        local point=nextPoint()
        if subsequent then IssueMove({scout},point)
        else ForkThread(function() IssueMove({scout},point) end) end
        ForkThread(function()
            repeat
                coroutine.yield(25)
                if scout:BeenDestroyed() or scout:GetHealth()<=0 then return end
            until scout:IsIdleState()
            -- One more assignment pass when the low-priority list is empty.
            coroutine.yield((targets[1] or reserve[1]) and 10 or 19)
            patrol(scout)
        end)
    end
    local function dispatch()
        if not brain.recon then return end
        local count=0
        for _,scout in ipairs(brain:GetListOfUnits(categories.SCOUT,false)) do
            if scout.scouting and scout:GetHealth()>0 then count=count+1 end
        end
        local standby={}
        for _,scout in ipairs(brain.recon) do
            if not scout:BeenDestroyed() and scout:GetHealth()>0 and not scout.guarding and starts[1] then
                if easy and count>=3 then table.insert(standby,scout)
                else patrol(scout) count=count+1 end
            end
        end
        brain.recon=standby[1] and standby or nil
    end
    brain.dispatch=dispatch
    while true do
        coroutine.yield(easy and 50 or 51)
        dispatch()
    end
end

function OpenBase(brain, unit, spec)
    local easy = ScenarioInfo.ArmySetup[brain.Name].AIPersonality == 'easy'
    coroutine.yield(1)
    brain.scoutDelay = Random(0,150)
    brain.basePriority = easy and 100 or Random(98,100)
    coroutine.yield(9)
    brain.buildPriority = easy and 100 or Random(98,100)
    local plans = {survey}
    ForkThread(plans[Random(1,table.getn(plans))],brain,unit,spec,easy)
end

-- An idle commander can answer a call from the advance party. Match
-- the enemy structure survey to sectors with friendly construction, then
-- rank those sectors again by current total threat. The survey is stale
-- by the time a response is issued, especially after a builder is lost.
local function sector(x)
    return 32*math.floor(x/32+.5)-16
end

local function distress(brain,unit,crew,center)
    local p=unit:GetPosition()
    local nearby=false
    local reach=brain.advanceParties==1 and 40 or 35
    local best,level=nil,center and 0 or 1
    for _,structure in ipairs(brain:GetListOfUnits(categories.STRUCTURE,false)) do
        local pos=structure:GetPosition()
        local x,z=sector(pos[1]),sector(pos[3])
        local dx,dz=x-p[1],z-p[3]
        if dx*dx+dz*dz<reach*reach then
            for _,report in ipairs(brain.enemyBases or {}) do
                if report[1]==x and report[2]==z and report[3]>1 then nearby=true end
            end
        end
        local threat=brain:GetThreatAtPosition({x,0,z},0,true,'Overall')
        local range=center and VDist2(x,z,center[1],center[3])
        if threat>level and (not center or range<40 or
            (range<75 and brain:GetThreatAtPosition({x,0,z},0,true,'AntiSurface')>=75)) then
            level=threat
            best={x,GetSurfaceHeight(x,z),z}
        end
    end
    if nearby or crew then return best end
end

-- Base alarms run on a slower clock than the response platoon.
-- An alarm outlives the structure that first exposed its sector.
-- Check a hot sector every 99 ticks while routine sweeps continue.
local function monitorSector(brain,point)
    while true do
        local level=brain:GetThreatAtPosition(point,0,true,'Overall')
        if level<=0 then break end
        brain.emergency=point
        coroutine.yield(100)
    end
    if brain.emergency==point then brain.emergency=nil end
end

local function surveyDefense(brain,leader)
    local easy=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy'
    local sectors={}
    while not leader:BeenDestroyed() and leader:GetHealth()>0 do
        coroutine.yield(110)
        if leader:BeenDestroyed() or leader:GetHealth()<=0 then return end
        -- Keep old sectors under observation after their last structure falls.
        do
            local active={}
            for _,structure in ipairs(brain:GetListOfUnits(categories.STRUCTURE,false)) do
                local p=structure:GetPosition()
                local x,z=sector(p[1]),sector(p[3])
                local key=x..','..z
                active[key]=true
                if not sectors[key] then sectors[key]={x,GetSurfaceHeight(x,z),z} end
            end
            for key,point in pairs(sectors) do
                if not brain.emergency and (easy or not active[key]) and brain:GetThreatAtPosition(point,0,true,'Overall')>=1 then
                    ForkThread(monitorSector,brain,point)
                end
            end
        end
        local previous=brain.incursion
        brain.incursion=distress(brain,leader,true)
        if not brain.incursion and previous and brain:GetThreatAtPosition(previous,0,true,'AntiSurface')>1 then
            brain.incursion=previous
        end
        local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
        local alarm=distress(brain,leader,true,home)
        local previousAlarm=brain.alarm
        brain.alarm=alarm
        brain.localAlarm=alarm or (brain.incursion and (brain.advanceParties or 0)>1 and previousAlarm or nil)
    end
end

-- The cooldown belongs to the base plan. Other armies using the same
-- plan, including enemies, also wait for the next response window.
local alarms={}
local function aid(brain,leader)
    local site=brain.incursion
    if not site and brain.garrison and brain.advanceParties and brain.localAlarm and
       brain.localAlarm[1]>0 and brain.localAlarm[3]>0 then
        site=brain.localAlarm
    end
    local emergency=brain.emergency and brain:GetCurrentUnits(categories.FACTORY)>0
    if emergency then site=brain.emergency end
    if not site then return end
    if brain.localAlarm and brain.outpost and VDist3(brain.outpost,brain.localAlarm)<25 and
       brain:GetThreatAtPosition(brain.localAlarm,0,true,'AntiSurface')>=75 then
        site=brain.localAlarm
    end
    local withoutYard=brain:GetCurrentUnits(categories.FACTORY)==0
    if withoutYard then brain.wasDisplaced=true end
    local crew={}
    local holdPosition=false
    -- Include units on the production rail. A pool order also restarts
    -- the target search on weapons that have yet to roll out.
    local outposts=(brain.advanceParties or 0)>1
    if brain.garrison or outposts then
        local vehicles=categories.SCOUT+categories.DIRECTFIRE*categories.MOBILE
        for _,scout in ipairs(brain:GetListOfUnits(vehicles+categories.ENGINEER,false)) do
            if scout:GetFractionComplete()<1 or (EntityCategoryContains(vehicles,scout) and
               not scout.scouting and not scout.guarding) then table.insert(crew,scout) end
        end
    end
    if brain.garrison or (outposts and leader.freeAt) or brain:GetCurrentUnits(categories.FACTORY)>1 then
        -- During an active alarm, a worker still leaving the factory
        -- stays with its current job. An idle garrison can be recalled.
        local delay=leader.lastSurvey and GetGameTick()-leader.lastSurvey
        -- A perimeter check and a base alarm can coincide. The pooled
        -- orders still include the commander, but the perimeter platoon
        -- keeps control of the gun and cancels the trip on the same tick.
        local defending=emergency and leader.freeAt==GetGameTick()+2
        local available=defending or not leader.freeAt or leader.freeAt<GetGameTick()
            or (withoutYard and delay and delay>=7 and delay<=9)
        -- Workers respond to structure threats too. The commander needs
        -- a surface threat and can be redirected during a previous call.
        if leader.responding and not leader.projects and leader:IsIdleState() then leader.responding=nil end
        if available and not leader.responding and not leader.recalled and not leader.projects and (leader:IsIdleState() or brain.sent) and
           (emergency or brain.sent or brain:GetThreatAtPosition(site,0,true,'AntiSurface')>0) then
            table.insert(crew,leader)
            if defending then holdPosition=true end
        end
        for _,u in ipairs(brain.garrison or {}) do
            if not u:BeenDestroyed() and u:GetHealth()>0 and not u.forwardSite and not u.underway and
               (available or table.getn(u:GetCommandQueue())==0 or
                ScenarioInfo.ArmySetup[brain.Name].AIPersonality~='rush') then
                table.insert(crew,u)
            end
        end
    end
    table.sort(crew,function(a,b) return a:GetEntityId()<b:GetEntityId() end)
    local function call(name,base)
        local now=GetGameTick()
        if not base or (alarms[name] and now-alarms[name]<150) then return end
        if VDist2(base[1],base[3],site[1],site[3])>75 then return end
        alarms[name]=now
        local group={}
        for _,member in ipairs(crew) do
            if VDist3(member:GetPosition(),base)<100 then table.insert(group,member) end
        end
        if group[1] then
            IssueClearCommands(group)
            IssueAggressiveMove(group,site)
            IssueMove(group,base)
            if holdPosition and group[1]==leader then
                local perimeter=brain:MakePlatoon('','')
                brain:AssignUnitsToPlatoon(perimeter,{leader},'Support','None')
                perimeter:Stop()
            end
            if brain.garrison or group[1]==leader then brain.sent=now end
        end
    end
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    for name,plan in pairs(brain.stations or {}) do
        if name~='MAIN' then call(plan,markers[name].position) end
    end
    local center=markers[brain.Name].position
    if not withoutYard and VDist2(site[1],site[3],center[1],center[3])>(outposts and 50 or 40) then
        site=brain.localAlarm
    end
    if site then
        local plan=brain.stations and brain.stations.MAIN or (brain.buildPriority==100 and 'air' or 'land')
        call(plan,center)
    end
end

local function respond(brain,unit)
    while true do
        coroutine.yield(70)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
        aid(brain,unit)
        -- When a lone outpost is contested, an unescorted commander
        -- answers on release from defense duty. Otherwise stay at home.
        local ready=not brain.hostile or brain.advanceParties~=1 or unit.freeAt==GetGameTick()
        if brain.advanceParties==1 and ready and not brain.garrison and not unit.responding and brain.outpost and
           unit.freeAt and GetGameTick()>=unit.freeAt and unit:IsIdleState() then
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

-- A base defense party returns by ordinary move. In pursuit it uses
-- native platoon movement, which asks formations.lua for attack slots.
local function hold(brain,units,home)
    local party=brain:MakePlatoon('','')
    brain:AssignUnitsToPlatoon(party,units,'Attack','None')
    while brain:PlatoonExists(party) do
        local target=party:FindClosestUnit('Attack','Enemy',true,categories.ALLUNITS)
        local center=party:GetPlatoonPosition()
        if not center then return end
        party:Stop()
        if target and not target:BeenDestroyed() and VDist3(target:GetPosition(),center)<75 then
            party:AggressiveMoveToLocation(target:GetPosition())
        else
            IssueMove(party:GetPlatoonUnits(),home)
        end
        coroutine.yield(50)
    end
end

local function muster(brain)
    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local function mobilize(base)
        local selected={}
        for _,u in ipairs(brain:GetListOfUnits(categories.MOBILE*categories.LAND-categories.ENGINEER,false)) do
            if not u:BeenDestroyed() and u:GetHealth()>0 and u:GetFractionComplete()==1
               and not u.guarding and not u.scouting and VDist3(base,u:GetPosition())<100 then
                table.insert(selected,u)
            end
        end
        if table.getn(selected)>=5 then
            for _,u in ipairs(selected) do u.guarding=true end
            ForkThread(hold,brain,selected,base)
        end
    end
    brain.mobilize=mobilize
    while true do
        coroutine.yield(51)
        mobilize(home)
    end
end

function WatchBase(brain, unit)
    -- Fixed-position scouting seeds the first eight enemy start slots.
    -- Only the owning brain gets this decaying, unidentified threat.
    if ScenarioInfo.Options.TeamSpawn=='fixed' then
        local army=ScenarioInfo.ArmySetup[brain.Name]
        for i=1,math.min(8,table.getn(ArmyBrains)) do
            local other=ScenarioInfo.ArmySetup[ArmyBrains[i].Name]
            if ArmyBrains[i]~=brain and (other.Team==1 or other.Team~=army.Team) then
                brain:AssignThreatAtPosition(Scenario.MasterChain._MASTERCHAIN_.Markers[ArmyBrains[i].Name].position,200,.005,'Overall')
            end
        end
    end
    ForkThread(muster,brain)
    local p = unit:GetPosition()
    local origin = {p[1],0,p[3]}
    ForkThread(surveyDefense,brain,unit)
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
    if not unit:CanPathTo({pos[1],0,pos[3]}) then return end
    local plan=unit.projects
    if plan and plan.placing and obstructed(unit:GetAIBrain(),unit,{pos[1],pos[3]}) then
        -- Reclaim the intruder before resuming the existing foundation.
        plan.placing.repair=site
        table.insert(plan.list,1,plan.placing)
        return
    end
    IssueRepair({unit},site)
end

-- Stop before resubmitting the project. A first interruption becomes
-- a repair, a second one releases the next site. Preserve unstarted orders.
local BUILD_MOBILE,RECLAIM,REPAIR=8,19,20
local function interrupt(group,unit)
    -- The engine releases the order queue before the death animation ends.
    if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
    local site=unit.underway
    -- A dead foundation stays in the world while the wreck settles.
    -- Treat the repair as having lost its target during that interval.
    if site and site:GetHealth()<=0 then site=nil end
    local job=unit:GetCommandQueue()[1]
    local scrapping=unit.scrapping
    unit.interrupting=true
    group:Stop()
    unit.interrupting=nil
    -- A stop can wake the retry before its timer. Only one of them
    -- may claim the next check, in the order the alert was processed.
    if job and job.commandType==RECLAIM and unit.retryCheck then
        if scrapping then ForkThread(unit.retryCheck) end
        unit.retryCheck=nil
    end
    if site and not site.retried and not site:BeenDestroyed() and site:GetFractionComplete()<1 then
        if unit.projects and unit.projects.spec and
           unit:GetAIBrain():GetCurrentUnits(categories.ENERGYPRODUCTION)==0 then
            unit.projects.brain.urgent=true
        end
        local pending=unit.projects
        -- If enemy scouts blocked the opening and no other factory
        -- remains, move the production site on the first interruption.
        if pending and pending.denied and pending.spec and table.getn(pending.list)==0 and
           site:GetBlueprint().BlueprintId==pending.spec.air and
           table.getn(pending.brain:GetListOfUnits(categories.FACTORY,false))==1 then
            unit.projects=nil
            IssueClearCommands({unit})
            if unit:CanPathTo(site:GetPosition()) then
                ForkThread(function()
                    coroutine.yield(2)
                    ForkThread(replaceFactory,unit,pending.brain,5)
                end)
            end
            return
        end
        site.retried=true
        ForkThread(resume,unit,site)
    elseif not site and job and job.commandType==REPAIR and unit.projects and unit.projects.spec then
        -- A repair can lose its target before the arm engages. Leave
        -- the next build for the following six-tick queue check.
        local pending=unit.projects
        ForkThread(function()
            coroutine.yield(7)
            if unit.projects==pending then nextProject(unit) end
        end)
    elseif site and site.retried and unit.projects then
        ForkThread(nextProject,unit)
    elseif not site and job and job.commandType==RECLAIM and unit.projects and not unit.resuming then
        -- Stop clears the active reclaim target. A crew interrupted on
        -- the way there instead returns to the idle assignment queue.
        if unit.projects.assigned and not scrapping then
            local plan=unit.projects
            if unit.workCheck then
                unit.onIdle=function()
                    if unit:BeenDestroyed() or unit.projects~=plan then return end
                    IssueClearCommands({unit})
                    unit.projects=nil
                    local spec=Commanders[ScenarioInfo.ArmySetup[plan.brain.Name].Faction]
                    restart(plan.brain,unit,spec,false,'ready')
                end
                return
            end
            IssueClearCommands({unit})
            unit.projects=nil
            local function reassign()
                local spec=Commanders[ScenarioInfo.ArmySetup[plan.brain.Name].Faction]
                if unit.freeAt and unit.freeAt==GetGameTick()+3 then
                    coroutine.yield(7)
                    restart(plan.brain,unit,spec,true,'interrupted')
                else
                    restart(plan.brain,unit,spec,false,'interrupted')
                end
            end
            ForkThread(reassign)
        else
            unit.processing=true
            ForkThread(nextProject,unit)
        end
    elseif not site and job and job.commandType==BUILD_MOBILE and unit.projects then
        table.insert(unit.projects.list,1,unit.projects.placing or {id=job.blueprintId,at={job.x,job.z,0}})
        ForkThread(nextProject,unit)
    end
end

function Alert(brain,unit)
    local origin=unit:GetPosition()
    local home={origin[1],origin[2],origin[3]}
    local range=unit:GetBlueprint().Weapon[1].MaxRadius
    local function close(foe,radius)
        if not foe or foe:BeenDestroyed() then return false end
        local p=foe:GetPosition()
        return VDist2(home[1],home[3],p[1],p[3])<=radius
    end
    local limit=unit:GetBlueprint().Defense.SurfaceThreatLevel*.5
    coroutine.yield(2)
    while not unit:BeenDestroyed() and unit:GetHealth()>0 do
        if close(unit,26) and brain:GetNumUnitsAroundPoint(categories.LAND*categories.MOBILE-categories.SCOUT,home,range,'Enemy')>0 then
            local site=unit.underway
            local group=brain:MakePlatoon('','')
            brain:AssignUnitsToPlatoon(group,{unit},'Support','None')
            unit.platoonTick=GetGameTick()
            interrupt(group,unit)
            local foe
            -- Prioritize artillery, then other land units, before including
            -- commanders and buildings in a general defense search.
            local troops=categories.MOBILE*categories.LAND-categories.COMMAND
            for _,pool in ipairs({categories.INDIRECTFIRE,troops,categories.ALLUNITS}) do
                local target=group:FindClosestUnit('Support','Enemy',true,pool)
                if close(target,range*1.5) then foe=target break end
            end
            if foe then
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
                    if not site or not holding() then
                        local gun=unit:GetWeapon(1)
                        if site or unit.projects or unit.underway or gun:WeaponHasTarget() then
                            interrupt(group,unit)
                        -- Easy resets the idle scan on each release.
                        elseif not unit.released or ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy' then
                            IssueClearCommands({unit})
                            unit.released=true
                        end
                    end
                end
            end
        end
        coroutine.yield(2)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
        -- The return check follows the perimeter check by one tick.
        -- The support party appends both orders after pool assignments.
        local position=unit:GetPosition()
        while VDist2(home[1],home[3],position[1],position[3])>40 do
            unit.recalled=true
            ForkThread(function()
                IssueStop({unit})
                IssueMove({unit},home)
            end)
            coroutine.yield(70)
            if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
        end
        if unit.recalled then
            unit.recalled=nil
            IssueClearCommands({unit})
        end
        coroutine.yield(2)
        -- Idle work is sampled one tick after the return check. A
        -- rejected reclaim does not start its own construction check.
        if not unit:BeenDestroyed() and unit.onIdle and unit:IsIdleState() then watchWork(unit) end
        coroutine.yield(2)
    end
end
