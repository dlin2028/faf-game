-- Both installations load this custom map. Each provides its own army initialization.
function OnPopulate()
    local positions = Scenario.MasterChain._MASTERCHAIN_.Markers
    if ScenarioInfo.Options.DeltaDuel then
        -- Start close to the center of the plain, with a second cluster
        -- of resources within easy reach to the south.
        positions.ARMY_1,positions.ARMY_7=positions.ARMY_7,positions.ARMY_1
        positions.ARMY_2,positions.ARMY_8=positions.ARMY_8,positions.ARMY_2
    end
    for index, name in ipairs(ListArmies()) do
        local pos = positions[name].position
        SetArmyStart(name, pos[1], pos[3])
    end
    import('/lua/sim/ScenarioUtilities.lua').InitializeArmies()
end

function OnStart()
    if ScenarioInfo.Options.DeltaDuel then
        import('/maps/march/march_script.lua').OnStart()
    end
end
