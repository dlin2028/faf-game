-- Both installations load this custom map. Each provides its own army initialization.
function OnPopulate()
    local positions = Scenario.MasterChain._MASTERCHAIN_.Markers
    for index, name in ipairs(ListArmies()) do
        local pos = positions[name].position
        SetArmyStart(name, pos[1], pos[3])
    end
    import('/lua/sim/ScenarioUtilities.lua').InitializeArmies()
end

-- Basin Duel is decided by the first loss of a commander. Elimination
-- on the same simulation step is a draw. Delayed reactor damage can
-- still destroy the victor after the decisive exchange.
local function adjudicate()
    while true do
        coroutine.yield(1)
        local survivors, winner = 0, 0
        for index, brain in ipairs(ArmyBrains) do
            for _, unit in ipairs(brain:GetListOfUnits(categories.COMMAND, false)) do
                if unit:GetHealth() > 0 then
                    winner = index
                    survivors = survivors + 1
                    break
                end
            end
        end
        if survivors < 2 then
            LOG('BASIN victory '..winner..' at '..GetGameTick())
            Sync.GameEnded = true
            EndGame()
            return
        end
    end
end

function OnStart()
    if table.getn(ArmyBrains) == 2 then ForkThread(adjudicate) end
end
