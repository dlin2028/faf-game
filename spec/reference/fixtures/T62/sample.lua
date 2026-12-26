local util = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    util.InitializeArmies()
end

local function logRow(...)
    local line = 'FLOW'
    for i = 1, table.getn(arg) do
        line = line .. '|' .. tostring(arg[i])
    end
    LOG(line)
end

local function spawn(label, kind, x, z)
    logRow('create', GetGameTick(), label, kind, x, z)
    return CreateUnitHPR(kind, 1, x, GetSurfaceHeight(x, z), z, 0, 0, 0)
end

local function sample(label, unit)
    if not unit or unit:BeenDestroyed() then
        logRow('absent', GetGameTick(), label)
        return
    end
    local x, y, z = unit:GetPositionXYZ()
    local p = unit:GetBlueprint().Physics
    logRow('status', GetGameTick(), label, unit:GetUnitId(), unit:GetCurrentLayer(),
        unit:GetFractionComplete(), unit:GetHealth(), x, y, z, type(unit:GetEntityId()),
        tonumber(unit:GetEntityId()) ~= nil,
        p.SkirtSizeX or 0, p.SkirtSizeZ or 0, p.SkirtOffsetX or 0, p.SkirtOffsetZ or 0,
        unit:GetProductionPerSecondEnergy(), unit:GetProductionPerSecondMass(),
        unit:GetConsumptionPerSecondEnergy(), unit:GetConsumptionPerSecondMass())
end
