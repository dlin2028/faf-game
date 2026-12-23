-- Keep the two network owners as checksum sources. Assign their armies
-- to the same native AI system as the other fourteen before the engine
-- creates any army brains. No orders are issued by this scenario.
function AssignComputers()
    local seats=ScenarioInfo.ArmySetup
    local lead=ScenarioInfo.Options.BasinWatch
    local other=seats.ARMY_3.AIPersonality
    assert(not ArmyBrains[1])
    assert(lead=='easy' or lead=='adaptive' or lead=='rush')
    assert(other=='easy' or other=='adaptive' or other=='rush')
    for index=1,2 do
        local seat=seats['ARMY_'..index]
        assert(seat.Human)
        seat.Human=false
        seat.AIPersonality=index==1 and lead or other
        LOG('BASIN native AI '..index..' '..seat.AIPersonality)
    end
end
