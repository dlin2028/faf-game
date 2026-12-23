-- The economy samples and periodic site survey have independent clocks.
-- A deposit can be taken between a survey and the next construction order.
local function deposits(brain,radius)
    local spec=Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction]
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    local home=markers[brain.Name].position
    for _,m in markers do
        if m.resource and m.type=='Mass' then
            local p=m.position
            local dx,dz=p[1]-home[1],p[3]-home[3]
            if dx*dx+dz*dz<radius*radius and brain:CanBuildStructureAt(spec.extractor,p) then return true end
        end
    end
    return false
end

-- The first survey phase runs before engineer rollout. Join the next
-- cycle when the first factory opens. Sample the local threat on a
-- separate phase of the same clock.
local function monitor(brain)
    brain.samples={}
    local slot=1
    local period=brain.buildPriority==100 and 59 or 58
    local survey=28
    local perimeter=49
    while perimeter<GetGameTick() do perimeter=perimeter+period end
    while survey<GetGameTick() do survey=survey+period end
    while true do
        brain.samples[slot]={brain:GetEconomyIncome('MASS'),brain:GetEconomyRequested('MASS'),
                             brain:GetEconomyIncome('ENERGY'),brain:GetEconomyRequested('ENERGY')}
        slot=math.mod(slot,50)+1
        if GetGameTick()==perimeter then
            brain.hasYard=brain:GetCurrentUnits(categories.FACTORY)>0
            local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
            brain.hostile=brain:GetThreatAtPosition(home,10,true,'AntiSurface')>0
            perimeter=perimeter+period
        end
        if GetGameTick()==survey then
            brain.mine=deposits(brain,150)
            brain.distant=brain.mine or deposits(brain,250)
            survey=survey+period
        end
        coroutine.yield(2)
    end
end

-- Compare income to requests over five seconds of simulation. Equal
-- priority projects enter the same draw, with power before extraction.
local function efficiency(brain)
    local m,mc,e,ec=0,0,0,0
    for _,v in ipairs(brain.samples) do
        m,mc,e,ec=m+v[1],mc+v[2],e+v[3],ec+v[4]
    end
    if mc==0 or ec==0 then return 0,0,0 end
    return m/mc,e/ec,m*10/table.getn(brain.samples)
end

local function needsPower(brain)
    local rm,re=efficiency(brain)
    return rm>.8 and re>.5 and rm<2 and re<1.4
end

-- Scan a contested site before placing a structure, then repeat after
-- pathfinding. Even an order rejected by the engine (e.g. trying to
-- reclaim a commander) participates in target point selection.
local function clearSite(brain,unit,position)
    local near=brain:GetUnitsAroundPoint(categories.STRUCTURE+categories.LAND*categories.MOBILE,
                                          position,10,'Enemy')
    local blocked=false
    for _,other in ipairs(near) do
        if other:GetHealth()>0 then
            if EntityCategoryContains(categories.STRUCTURE+categories.DIRECTFIRE+categories.SCOUT,other) then
                IssueCapture({unit},other)
            else
                IssueReclaim({unit},other)
            end
            blocked=true
        end
    end
    return blocked
end

local function world(goal)
    return {goal[1],GetSurfaceHeight(goal[1],goal[2]),goal[2]}
end

local function contest(unit,interrupted)
    if unit.reserved==GetGameTick() then return end
    if not unit.forwardSite or unit:BeenDestroyed() or unit:GetHealth()<=0 or (not interrupted and not unit:IsIdleState()) then return end
    local pos=world(unit.forwardSite)
    IssueClearCommands({unit})
    if unit:CanPathTo(pos) then
        local brain=unit:GetAIBrain()
        if not clearSite(brain,unit,pos) and unit.towerPlan then
            brain:BuildStructure(unit,unit.towerPlan,unit.forwardSite,false)
        end
    end
end

-- Survey the nearest unused deposit from the exit of the production line.
local function prospect(brain,unit,spec)
    local p=unit:GetPosition()
    local id=spec.extractor
    local site=brain:FindPlaceToBuild('T1Resource',id,{},true,unit,'Enemy',p[1],p[3],5)
    if not site then return false end
    local at={site[1]+p[1],site[2]+p[3],0}
    IssueClearCommands({unit})
    unit.forwardSite=at
    clearSite(brain,unit,world(at))
    brain:BuildStructure(unit,id,at,false)
    return true
end

-- A forward team claims an off-axis start only once. Keep the marker
-- traversal order as the tie breaker for equidistant starts.
local function nextBase(brain,exclude)
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    local base=markers[brain.Name].position
    local best
    brain.claimed=brain.claimed or {}
    for name,marker in markers do
        if name~=exclude and string.sub(name,1,5)=='ARMY_' and not brain.claimed[name] then
            local point=marker.position
            local dx,dz=point[1]-base[1],point[3]-base[3]
            if dx~=0 and dz~=0 and IsEnemy(brain:GetArmyIndex(),tonumber(string.sub(name,6))) then
                local dist=dx*dx+dz*dz
                if not best or dist<best.dist then
                    best={name=name,position=point,dist=dist}
                end
            end
        end
    end
    return best
end

-- When the expansion teams are away, a spare engineer searches the
-- area around home. Patrol between the nearest and most distant objects
-- outside its immediate reach while either resource is in demand.
local function gather(brain,unit,patrol)
    local base=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local x,z=base[1],base[3]
    local objects=GetReclaimablesInRect(x-100,z-100,x+100,z+100)
    if not objects then return end
    if not patrol then IssueClearCommands({unit}) end
    if brain:GetEconomyStoredRatio('MASS')>=.9 and brain:GetEconomyStoredRatio('ENERGY')>=.9 then return end
    local here=unit:GetPosition()
    local near,far,lo,hi=nil,nil,nil,0
    for _,object in objects do
        local p=object:GetPosition()
        local dx,dz=p[1]-here[1],p[3]-here[3]
        local r=dx*dx+dz*dz
        if r>4 and (not lo or r<lo) then near,lo=p,r end
        if r>4 and r>hi then far,hi=p,r end
    end
    if near then
        local party=patrol or brain:MakePlatoon('','')
        if not patrol then brain:AssignUnitsToPlatoon(party,{unit},'Support','None') end
        party:Stop()
        party:Patrol(near)
        party:Patrol(far)
        coroutine.yield(344)
        if brain:PlatoonExists(party) then
            gather(brain,unit,party)
        end
    end
end

local function probe(brain,unit,spec,scan)
    local target=nextBase(brain)
    if not target then return end
    if (brain.advanceParties or 0)>=2 or (table.getn(brain.expansion or {})>0 and
        brain:GetThreatAtPosition(target.position,2,true,'StructuresNotMex')>0) then
        return gather(brain,unit)
    end
    brain.advanceParties=(brain.advanceParties or 0)+1
    brain.claimed[target.name]=unit
    -- Nearby outposts can dispatch a scout independently of home.
    -- Distance here is squared and measured between base centers.
    -- The air opening draws between two expansion schedules. Both
    -- start with a sentry, but the scouting rounds have different phases.
    if scan then
        brain.enemyBases=brain:GetThreatsAroundPosition(target.position,16,true,'StructuresNotMex')
    end
    local adaptive=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='adaptive'
    local varied=brain.buildPriority==100 or adaptive
    local draw=Random(1,varied and 2 or 1)
    brain.stations=brain.stations or {MAIN=brain.buildPriority==100 and 'air' or 'land'}
    brain.stations[target.name]=varied and draw or 'rush'
    -- The outpost checks its guard before sending individual scouts.
    -- It can claim vehicles that are still leaving the home factory.
    if brain.mobilize and target.dist<100*100 then
        ForkThread(function()
            coroutine.yield(varied and draw==1 and 2 or 3)
            while true do
                brain.mobilize(target.position)
                coroutine.yield(50)
            end
        end)
    end
    if brain.dispatch and target.dist<100*100 then
        ForkThread(function()
            local delay=12
            if adaptive then
                delay=draw==1 and 12 or 14
            elseif brain.buildPriority==100 then
                delay=draw==1 and 14 or 11
            end
            coroutine.yield(delay)
            while true do
                brain.dispatch()
                coroutine.yield(50)
            end
        end)
    end
    brain.outpost=brain.outpost or target.position
    local x,z=target.position[1],target.position[3]
    local gun,plant={{'Battery'}},{{'Workshop'}}
    for d=1,5,2 do
        for offset=0,4,2 do
            local sign=offset==4 and 1 or -1
            table.insert(gun,{x+offset,z+sign*d,0})
            table.insert(gun,{x+offset,z-sign*d,0})
        end
    end
    for _,o in ipairs({{-1,4},{-5,0},{3,-6},{3,6},{7,0},{7,-2},{7,2},{-5,-8},{11,0}}) do
        table.insert(plant,{x+o[1],z+o[2],0})
    end
    local layout={gun,plant}
    IssueClearCommands({unit})
    for _,job in ipairs({{'Battery',spec.guard},{'Workshop',spec.land}}) do
        local at=brain:FindPlaceToBuild(job[1],job[2],layout,false,unit,nil,x,z)
        if at then
            clearSite(brain,unit,world(at))
            brain:BuildStructure(unit,job[2],at,false)
            if job[2]==spec.guard then
                unit.forwardSite=at
                unit.contest=contest
                unit.towerPlan=spec.guard
            elseif unit.forwardSite then
                unit.afterTower=at
            end
        end
    end
end

-- One outstanding inactivity check per worker. Jobs can change while
-- the engineer is busy. Keep the original timer across that transition.
local function idleCheck(unit)
    coroutine.yield(5)
    while not unit:BeenDestroyed() and
          (unit:IsUnitState('Building') or unit:IsUnitState('Repairing')) do
        coroutine.yield(30)
    end
    unit.checking=nil
    if not unit:BeenDestroyed() and unit.advance and unit.forwardSite and unit:IsIdleState() then
        ForkThread(unit.advance,unit)
    end
end

local function continueBuild(brain,unit,id)
    if not unit.forwardSite or unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
    IssueClearCommands({unit})
    local goal=unit.forwardSite
    local position=world(goal)
    if not unit:CanPathTo(position) or clearSite(brain,unit,position) then return end
    brain:BuildStructure(unit,id,goal,false)
    if unit.advance and not unit.checking then
        unit.checking=true
        ForkThread(idleCheck,unit)
    end
end

-- If another army won the race to a deposit, offer the allied site a
-- repair. Native repair tasks also handle a pump that has just finished.
function Assist(unit,goal)
    if unit:BeenDestroyed() then return end
    local p={goal[1],GetSurfaceHeight(goal[1],goal[2]),goal[2]}
    local brain=unit:GetAIBrain()
    local allies=brain:GetUnitsAroundPoint(categories.MASSEXTRACTION,p,1,'Ally')
    if allies[1] then
        IssueClearCommands({unit})
        if unit:CanPathTo(p) then IssueRepair({unit},allies[1]) end
    end
end

function PowerSite(brain,unit,spec,rollout)
    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local slots={{'Dynamo'}}
    if not rollout and brain:GetCurrentUnits(categories.FACTORY*categories.AIR)>0 then
        table.insert(slots,{home[1]-6,home[3]+3,0})
    end
    for dx=-6,-2,2 do
        table.insert(slots,{home[1]+dx,home[3]-5,0})
        table.insert(slots,{home[1]+dx,home[3]+5,0})
    end
    table.insert(slots,{home[1],home[3]-3,0})
    table.insert(slots,{home[1],home[3]+3,0})
    if not rollout and (not unit.advance or EntityCategoryContains(categories.COMMAND,unit)) then
        table.insert(slots,{home[1]-10,home[3]+3,0})
    end
    return brain:FindPlaceToBuild('Dynamo',spec.generator,{slots},false,unit)
end

local function reinforce(brain,unit,spec,rollout,afterPower)
    local pos=PowerSite(brain,unit,spec,rollout)
    if not pos then return end
    IssueClearCommands({unit})
    unit.forwardSite=pos
    clearSite(brain,unit,world(pos))
    brain:BuildStructure(unit,spec.generator,pos,false)
    if rollout then coroutine.yield(60) end
    continueBuild(brain,unit,spec.generator)
    if afterPower then unit.advance=afterPower end
end

-- A completed extractor frees the engineer to claim another deposit.
-- A rejected build leaves the engineer idle. Dispatch a fresh survey
-- on the fourth tick, after other engineers have made their claims.
local function expand(unit,spec)
    local brain=unit:GetAIBrain()
    local plans={}
    local workers=brain.powerCrew or {}
    brain.powerCrew=workers
    local count=0
    for worker in pairs(workers) do
        if worker==unit or worker:BeenDestroyed() then
            workers[worker]=nil
        else
            count=count+1
        end
    end
    if needsPower(brain) and count<2 then table.insert(plans,reinforce) end
    if brain.mine then table.insert(plans,prospect) end
    if table.getn(plans)==0 then plans={probe} end
    local job=plans[Random(1,table.getn(plans))]
    ForkThread(function()
        if job==probe then
            brain.tenders=brain.tenders-1
            unit.advance=nil
            unit.forwardSite=nil
            probe(brain,unit,spec)
            continueBuild(brain,unit,spec.guard)
            return
        end
        if job==reinforce then
            workers[unit]=true
            reinforce(brain,unit,spec)
            return
        end
        if not prospect(brain,unit,spec) then return end
        continueBuild(brain,unit,spec.extractor)
    end)
end

local function task(unit,spec,scan)
    local brain=unit:GetAIBrain()
    local survey=brain.mine~=false or ((brain.advanceParties or 0)>=2 and brain.distant)
    local pumping=survey and prospect(brain,unit,spec)
    if pumping then
        brain.tenders=(brain.tenders or 0)+1
        unit.advance=function(unit)
            expand(unit,spec)
        end
    else
        probe(brain,unit,spec,scan)
    end
    local job=pumping and spec.extractor or spec.guard
    if unit.forwardSite then
        coroutine.yield(60)
        if not unit.forwardSite or unit:BeenDestroyed() then return end
        continueBuild(brain,unit,job)
        if table.getn(unit:GetCommandQueue())>0 then
            ForkThread(continueBuild,brain,unit,job)
        end
    end
end

function Survey(brain)
    if not brain.samples then ForkThread(monitor,brain) end
end

-- A blocked enemy start can become a viable outpost while a worker
-- is rolling out or waiting for another assignment.
local function vacant(brain)
    if brain.advanceParties or brain.outpost or brain.mine or table.getn(brain.expansion or {})==0 then return false end
    local target=nextBase(brain)
    return target and brain:GetThreatAtPosition(target.position,2,true,'StructuresNotMex')<=0
end

local function dispatch(brain,unit,spec)
    local jobs={probe}
    local first=jobs[Random(1,table.getn(jobs))]
    ForkThread(function()
        first(brain,unit,spec,true)
        continueBuild(brain,unit,spec.guard)
    end)
end

local RECLAIM=19
local function reserveYard(brain,unit,id,at,delay)
    unit.reserved=GetGameTick()
    unit.towerPlan=id
    unit.forwardSite=at
    unit.contest=contest
    IssueClearCommands({unit})
    clearSite(brain,unit,world(at))
    brain:BuildStructure(unit,id,at,false)
    if delay then coroutine.yield(60) end
    if delay and (unit:BeenDestroyed() or unit:IsUnitState('Building')) then return end
    -- Inspect the queue before continueBuild replaces it. A reclaim
    -- already schedules its own path check, even if the target is gone.
    local prior=delay and unit:GetCommandQueue()[1]
    continueBuild(brain,unit,id)
    if delay then
        local order=unit:GetCommandQueue()[1]
        if not unit.cleared and order and prior and prior.commandType~=RECLAIM then
            ForkThread(continueBuild,brain,unit,id)
        end
        coroutine.yield(5)
        -- An idle worker can take over a forward site after a later
        -- perimeter survey frees it. Stop polling when it receives work.
        local function check(delayed)
            if unit:BeenDestroyed() or unit:GetHealth()<=0 or not unit:IsIdleState() then return end
            if vacant(brain) then
                unit.forwardSite=nil
                local spec=Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction]
                if delayed then dispatch(brain,unit,spec) else ForkThread(dispatch,brain,unit,spec) end
            else
                ForkThread(function()
                    coroutine.yield(50)
                    check(true)
                end)
            end
        end
        check(false)
    end
end

-- Idle builders recheck the footprint from their current position.
-- A hangar reservation uses only the inner ring of candidate sites.
local function reserveNearby(brain,worker,id,inner)
    local here=worker:GetPosition()
    local slots={{'Workshop'},{-1,4,0},{-3,4,0},{-1,-8,0},{7,0,0}}
    if not inner then
        table.insert(slots,{9,2,0})
        table.insert(slots,{3,6,0})
    end
    local pos=brain:FindPlaceToBuild('Workshop',id,{slots},true,worker,nil,here[1],here[3])
    if not pos then return false end
    reserveYard(brain,worker,id,{here[1]+pos[1],here[3]+pos[2],0},false)
    return true
end

local function reservingFlak(brain,worker,spec)
    for _,other in ipairs(brain.garrison or {}) do
        if other~=worker and not other:BeenDestroyed() and other.towerPlan==spec.flak
           and (other.forwardSite or other.underway) then return true end
    end
    return false
end

local standby
-- A worker on the assembly rail reserves the site before rollout.
-- A worker already at home can start the path check on the same tick.
-- A third engineer can reserve a radar or a home defense as it rolls
-- off the line. Let the engine finish the initial approach to that site.
local function tower(brain,unit,blueprint,rollout,reserve)
    local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
    local spec=Commanders[ScenarioInfo.ArmySetup[brain.Name].Faction]
    if reserve and blueprint==spec.radar then
        unit.advance=function(worker)
            worker.advance=nil
            worker.forwardSite=nil
            standby(brain,worker,spec,'radar')
        end
    elseif blueprint==spec.flak then
        unit.advance=function(worker)
            worker.advance=nil
            worker.forwardSite=nil
            local m,e=efficiency(brain)
            if m>1.5 and e>1.1 and brain:GetCurrentUnits(categories.FACTORY)<2 then
                brain.reservingAir=worker
                local jobs={spec.air}
                local id=jobs[Random(1,table.getn(jobs))]
                ForkThread(function()
                    -- While a hangar is reserved the other worker can
                    -- only choose a land factory. Release failed sites too.
                    local reserved=reserveNearby(brain,worker,id,true)
                    if reserved then coroutine.yield(11) end
                    if brain.reservingAir==worker then brain.reservingAir=nil end
                    if reserved and not worker:BeenDestroyed() and worker:GetHealth()>0 and worker:IsIdleState() then
                        tower(brain,worker,spec.flak,false,true)
                    end
                end)
            elseif m>=1 and e>1.05 and brain:GetCurrentUnits(categories.RADAR)==0 then
                tower(brain,worker,spec.radar,false,true)
            end
        end
    end
    unit.contest=contest
    unit.towerPlan=blueprint
    local ids={blueprint}
    local id=ids[Random(1,table.getn(ids))]
    ForkThread(function()
        -- Score the small-structure lattice against the army start,
        -- even while the worker is on the factory rail.
        local sites={{'Defense'}}
        for dx=-30,30,2 do
            for dz=-29,29,2 do
                table.insert(sites,{home[1]+dx,home[3]+dz,0})
            end
        end
        local at=brain:FindPlaceToBuild('Defense',id,{sites},false,nil,nil,home[1],home[3])
        if not at then return end
        IssueClearCommands({unit})
        unit.forwardSite=at
        clearSite(brain,unit,world(at))
        brain:BuildStructure(unit,id,at,false)
        if not rollout then continueBuild(brain,unit,id) end
    end)
end

local function workshop(brain,unit,id,reserve)
    local here=unit:GetPosition()
    if ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy' then
        local home=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
        local slots={{'Workshop'},{home[1],home[3]-8,0},{home[1]+7,home[3]+1,0},{home[1]+7,home[3]-1,0},{home[1]-5,home[3]+1,0}}
        local at=brain:FindPlaceToBuild('Workshop',id,{slots},false,unit)
        if at then return reserveYard(brain,unit,id,at,not reserve) end
    end
    local slots={{'Workshop'},{-1,-8,0},{-3,-8,0},{-1,8,0},{7,0,0},{-9,0,0},{-3,-12,0},{13,2,0},{3,6,0}}
    if reserve and brain:GetCurrentUnits(categories.FACTORY)>0 then
        table.insert(slots,2,{-3,4,0})
        if (brain.advanceParties or 0)>1 then table.insert(slots,2,{-5,0,0}) end
    end
    local offset=brain:FindPlaceToBuild('Workshop',id,{slots},true,unit,nil,here[1],here[3])
    if offset then
        local at={here[1]+offset[1],here[3]+offset[2],0}
        reserveYard(brain,unit,id,at,not reserve)
    end
end

local function addHangar(brain)
    local mass,energy,income=efficiency(brain)
    return mass>1 and energy>1.1 and income>6 and brain:GetCurrentUnits(categories.FACTORY)==1
       and table.getn(brain:GetListOfUnits(categories.FACTORY*categories.AIR,false))==0
end

local function chooseYard(brain,unit,jobs)
    if table.getn(jobs)>1 and table.getn(brain:GetListOfUnits(categories.FACTORY*categories.LAND,false))>1 then
        -- Reserve the hangar only once. Run the remaining assignment
        -- after the active reclaimers have checked their targets.
        local hangar=table.getn(brain:GetListOfUnits(categories.FACTORY*categories.AIR,false))>0
        jobs={hangar and jobs[1] or jobs[2]}
        local id=jobs[Random(1,table.getn(jobs))]
        ForkThread(function() ForkThread(workshop,brain,unit,id,true) end)
        return
    end
    ForkThread(workshop,brain,unit,jobs[Random(1,table.getn(jobs))],true)
end

-- Give the home crew a full economy sample before committing to a tower.
local function defend(brain,unit,spec)
    coroutine.yield(50)
    if unit:BeenDestroyed() then return end
    local easy=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy'
    local mass,energy=efficiency(brain)
    if not easy and vacant(brain) then return dispatch(brain,unit,spec) end
    if easy and addHangar(brain) then
        return chooseYard(brain,unit,{spec.air})
    end
    -- Keep the only remaining worker on home defense.
    local lone=brain.advanceParties and brain:GetCurrentUnits(categories.FACTORY)>0 and
               brain:GetCurrentUnits(categories.ENGINEER-categories.COMMAND)==1
    if mass>1.5 and energy>1.1 and not easy and not lone and (CanRetry(brain) or brain.advanceParties) then
        return chooseYard(brain,unit,brain.buildPriority==100 and {spec.land} or {spec.land,spec.air})
    end
    if needsPower(brain) then
        local plans={reinforce}
        local power=plans[Random(1,table.getn(plans))]
        if brain:GetCurrentUnits(categories.FACTORY)==1 and brain.hostile then
            ForkThread(function() ForkThread(power,brain,unit,spec) end)
        else
            ForkThread(power,brain,unit,spec)
        end
        return
    end
    if not easy and mass>=.8 and energy>=1.05 then
        return tower(brain,unit,spec.flak)
    end
    -- A new survey runs after builders already at work on the same
    -- beat. Reusing the original thread changes the shared random draw.
    local function rescan()
        coroutine.yield(50)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.underway or unit.forwardSite then return end
        local m,e=efficiency(brain)
        if m>.9 and e>1.2 then
            if m>1.5 and CanRetry(brain) then
                local yards={spec.land,spec.air}
                return ForkThread(workshop,brain,unit,yards[Random(1,2)],true)
            end
            if reservingFlak(brain,unit,spec) then
                ForkThread(rescan)
                return
            end
            tower(brain,unit,spec.flak)
        else
            ForkThread(rescan)
        end
    end
    local function check()
        coroutine.yield(50)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 then return end
        local m,e=efficiency(brain)
        if easy then
            if needsPower(brain) then
                local plans={reinforce}
                ForkThread(plans[Random(1,table.getn(plans))],brain,unit,spec)
                return
            end
            if m>1.5 and e>1.1 and brain:GetCurrentUnits(categories.FACTORY)>0 and
               table.getn(brain:GetListOfUnits(categories.FACTORY*categories.LAND,false))==0 then
                return chooseYard(brain,unit,{spec.land})
            end
            if addHangar(brain) then return chooseYard(brain,unit,{spec.air}) end
            local radar=m>=1 and e>=2 and brain:GetEconomyIncome('ENERGY')>15
                        and brain:GetCurrentUnits(categories.RADAR)==0
            if not radar and (brain.hasYard or m>0) then
                ForkThread(check)
                return
            end
        end
        if brain:GetCurrentUnits(categories.FACTORY)==0 and ((easy and not brain.hasYard) or HasSurplus(brain)) then
            return chooseYard(brain,unit,easy and {spec.land} or {spec.land,spec.air})
        end
        if easy then
            if m<1 or e<2 then return end
        elseif m<1.5 or e<1.5 then
            ForkThread(rescan)
            return
        end
        tower(brain,unit,spec.radar)
    end
    ForkThread(check)
end

-- Share the staffing check across all production lines in the army.
function TrainingEngineer(brain)
    for _,yard in ipairs(brain:GetListOfUnits(categories.FACTORY,false)) do
        if yard.product and not yard.product:BeenDestroyed() and EntityCategoryContains(categories.ENGINEER,yard.product) then
            return true
        end
    end
    return false
end

local function produce(station,brain,spec)
    if station:BeenDestroyed() then return end
    -- Keep the reservation after losing an advance party. Only living
    -- engineers count against the factory's staffing target.
    local count=0
    for _,worker in pairs(brain.claimed or {}) do
        if not worker:BeenDestroyed() and worker:GetHealth()>0 then count=count+1 end
    end
    local hands=brain:GetCurrentUnits(categories.ENGINEER-categories.COMMAND)-count
    local training=TrainingEngineer(brain)
    local orders={(hands>=3 or training) and spec.scout or spec.engineer}
    -- Contact promotes armor above scouting, but it still competes
    -- with engineers when the crew is below its target strength.
    local mass,energy=efficiency(brain)
    -- The hangar can add a fourth worker while the yard makes vehicles.
    if station:GetBlueprint().BlueprintId==spec.air then
        -- While the only land factory is still under construction the
        -- hangar supplies the builders for both production lines.
        local rebuilding=ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy'
            and brain:GetCurrentUnits(categories.FACTORY*categories.LAND)==0
            and table.getn(brain:GetListOfUnits(categories.FACTORY*categories.LAND,false))>0
        if hands>=(rebuilding and 6 or 4) or training then return end
        orders={spec.engineer}
    elseif ScenarioInfo.ArmySetup[brain.Name].AIPersonality=='easy' and orders[1]==spec.scout and brain:GetCurrentUnits(categories.SCOUT)>=4 then
        if spec==Commanders[1] then
            orders={'uel0106'}
        elseif brain:GetCurrentUnits(categories.INDIRECTFIRE)<2 then
            orders={'ual0103'}
        else
            orders={spec.tank}
        end
    elseif ScenarioInfo.ArmySetup[brain.Name].AIPersonality~='easy' and brain.hostile and mass>=.7 and energy>=1.05 then
        if hands>=3 then orders={} end
        table.insert(orders,spec.tank)
    end
    -- A completed vehicle can still block the rail. Let the native
    -- builder check decide when to take another production draw.
    if not brain:CanBuildPlatoon({{orders[1],1,1}},{station}) then
        ForkThread(function()
            coroutine.yield(20)
            produce(station,brain,spec)
        end)
        return
    end
    IssueBuildFactory({station},orders[Random(1,table.getn(orders))],1)
end

local function restock(station,brain,spec,explore)
    coroutine.yield(20)
    if explore or (brain.sent and GetGameTick()-brain.sent<20) then
        produce(station,brain,spec)
    else
        -- Schedule a second factory check after rollout. A single longer
        -- sleep changes the draw order relative to other working factories.
        ForkThread(function()
            coroutine.yield(20)
            produce(station,brain,spec)
        end)
    end
end

-- Check reserve engineers every 49 ticks. A new power job can preempt
-- the return trip from a defense order.
standby=function(brain,unit,spec,retry)
    while not unit:BeenDestroyed() and unit:GetHealth()>0 do
        coroutine.yield(50)
        if unit:BeenDestroyed() or unit:GetHealth()<=0 or unit.underway or unit.forwardSite then return end
        local m,e=efficiency(brain)
        if retry=='radar' and not CanRetry(brain) then
            ForkThread(standby,brain,unit,spec,retry)
            return
        elseif m>.8 and e>.5 and e<1.25 then
            local plans={reinforce}
            local function resume()
                unit.advance=nil
                unit.forwardSite=nil
                standby(brain,unit,spec)
            end
            ForkThread(plans[Random(1,table.getn(plans))],brain,unit,spec,false,resume)
            return
        elseif retry=='yard' and m>.9 and e>1.2 and brain:GetEconomyIncome('MASS')>.5 and
               brain:GetEconomyIncome('ENERGY')>15 and brain:GetCurrentUnits(categories.RADAR)==0 then
            tower(brain,unit,spec.radar,false,true)
            return
        elseif not retry and m>=1 and e>1.05 and table.getn(brain:GetListOfUnits(categories.FACTORY,false))>2 then
            tower(brain,unit,spec.flak,false,true)
            return
        elseif m>(retry and 1.1 or 1.5) and e>1.1 and (retry=='radar' or brain:GetCurrentUnits(categories.FACTORY)<2) then
            local function evaluate()
                local landOnly=brain.reservingAir or retry=='radar'
                local jobs=landOnly and {spec.land} or {spec.land,spec.air}
                local id=jobs[Random(1,table.getn(jobs))]
                -- Run the path query after the other builders' assignments.
                -- The path and idle checks wake on separate ticks.
                ForkThread(function()
                    if not reserveNearby(brain,unit,id) then return end
                    coroutine.yield(2)
                    coroutine.yield(4)
                    if unit:BeenDestroyed() or unit:GetHealth()<=0 or not unit:IsIdleState() then return end
                    unit.forwardSite=nil
                    local mass,energy=efficiency(brain)
                    if retry=='radar' and not CanRetry(brain) then
                        standby(brain,unit,spec,retry)
                    elseif mass>1 and energy>1.1 then
                        ForkThread(evaluate)
                    else
                        standby(brain,unit,spec,'yard')
                    end
                end)
            end
            evaluate()
            return
        elseif m>=1 and e>1.05 then
            -- A reservation counts even before its builder reaches the site.
            if reservingFlak(brain,unit,spec) then
                ForkThread(standby,brain,unit,spec,retry)
                return
            end
            tower(brain,unit,spec.flak,false,true)
            return
        elseif retry then
            ForkThread(standby,brain,unit,spec,'yard')
            return
        end
    end
end

function Deploy(unit,station)
    local brain=station:GetAIBrain()
    local army=ScenarioInfo.ArmySetup[brain.Name]
    if army.Human then return end
    station.delivered=(station.delivered or 0)+1
    local spec=Commanders[army.Faction]
    local recon=unit:GetBlueprint().BlueprintId==spec.scout
    if recon then
        brain.recon=brain.recon or {}
        table.insert(brain.recon,1,unit)
    end
    -- Send up to two advance parties when the survey found no deposits.
    local land=station:GetBlueprint().BlueprintId==spec.land
    local explore=land and (table.getn(brain.expansion or {})==0 or (army.AIPersonality~='easy' and
        (station.delivered==1 or (station.delivered==2 and nextBase(brain)))))
    if land and table.getn(brain.expansion or {})>0 then
        local base=nextBase(brain)
        -- A lost advance party frees its worker slot. Keep its marker
        -- reserved and send the replacement to the next unclaimed site.
        if base and brain.advanceParties and station.delivered>2 and
           brain:GetThreatAtPosition(base.position,2,true,'StructuresNotMex')<=0 then
            local active=0
            for _,worker in pairs(brain.claimed) do
                if not worker:BeenDestroyed() and worker:GetHealth()>0 then active=active+1 end
            end
            if active<brain.advanceParties then
                brain.advanceParties=active
                explore=true
            end
        end
        -- When the only forward site is contested, keep the first
        -- engineer in reserve. A second site permits a patrol instead.
        if base and not brain.outpost and not nextBase(brain,base.name) and
           brain:GetThreatAtPosition(base.position,2,true,'StructuresNotMex')>0 then
            explore=false
        end
    end
    local engineer=unit:GetBlueprint().BlueprintId==spec.engineer
    if engineer then
        local easy=army.AIPersonality=='easy'
        local mass,energy=efficiency(brain)
        local yards=brain:GetCurrentUnits(categories.FACTORY)
        local homeRadar=not easy and not brain.advanceParties and mass>.9 and energy>1.2 and
                        not CanRetry(brain) and brain:GetEconomyIncome('ENERGY')>15
        local radar=homeRadar or brain.advanceParties==1 and brain.basePriority==100 and
                    brain.buildPriority==98 and mass>1.5 and energy>1.5 and energy<2
        local expanding=not easy and table.getn(brain:GetListOfUnits(categories.FACTORY,false))>2
        -- A forward worker still building can support another yard.
        -- Include engineers who are absent from the home garrison.
        local assisting=false
        if not easy and mass>1.1 and energy>1.1 and not expanding and brain.advanceParties==1 then
            for _,worker in ipairs(brain:GetListOfUnits(categories.ENGINEER-categories.COMMAND,false)) do
                if worker.underway then assisting=true break end
            end
        end
        local funded=mass>=1 and CanRetry(brain)
        local buildingYard=not assisting and brain.advanceParties==1 and not funded and
                           table.getn(brain:GetListOfUnits(categories.FACTORY,false))>1
        local flak=(yards>1 or buildingYard or expanding) and mass>.8 and energy>1.05
        -- For engineers the power assignment outranks factories.
        local moreYards=yards<2 and ((not easy or yards==0) and (assisting or HasSurplus(brain)) or easy and addHangar(brain)
            or (not easy and yards==1 and funded and not needsPower(brain)))
        -- The local land limit includes unfinished factories. The
        -- income test counts completed yards and active builders.
        local ground=table.getn(brain:GetListOfUnits(categories.FACTORY*categories.LAND,false))
        local preferAir=(brain.buildPriority==99 and ground>2) or
                        (brain.buildPriority==100 and funded and ground>=2)
        if not easy and station.delivered>=3 and vacant(brain) then
            local plans={task}
            ForkThread(plans[Random(1,table.getn(plans))],unit,spec,true)
            explore=true
        elseif station.delivered==3 and moreYards and not easy and not brain.advanceParties and preferAir then
            local jobs={spec.air}
            ForkThread(workshop,brain,unit,jobs[Random(1,table.getn(jobs))])
            explore=true
        elseif station.delivered==3 and (radar or flak) then
            tower(brain,unit,flak and spec.flak or spec.radar,true)
            explore=true
        elseif station.delivered>3 and mass>1.1 and energy>1.1 and yards==1 and
               table.getn(brain:GetListOfUnits(categories.FACTORY*categories.LAND,false))>=2 then
            local jobs={spec.air}
            ForkThread(workshop,brain,unit,jobs[Random(1,table.getn(jobs))])
            explore=true
        elseif station.delivered>=3 and moreYards then
            local choices=brain.buildPriority==100 and {spec.land} or {spec.land,spec.air}
            if easy then choices={yards==0 and spec.land or spec.air} end
            local job=choices[Random(1,table.getn(choices))]
            ForkThread(workshop,brain,unit,job)
            explore=true
        elseif explore then
            local plans={task}
            ForkThread(plans[Random(1,table.getn(plans))],unit,spec)
        elseif land and easy and station.delivered<=2 and not brain.mine and table.getn(ArmyBrains)>4 then
            -- In large teams Easy patrols for salvage between bases.
            -- Keep small-team engineers in the home defense queue.
            local plans={gather}
            ForkThread(plans[Random(1,table.getn(plans))],brain,unit)
            explore=true
        else
            if needsPower(brain) then
                local plans={reinforce}
                local plan=plans[Random(1,table.getn(plans))]
                ForkThread(plan,brain,unit,spec,true)
                ForkThread(restock,station,brain,spec,true)
                return
            end
            brain.garrison=brain.garrison or {}
            table.insert(brain.garrison,unit)
            if station.delivered==3 or easy then
                ForkThread(defend,brain,unit,spec)
            elseif station.delivered>3 then
                ForkThread(standby,brain,unit,spec)
            end
        end
    end
    ForkThread(restock,station,brain,spec,(explore and engineer) or recon or EntityCategoryContains(categories.BOT,unit))
end

-- After a capture the base can run short of power even when a
-- completed reclaim temporarily pushes mass income above demand.
function PowerShortfall(brain)
    if not brain.samples then return false end
    local m,e=efficiency(brain)
    return m>.8 and e>.5 and e<1.25
end

function NeedsPower(brain)
    return brain.samples and needsPower(brain)
end
function HasSurplus(brain)
    if not brain.samples then return false end
    local m,e=efficiency(brain)
    if brain.garrison and brain.buildPriority==100 and brain:GetEconomyStoredRatio("MASS")<.05 then
        for _,member in ipairs(brain.garrison) do
            if not member:BeenDestroyed() and member.underway and EntityCategoryContains(categories.FACTORY,member.underway) then
                return false
            end
        end
    end
    -- A working garrison can support expansion with a smaller surplus.
    if m>1.1 and e>1.1 and brain.garrison then
        for _,member in ipairs(brain.garrison) do
            if not member:BeenDestroyed() and member.underway then return true end
        end
    end
    -- Fifty single-precision samples can put a balanced 3:2 ratio just above 1.5.
    return m>1.5+1e-5 and e>1.1
end

function CanRetry(brain)
    if not brain.samples then return false end
    -- Check both the request ratios and the mass per second available
    -- to each existing production line before reserving another one.
    local m,e,income=efficiency(brain)
    -- A worker traveling with a reservation contributes nothing
    -- until its arm engages a live factory under construction.
    local n=brain:GetCurrentUnits(categories.FACTORY)
    for _,worker in ipairs(brain:GetListOfUnits(categories.ENGINEER,false)) do
        local site=worker.underway
        if site and not site:BeenDestroyed() and site:GetHealth()>0 and
            worker:IsUnitState('Building') and EntityCategoryContains(categories.FACTORY,site) then
            n=n+1
        end
    end
    return m>=.9 and e>=1.1 and income>6*n
end
