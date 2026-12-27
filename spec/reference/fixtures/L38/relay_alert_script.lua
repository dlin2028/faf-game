local createShield = false
local setup = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    setup.InitializeArmies()
end

local function sample(tick, brain, commander, shield)
    local leader = '-'
    local extras = 0
    for _, unit in ipairs(brain:GetListOfUnits(categories.ALLUNITS, false, false)) do
        if not unit:BeenDestroyed() then
            if unit == commander then
                leader = unit:GetUnitId()
            elseif unit ~= shield then
                extras = extras + 1
            end
        end
    end
    local status = '-|-|-|-|-|-|-'
    if shield and not shield:BeenDestroyed() then
        local x, y, z = shield:GetPositionXYZ()
        status = string.format('%s|%s|%.9g|%.9g|%.9g|%.9g|%.9g',
            shield:GetUnitId(), shield:GetCurrentLayer(), x, y, z,
            shield:GetFractionComplete(), shield:GetConsumptionPerSecondEnergy())
    end
    LOG(string.format('L38|sample|%d|%d|%s|%d|%s|%.9g|%.9g|%.9g|%.9g|%.9g|%.9g',
        tick, GetFocusArmy(), leader, extras, status,
        brain:GetEconomyStored('ENERGY'), brain:GetEconomyIncome('ENERGY'),
        brain:GetEconomyRequested('ENERGY'), brain:GetEconomyUsage('ENERGY'),
        brain:GetEconomyStored('MASS'), brain:GetEconomyUsage('MASS')))
end

function OnStart()
    local brain = GetArmyBrain(1)
    local commander = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local previous = GetGameTick()
    sample(previous, brain, commander, false)
    ForkThread(function()
        local shield = false
        while previous < 650 do
            local tick = GetGameTick()
            if tick ~= previous then
                if createShield and tick == 100 then
                    LOG('L38|create|' .. tostring(tick))
                    local x, z = 72.5, 128.5
                    shield = CreateUnitHPR('ueb4202', 1, x, GetSurfaceHeight(x, z), z, 0, 0, 0)
                end
                if createShield and tick == 500 then
                    LOG('L38|destroy|' .. tostring(tick))
                    shield:Destroy()
                end
                sample(tick, brain, commander, shield)
                previous = tick
            end
            if previous < 650 then WaitTicks(1) end
        end
        LOG('L38|done|' .. tostring(GetGameTick()))
    end)
end
