local setup = import('/lua/sim/ScenarioUtilities.lua')
local origin = {@origin}
local orientation = {@orientation}
local target = '@target'
local site = {@site}
local stop = @stop
local observe = true

function OnPopulate()
    setup.InitializeArmies()
end

local function identifier(u)
    return u and u:GetEntityId() or -1
end

local function world(tick, event, u)
    local p = u:GetPosition()
    local q = u:GetOrientation()
    LOG(string.format('C30WORLD %d %s %d %s %.9g %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
        tick, event, u:GetEntityId(), u:GetUnitId(), p[1], p[2], p[3],
        q[1], q[2], q[3], q[4], u:GetHeading()))
end

local function sample(tick, brain, commander, seen)
    LOG(string.format('C30ECON %d %.9g %.9g %.9g %.9g', tick,
        brain:GetEconomyUsage('MASS'), brain:GetEconomyUsage('ENERGY'),
        brain:GetEconomyStored('MASS'), brain:GetEconomyStored('ENERGY')))
    local active = brain:GetListOfUnits(categories.ALLUNITS, false, false)
    local known = {}
    for _,u in ipairs(active) do known[u:GetEntityId()] = true end
    for _,id in ipairs({2, 3}) do
        if not known[id] then
            local current = GetEntityById(tostring(id))
            if current then table.insert(active, current) end
        end
    end
    for _,u in ipairs(active) do
        if not u:BeenDestroyed() then
            local id = u:GetEntityId()
            if not seen[id] then
                seen[id] = true
                world(tick, 'first', u)
                if u:GetUnitId() == target then world(tick, 'start', commander) end
            end
            LOG(string.format('C30UNIT %d %d %s %.9g %.9g %.9g %d %d %d %d %d %d',
                tick, id, u:GetUnitId(), u:GetHealth(), u:GetFractionComplete(), u:GetWorkProgress(),
                u:IsUnitState('Moving') and 1 or 0, u:IsUnitState('Building') and 1 or 0,
                u:IsBeingBuilt() and 1 or 0, u:IsUnitState('Attached') and 1 or 0,
                identifier(u:GetFocusUnit()), identifier(u:GetParent())))
        end
    end
end

function OnStart(self)
    local brain = GetArmyBrain(1)
    local commander = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local other = GetArmyBrain(2):GetListOfUnits(categories.COMMAND, false, true)[1]
    commander:SetFireState('1')
    other:SetFireState('1')
    ForkThread(function()
        WaitTicks(15)
        Warp(commander, origin, orientation)
        LOG(string.format('C30WARP %d', GetGameTick()))
        WaitTicks(16)
        local can = target ~= '-' and commander:CanBuild(target)
        local valid = can and brain:CanBuildStructureAt(target, site)
        if valid then IssueBuildMobile({commander}, site, target, {}, false) end
        LOG(string.format('C30ORDER %d %s %s %s %s', GetGameTick(), commander:GetUnitId(), target, tostring(can), tostring(valid)))
        if observe then
            local seen = {}
            for tick = 30,stop do
                sample(GetGameTick(), brain, commander, seen)
                WaitTicks(1)
            end
        end
    end)
end
