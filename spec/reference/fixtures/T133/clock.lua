local setup = import('/lua/sim/ScenarioUtilities.lua')
local probe = false

local function eligible(unit, army)
    return not unit:BeenDestroyed() and not unit:IsDead()
        and not unit:IsBeingBuilt() and unit:GetFractionComplete() == 1
        and unit:GetArmy() == army
end

local function commander()
    for army = 1, 8 do
        local brain = GetArmyBrain(army)
        if brain then
            if brain:GetArmyIndex() ~= army then error('T133 army') end
            for _, unit in ipairs(brain:GetListOfUnits(categories.COMMAND, false, true)) do
                if eligible(unit, army) then
                    local id = unit:GetEntityId()
                    if type(id) ~= 'string' or not (id == '0' or string.find(id, '^%-?[1-9]%d*$')) then
                        error('T133 entity ID')
                    end
                    return unit, army, id, string.lower(unit:GetUnitId())
                end
            end
        end
    end
    error('T133 no commander')
end

local function mark(phase, expected, unit, army, id, blueprint)
    if not eligible(unit, army) or unit:GetEntityId() ~= id or string.lower(unit:GetUnitId()) ~= blueprint then
        error('T133 marker unit')
    end
    local tick = GetGameTick()
    if tick ~= expected then error('T133 marker start') end
    local result = 'skip'
    if probe then
        local name = string.format('T133_%s_%d', phase, tick)
        if unit:IsValidBone(name) ~= false then error('T133 selector') end
        result = 'false'
    end
    if GetGameTick() ~= tick then error('T133 marker end') end
    LOG(string.format('T133|%s|%d|%d|%s|%s|%s', phase, tick, army, id, blueprint, result))
end

local function clock()
    WaitTicks(5)
    for tick = 5, 14449 do
        if GetGameTick() ~= tick then error('T133 clock') end
        if tick >= 14200 then
            local unit, army, id, blueprint = commander()
            mark('A', tick, unit, army, id, blueprint)
            ForkThread(mark, 'Z', tick, unit, army, id, blueprint)
        end
        if tick < 14449 then WaitTicks(1) end
    end
end

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    ForkThread(clock)
end
