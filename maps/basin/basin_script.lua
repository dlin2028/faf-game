-- Both installations load this custom map. Each provides its own army initialization.
function OnPopulate()
    local positions = Scenario.MasterChain._MASTERCHAIN_.Markers
    for index, name in ipairs(ListArmies()) do
        local pos = positions[name].position
        SetArmyStart(name, pos[1], pos[3])
    end
    import('/lua/sim/ScenarioUtilities.lua').InitializeArmies()
end

-- A team's first commander loss decides the match. If both teams lose
-- a commander on the same tick the match is drawn. Check all armies
-- before deciding, including AI teammates on the four-player layout.
local function suddenDeath()
    while true do
        coroutine.yield(1)
        local losses={}
        for index, brain in ipairs(ArmyBrains) do
            local alive=false
            for _,u in ipairs(brain:GetListOfUnits(categories.COMMAND,false)) do
                if u:GetHealth()>0 then alive=true break end
            end
            if not alive then
                local team=ScenarioInfo.ArmySetup[brain.Name].Team-1
                losses[team]=true
            end
        end
        if losses[1] or losses[2] then
            local winner=losses[1] and (losses[2] and 0 or 2) or 1
            local tick=GetGameTick()
            Sync.GameResult={}
            for index,brain in ipairs(ArmyBrains) do
                local team=ScenarioInfo.ArmySetup[brain.Name].Team-1
                local outcome=winner==0 and 'draw' or team==winner and 'victory' or 'defeat'
                table.insert(Sync.GameResult,{index,outcome})
                LOG('DELTA result '..index..' '..outcome..' '..tick)
            end
            LOG('BASIN victory '..winner..' at '..tick)
            Sync.GameEnded=true
            EndGame()
            return
        end
    end
end

function OnStart()
    ForkThread(suddenDeath)
end
