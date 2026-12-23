if ScenarioInfo.Options.BasinWatch or ScenarioInfo.Options.BasinOpponent then
    import('/maps/basin/watch.lua').AssignComputers()
end

-- Quarry uses Delta's starting positions and 64 resource deposits.
-- Both installations load this custom map. Each provides its own army initialization.
function OnPopulate()
    local positions = Scenario.MasterChain._MASTERCHAIN_.Markers
    for index, name in ipairs(ListArmies()) do
        local pos = positions[name].position
        SetArmyStart(name, pos[1], pos[3])
    end
    import('/lua/sim/ScenarioUtilities.lua').InitializeArmies()
end

local function side(brain)
    return ScenarioInfo.ArmySetup[brain.Name].Team-1
end

local function finish(winner)
    local tick=GetGameTick()
    Sync.GameResult={}
    for i,brain in ipairs(ArmyBrains) do
        local outcome=winner==0 and 'draw' or side(brain)==winner and 'victory' or 'defeat'
        table.insert(Sync.GameResult,{i,outcome})
        LOG('DELTA result '..i..' '..outcome..' '..tick)
    end
    LOG('BASIN victory '..winner..' at '..tick)
    Sync.GameEnded=true
    EndGame()
end

local function score()
    local last={-1,-1}
    while true do
        coroutine.yield(1)
        local points={0,0}
        for _,brain in ipairs(ArmyBrains) do
            local team=side(brain)
            for _,u in ipairs(brain:GetListOfUnits(categories.MASSEXTRACTION,false)) do
                if u:GetFractionComplete()==1 and u:GetHealth()>0 then
                    points[team]=points[team]+1
                end
            end
        end
        if points[1]~=last[1] or points[2]~=last[2] then
            LOG('QUARRY score '..points[1]..' '..points[2]..' at '..GetGameTick())
            last=points
        end
        if points[1]>=16 or points[2]>=16 then
            finish(points[1]==points[2] and 0 or points[1]>points[2] and 1 or 2)
            return
        end
    end
end

function OnStart()
    ForkThread(score)
end
