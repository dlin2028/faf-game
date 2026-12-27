local setup = import('/lua/sim/ScenarioUtilities.lua')
local observe = false
local prefix = '/env/tundra/props/trees/'
local parent = prefix .. 'groups/tund_pine01_group2_prop.bp'
local family = { [parent] = 1 }
for i = 1, 3 do
    family[prefix .. 'tund_pine01_s' .. i .. '_prop.bp'] = i + 1
end

local function earlier(a, b)
    if a.negative ~= b.negative then
        return a.negative
    end
    local x, y = a.id, b.id
    if a.negative then x, y = y, x end
    if string.len(x) ~= string.len(y) then
        return string.len(x) < string.len(y)
    end
    return x < y
end

local function inventory()
    local objects = {}
    local counts = { 0, 0, 0, 0 }
    local seen = {}
    for _, entity in ipairs(GetReclaimablesInRect(0, 0, 256, 256) or {}) do
        if not entity:BeenDestroyed() then
            local kind = family[entity:GetBlueprint().BlueprintId]
            if kind then
                local id = entity:GetEntityId()
                if type(id) ~= 'string' or not (id == '0' or string.find(id, '^%-?[1-9]%d*$')) or seen[id] then
                    error('T108 invalid public identifier')
                end
                seen[id] = true
                table.insert(objects, { id = id, negative = string.sub(id, 1, 1) == '-', kind = kind, entity = entity })
                counts[kind] = counts[kind] + 1
            end
        end
    end
    table.sort(objects, earlier)
    return objects, counts
end

local function record(tick, worker, brain, objects, counts)
    local order = ''
    local mass, energy = 0, 0
    for _, item in ipairs(objects) do
        local _, e, m = worker:GetReclaimCosts(item.entity)
        mass = mass + m
        energy = energy + e
        if tick == 113 then order = order .. (item.kind - 1) end
    end
    if tick == 113 then
        if order ~= '12311122233333' then error('T108 child sequence') end
        LOG('T108|order|113|1')
    end
    LOG(string.format('T108|sample|%d|%d|%d|%d|%d|%.9g|%.9g|%d|%d|%.9g|%.9g|%.9g|%.9g',
        tick, counts[1], counts[2], counts[3], counts[4], mass, energy,
        worker:IsUnitState('Moving') and 1 or 0, worker:IsUnitState('Reclaiming') and 1 or 0,
        brain:GetArmyStat('Economy_Reclaimed_Mass', 0).Value,
        brain:GetArmyStat('Economy_Reclaimed_Energy', 0).Value,
        brain:GetEconomyStored('MASS'), brain:GetEconomyStored('ENERGY')))
end

local function run(worker, brain)
    WaitTicks(10)
    for tick = 10, 360 do
        if GetGameTick() ~= tick then error('T108 clock') end
        if tick == 10 then
            Warp(worker, {105, 16, 136}, {0, 0, 0, 1})
            LOG('T108|warp|10|1')
        elseif tick == 92 then
            local group = CreatePropHPR(parent, 105, 16, 153, 157.5, 0, 0)
            if not group or group:BeenDestroyed() then error('T108 group creation') end
            LOG('T108|create|92|1')
        elseif tick == 113 then
            DamageArea(nil, {105, 16, 153}, 1, 3, 'TreeForce', true)
            LOG('T108|split|113|1')
        end
        if observe or tick == 133 then
            local objects, counts = inventory()
            if tick == 133 then
                if counts[1] ~= 0 or table.getn(objects) ~= 14 then error('T108 queue size') end
                local issued = 0
                for _, item in ipairs(objects) do
                    IssueReclaim({worker}, item.entity)
                    issued = issued + 1
                end
                LOG('T108|request|133|' .. issued)
            end
            if observe then record(tick, worker, brain, objects, counts) end
        end
        if tick < 360 then WaitTicks(1) end
    end
    LOG('T108|finish|360|1')
end

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart()
    local brain = GetArmyBrain(1)
    local worker = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local other = GetArmyBrain(2):GetListOfUnits(categories.COMMAND, false, true)[1]
    worker:SetFireState('1')
    other:SetFireState('1')
    ForkThread(run, worker, brain)
end
