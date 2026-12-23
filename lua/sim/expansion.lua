-- Survey the nearest unused deposit from the exit of the production line.
local function prospect(brain,unit,spec)
    local p=unit:GetPosition()
    local id=spec.extractor
    local site=brain:FindPlaceToBuild('T1Resource',id,{},true,unit,'Enemy',p[1],p[3],5)
    if not site then return false end
    local at={site[1]+p[1],site[2]+p[3],0}
    IssueClearCommands({unit})
    unit.forwardSite=at
    brain:BuildStructure(unit,id,at,false)
    return true
end

-- A forward team claims an off-axis start only once. Keep the marker
-- traversal order as the tie breaker for equidistant starts.
local function nextBase(brain)
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    local base=markers[brain.Name].position
    local best
    brain.claimed=brain.claimed or {}
    for name,marker in markers do
        if string.sub(name,1,5)=='ARMY_' and not brain.claimed[name] then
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

local function probe(brain,unit,spec)
    local target=nextBase(brain)
    if not target then return end
    brain.claimed[target.name]=true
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
    -- Pick a forward construction plan, then let the brain place each site.
    -- Only the basic guard and factory plan is implemented.
    local plans={{gun,plant}}
    local layout=plans[Random(1,table.getn(plans))]
    IssueClearCommands({unit})
    for _,job in ipairs({{'Battery',spec.guard},{'Workshop',spec.land}}) do
        local at=brain:FindPlaceToBuild(job[1],job[2],layout,false,unit,nil,x,z)
        if at then
            brain:BuildStructure(unit,job[2],at,false)
            if job[2]==spec.guard then unit.forwardSite=at end
        end
    end
end

local function continueBuild(brain,unit,id)
    if not unit.forwardSite or unit:BeenDestroyed() then return end
    IssueClearCommands({unit})
    local goal=unit.forwardSite
    if unit:CanPathTo({goal[1],0,goal[2]}) then brain:BuildStructure(unit,id,goal,false) end
end

-- A completed extractor frees the engineer to claim another deposit.
-- A rejected build leaves the engineer idle. Dispatch a fresh survey
-- on the fourth tick, after other engineers have made their claims.
local function expand(unit,spec)
    local brain=unit:GetAIBrain()
    local plans={prospect}
    local job=plans[Random(1,table.getn(plans))]
    if not job(brain,unit,spec) then return end
    continueBuild(brain,unit,spec.extractor)
    coroutine.yield(5)
    if not unit:BeenDestroyed() and unit:IsIdleState() then
        ForkThread(expand,unit,spec)
    end
end

local function task(unit,spec)
    local brain=unit:GetAIBrain()
    local pumping=prospect(brain,unit,spec)
    if pumping then
        unit.advance=function(unit)
            expand(unit,spec)
        end
    else
        probe(brain,unit,spec)
    end
    local job=pumping and spec.extractor or spec.guard
    if unit.forwardSite then
        coroutine.yield(60)
        if not unit.forwardSite or unit:BeenDestroyed() then return end
        continueBuild(brain,unit,job)
        ForkThread(continueBuild,brain,unit,job)
    end
end

function Deploy(unit,station)
    local brain=station:GetAIBrain()
    local army=ScenarioInfo.ArmySetup[brain.Name]
    if army.Human then return end
    station.delivered=(station.delivered or 0)+1
    local spec=Commanders[army.Faction]
    local easy=army.AIPersonality=='easy'
    if station.delivered>3 then return end
    -- Send up to two advance parties when the survey found no deposits.
    local survey=table.getn(brain.expansion or {})==0
    local explore=survey or station.delivered==1 or (station.delivered==2 and nextBase(brain))
    if not easy and explore then
        local plans={task}
        ForkThread(plans[Random(1,table.getn(plans))],unit,spec)
    end
    local advance=station.delivered==1 or station.delivered==2 and explore
    ForkThread(function()
        coroutine.yield((not easy and advance) and 20 or 39)
        if station:BeenDestroyed() then return end
        local orders={spec.engineer}
        IssueBuildFactory({station},orders[Random(1,table.getn(orders))],1)
    end)
end
