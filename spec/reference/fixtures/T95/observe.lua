local setup = import('/lua/sim/ScenarioUtilities.lua')
local phase = '@PHASE@'
local w, i, j, k = @WXYZ@
local names = {'root', 'axis', 'direct', 'zero', 'padded', 'first', 'split', 'pivot', 'tip'}

function OnPopulate()
    setup.InitializeArmies()
end

local function mark(event, ...)
    local line = string.format('D1V1|%d|%s|%s', GetGameTick(), phase, event)
    for _, value in ipairs(arg) do
        if type(value) == 'number' then value = string.format('%.9g', value) end
        line = line .. '|' .. tostring(value)
    end
    LOG(line)
end

local function check(ok, reason)
    if not ok then
        mark('invalid', reason)
        error('Frame trial rejected ' .. reason)
    end
end

local function owner(u, event)
    check(u and not u:BeenDestroyed(), 'missing-unit')
    local x, y, z = u:GetPositionXYZ()
    local q = u:GetOrientation()
    mark(event, u:GetUnitId(), string.format('%d', u:GetEntityId()),
        u:GetBlueprint().Display.UniformScale, x, y, z, q[4], q[1], q[2], q[3])
end

local function measure()
    WaitTicks(5)
    mark('begin', 1)
    mark('precision', 67, 67.00000762939453125, 19, 19.0000019073486328125, 92, 92.00000762939453125)
    mark('spawn', 'zbv9000', 64, 16, 96, w, i, j, k)
    local u = CreateUnit('zbv9000', 1, 64, 16, 96, i, j, k, w, 'Land')
    owner(u, 'born')
    check(u:GetBoneCount() == 9, 'bone-count')
    for n, name in ipairs(names) do
        check(u:IsValidBone(name) and u:GetBoneName(n - 1) == name, name)
    end
    WaitTicks(4)
    for age = 0, 4 do
        if age > 0 then WaitTicks(1) end
        owner(u, 'owner')
        for n, name in ipairs(names) do
            local x, y, z = u:GetPositionXYZ(name)
            local p = u:GetPosition(n - 1)
            mark('point', n - 1, name, x, y, z, p[1], p[2], p[3])
        end
    end
    mark('end', 1)
end

function OnStart(self)
    ForkThread(measure)
end
