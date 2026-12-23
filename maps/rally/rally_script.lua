-- A deployment phase for commanders. Existing construction orders,
-- resources, sensors, production and the sudden-death rule stay active.
local basin=import('/maps/basin/basin_script.lua')
OnPopulate=basin.OnPopulate

local function opening()
    local commanders={}
    for _,army in ipairs(ArmyBrains) do
        for _,unit in ipairs(army:GetListOfUnits(categories.COMMAND,false)) do
            unit:SetFireState('HoldFire')
            table.insert(commanders,unit)
        end
    end
    -- The central pair on Front starts closer together.
    coroutine.yield(table.getn(ArmyBrains)==16 and 200 or 350)
    for _,unit in ipairs(commanders) do
        if not unit:BeenDestroyed() then unit:SetFireState('ReturnFire') end
    end
    LOG('RALLY weapons free at '..GetGameTick())
end

function OnStart()
    basin.OnStart()
    ForkThread(opening)
end
