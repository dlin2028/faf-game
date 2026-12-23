-- Both installations load this custom map. Each provides its own army initialization.
function OnPopulate()
    local positions = Scenario.MasterChain._MASTERCHAIN_.Markers
    for index, name in ipairs(ListArmies()) do
        local pos = positions[name].position
        SetArmyStart(name, pos[1], pos[3])
    end
    import('/lua/sim/ScenarioUtilities.lua').InitializeArmies()
end

function OnStart() end
