if ScenarioInfo.Options.BasinWatch then
    import('/maps/basin/watch.lua').AssignComputers()
end

-- A short 8v8 battle on the March Front layout. Count each completed
-- mobile unit independently so reinforcements cannot mask a loss.
local march=import('/maps/march/march_script.lua')
OnPopulate=march.OnPopulate

local function side(brain)
    return ScenarioInfo.ArmySetup[brain.Name].Team-1
end

local function finish(winner)
    local tick=GetGameTick()
    Sync.GameResult={}
    for index,brain in ipairs(ArmyBrains) do
        local result=winner==0 and 'draw' or side(brain)==winner and 'victory' or 'defeat'
        table.insert(Sync.GameResult,{index,result})
        LOG('DELTA result '..index..' '..result..' '..tick)
    end
    LOG('BASIN victory '..winner..' at '..tick)
    Sync.GameEnded=true
    EndGame()
end

local function watch()
    local previous={}
    while true do
        local alive={}
        for index,brain in ipairs(ArmyBrains) do
            for _,u in ipairs(brain:GetListOfUnits(categories.MOBILE,false)) do
                local key=u:GetEntityId()
                if u:GetHealth()>0 and (previous[key] or u:GetFractionComplete()==1) then
                    alive[key]={army=index,id=u:GetBlueprint().BlueprintId}
                end
            end
        end
        local losses={}
        for key,unit in previous do
            if not alive[key] then
                LOG('FIRSTBLOOD loss '..unit.army..' '..key..' '..unit.id..' at '..GetGameTick())
                losses[side(ArmyBrains[unit.army])]=true
            end
        end
        if losses[1] or losses[2] then
            finish(losses[1] and (losses[2] and 0 or 2) or 1)
            return
        end
        previous=alive
        coroutine.yield(1)
    end
end

function OnStart()
    march.SetStride()
    ForkThread(watch)
end
