local setup = import('/lua/sim/ScenarioUtilities.lua')
local phase = '@PHASE@'
local masked = @MASK@
local cases = @CASES@

function OnPopulate()
    setup.InitializeArmies()
end

local function mark(event, label, ...)
    local line = 'D2V2|' .. event .. '|' .. string.format('%d', GetGameTick()) .. '|' .. label
    for _, value in ipairs(arg) do
        if type(value) == 'number' then
            value = string.format('%.9g', value)
        end
        line = line .. '|' .. tostring(value)
    end
    LOG(line)
end

local function check(ok, label, reason)
    if not ok then
        mark('invalid', label, reason)
        error('Binding fixture rejected ' .. label .. ' ' .. reason)
    end
end

local function spawn(label, id, x, z)
    mark('spawn', label, id, x, z)
    local u = CreateUnit(id, 1, x, 16, z, 0, 0, 0, 1, 'Land')
    check(u and not u:BeenDestroyed(), label, 'missing-unit')
    check(u:GetBoneCount() == 4, label, 'wrong-bone-count')
    for i, name in ipairs({'root', 'tap', 'aux', 'cue'}) do
        check(u:IsValidBone(name) and u:GetBoneName(i - 1) == name, label, 'wrong-bone-' .. name)
    end
    local px, py, pz = u:GetPositionXYZ()
    mark('born', label, u:GetUnitId(), u:GetEntityId(), u:GetBlueprint().Display.UniformScale, px, py, pz)
    return u
end

local function pose(c, event)
    local u = c.owner
    check(not u:BeenDestroyed(), c.name, 'destroyed')
    local x, y, z = u:GetPositionXYZ()
    local q = u:GetOrientation()
    local tx, ty, tz = u:GetPositionXYZ('tap')
    local cx, cy, cz = u:GetPositionXYZ('cue')
    mark(event, c.name, x, y, z, q[1], q[2], q[3], q[4], tx, ty, tz, cx, cy, cz)
    check(x == 64 and y == 16 and z == c.z, c.name, 'owner-motion-or-collision')
end

local function observeSignal(c)
    WaitFor(c.anim)
    mark('wake', c.name)
end

local function start(c)
    pose(c, 'rest')
    if phase == 'attach' then
        c.follow:AttachBoneTo(0, c.owner, 'tap')
        c.free:AttachBoneTo(0, c.owner, 'tap')
    end
    local slider = CreateSlider(c.owner, 'tap', c.slide, 0, 0, -1, false)
    slider:SetPrecedence(c.order)
    c.slider = slider
    local anim = CreateAnimator(c.owner, false)
    anim:SetPrecedence(2)
    anim:PlayAnim('/units/zbv9002/binding.sca', false)
    anim:SetRate(5)
    if c.overwrite then anim:SetOverwriteMode(true) end
    if c.disable then anim:SetDisableOnSignal(true) end
    if masked then anim:SetBoneEnabled('tap', false, true) end
    c.anim = anim
    mark('armed', c.name, c.slide, c.order, c.overwrite, c.disable, masked)
    ForkThread(observeSignal, c)
end

local function child(c, label, u)
    local x, y, z = u:GetPositionXYZ()
    local p = u:GetParent()
    local parent = 'other'
    if p == c.owner then parent = 'owner' end
    if p == u then parent = 'self' end
    mark('child', label, parent, x, y, z)
end

local function measure()
    WaitTicks(5)
    mark('begin', phase, masked)
    for _, c in ipairs(cases) do
        c.owner = spawn(c.name, c.unit, 64, c.z)
        if phase == 'attach' then
            c.follow = spawn('follow', 'zbv9000', 80, c.z)
            c.free = spawn('free', 'zbv9000', 96, c.z)
        end
    end
    WaitTicks(4)
    for _, c in ipairs(cases) do start(c) end
    local last = 4
    if phase == 'attach' then last = 6 end
    for age = 1, last do
        WaitTicks(1)
        for _, c in ipairs(cases) do
            local a = c.anim
            mark('clock', c.name, age, a:GetAnimationTime(), a:GetAnimationFraction(), a:GetAnimationDuration())
            pose(c, 'pose')
            if phase == 'attach' then
                child(c, 'follow', c.follow)
                child(c, 'free', c.free)
                if age == 4 then
                    local success = c.free:DetachFrom(true)
                    mark('release', c.name, tostring(success))
                    check(success == true, c.name, 'detach-failed')
                    a:SetBoneEnabled('tap', false, true)
                end
            end
        end
    end
    mark('end', phase)
end

function OnStart(self)
    ForkThread(measure)
end
