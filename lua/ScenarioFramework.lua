-- Map scripts may name an area or pass the rectangle itself.
function SetPlayableArea(area)
    local region = area
    if type(area) == 'string' then
        region = import('/lua/sim/ScenarioUtilities.lua').AreaToRect(area)
    end
    SetPlayableRect(region[1], region[2], region[3], region[4])
    Sync.PlayableRect = region
end
