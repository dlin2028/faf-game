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

local function probe(brain,unit,spec,profile)
    local options={}
    for _, enemy in ipairs(ArmyBrains) do
        if IsEnemy(brain:GetArmyIndex(),enemy:GetArmyIndex()) then
            table.insert(options,enemy)
        end
    end
    if table.getn(options)==0 then return end
    -- Survey the first enemy start and keep a fallback for blocked sites.
    local fallback=options[Random(1,profile=='rush' and 1 or table.getn(options))]
    local markers=Scenario.MasterChain._MASTERCHAIN_.Markers
    local target=markers[options[1].Name] or markers[fallback.Name]
    if not target then return end
    local x,z=target.position[1],target.position[3]
    local layout={{{'Battery'},{x,z-1,0}},{{'Workshop'},{x-1,z+4,0}}}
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

local function task(unit,spec,profile)
    local brain=unit:GetAIBrain()
    local pumping=prospect(brain,unit,spec)
    if not pumping then probe(brain,unit,spec,profile) end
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
    if station.delivered>2 then return end
    -- Keep the second engineer local if the initial survey found no deposits.
    local explore=station.delivered==1 or table.getn(brain.expansion or {})==0
    if not easy and explore then
        local plans={task}
        ForkThread(plans[Random(1,table.getn(plans))],unit,spec,army.AIPersonality)
    end
    ForkThread(function()
        coroutine.yield((station.delivered==2 or easy) and 39 or 20)
        if station:BeenDestroyed() then return end
        local orders={spec.engineer}
        IssueBuildFactory({station},orders[Random(1,table.getn(orders))],1)
    end)
end
