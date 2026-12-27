local setup = import('/lua/sim/ScenarioUtilities.lua')
local slots = {'root','yoke','rail','arm','tip','dock','plain','spur'}

function OnPopulate()
    setup.InitializeArmies()
end

local function mark(event, ...)
    local line = string.format('D3V1|%d|%s', GetGameTick(), event)
    for _, value in ipairs(arg) do
        if type(value) == 'number' then value = string.format('%.9g', value) end
        line = line .. '|' .. tostring(value)
    end
    LOG(line)
end

local function check(valid, reason)
    if not valid then
        mark('invalid', reason)
        error('Transfer trial rejected ' .. reason)
    end
end

local function record(u, event)
    check(u and not u:BeenDestroyed(), 'missing-unit')
    local x, y, z = u:GetPositionXYZ()
    local q = u:GetOrientation()
    mark(event, u:GetUnitId(), string.format('%d', u:GetEntityId()),
        u:GetBlueprint().Display.UniformScale, x, y, z, q[4], q[1], q[2], q[3])
end

local function spawn(id, x, count)
    mark('spawn', id, x, 16, 80, 1, 0, 0, 0)
    local u = CreateUnit(id, 1, x, 16, 80, 0, 0, 0, 1, 'Land')
    record(u, 'born')
    check(u:GetBoneCount() == count, 'bone-count')
    for n = 1, count do
        local name = slots[n]
        check(u:IsValidBone(name) and u:GetBoneName(n - 1) == name, name)
    end
    return u
end

local function sample(owner, cargo)
    record(owner, 'owner')
    for n, name in ipairs(slots) do
        local x, y, z = owner:GetPositionXYZ(name)
        local p = owner:GetPosition(n - 1)
        mark('point', n - 1, name, x, y, z, p[1], p[2], p[3])
    end
    check(not cargo:BeenDestroyed(), 'missing-cargo')
    local parent = cargo:GetParent()
    local label = 'other'
    if parent == owner then label = 'owner' end
    if parent == cargo then label = 'self' end
    local x, y, z = cargo:GetPositionXYZ()
    mark('cargo', string.format('%d', cargo:GetEntityId()), label, x, y, z)
end

local function completion(anim)
    WaitFor(anim)
    mark('wake')
end

local function measure()
    WaitTicks(5)
    mark('begin', 1)
    mark('precision', 93, 92.99999237060546875, 92.9999847412109375, 99, 98.99999237060546875)
    local owner = spawn('zkt9601', 104, 8)
    local cargo = spawn('zkt9602', 120, 1)
    WaitTicks(4)
    sample(owner, cargo)
    cargo:AttachBoneTo(0, owner, 'dock')
    local slider = CreateSlider(owner, 'rail', 2, 0, 0, -1, false)
    slider:SetPrecedence(1)
    local anim = CreateAnimator(owner, false)
    anim:SetPrecedence(2)
    anim:PlayAnim('/units/zkt9601/transfer.sca', false)
    anim:SetRate(5)
    mark('armed', 2, 1, 2, 5)
    ForkThread(completion, anim)
    for age = 1, 7 do
        WaitTicks(1)
        mark('clock', anim:GetAnimationTime(), anim:GetAnimationFraction(), anim:GetAnimationDuration())
        sample(owner, cargo)
        if age == 4 then
            local ok = cargo:DetachFrom(true)
            mark('release', tostring(ok))
            check(ok == true, 'detach-failed')
        elseif age == 5 then
            anim:SetBoneEnabled('rail', false, true)
            mark('mask', 'rail')
        end
    end
    mark('end', 1)
end

function OnStart(self)
    ForkThread(measure)
end
