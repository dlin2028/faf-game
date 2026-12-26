local setup = import('/lua/sim/ScenarioUtilities.lua')
local origin = {128, 16, 120}
local orientation = {0, 0, 0, 1}
local structure = 'uab0101'
local site = {128, 16, 128}
local observe = false
local stop = 110

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    local brain = GetArmyBrain(1)
    local unit = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local other = GetArmyBrain(2):GetListOfUnits(categories.COMMAND, false, true)[1]
    unit:SetFireState('1')
    other:SetFireState('1')
    ForkThread(function()
        WaitTicks(15)
        Warp(unit, origin, orientation)
        LOG(string.format('T22WARP %d', GetGameTick()))
        WaitTicks(16)
        local supported = structure ~= '-' and unit:CanBuild(structure)
        local valid = supported and brain:CanBuildStructureAt(structure, site)
        if valid then
            IssueBuildMobile({unit}, site, structure, {}, false)
        end
        LOG(string.format('T22ORDER %d %s %s %s %s', GetGameTick(), unit:GetUnitId(), structure, tostring(supported), tostring(valid)))
        if observe then
            for tick=30,stop do
                local p = unit:GetPosition()
                local target = '-'
                for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS, false, false)) do
                    if not u:BeenDestroyed() and u:GetUnitId() == structure then
                        local q = u:GetPosition()
                        target = string.format('%d %.9g %.9g %.9g %.9g %.9g', u:GetEntityId(), q[1], q[2], q[3], u:GetFractionComplete(), u:GetHealth())
                    end
                end
                LOG(string.format('T22BUILD %d %.9g %.9g %.9g %.9g %.9g %.9g %.9g %s',
                    GetGameTick(), p[1], p[2], p[3], brain:GetEconomyUsage('MASS'), brain:GetEconomyUsage('ENERGY'),
                    brain:GetEconomyStored('MASS'), brain:GetEconomyStored('ENERGY'), target))
                WaitTicks(1)
            end
        end
    end)
end

