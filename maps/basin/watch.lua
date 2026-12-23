-- Keep both network owners as checksum sources. Assign computer armies
-- before creating their brains. The scenario itself issues no orders.
local function assign(index,profile)
    local seat=ScenarioInfo.ArmySetup['ARMY_'..index]
    assert(not ArmyBrains[1])
    assert(profile=='easy' or profile=='adaptive' or profile=='rush')
    assert(seat.Human)
    seat.Human=false
    seat.AIPersonality=profile
    LOG('BASIN native AI '..index..' '..profile)
end

function AssignComputers()
    local options=ScenarioInfo.Options
    if options.BasinWatch then
        assert(not options.BasinOpponent)
        assign(1,options.BasinWatch)
        assign(2,ScenarioInfo.ArmySetup.ARMY_3.AIPersonality)
    else
        assign(2,options.BasinOpponent)
    end
end
