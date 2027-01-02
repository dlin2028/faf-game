-- Append only on private playback of the generated map.
local originalStart = OnStart
local observed = {}

local function mark(tag, id, ...)
    local row = {'F766', tostring(GetGameTick()), tag, tostring(id)}
    for _, item in ipairs(arg) do
        if type(item) == 'number' then item = string.format('%.17g', item) end
        table.insert(row, tostring(item))
    end
    LOG(table.concat(row, '|'))
end

local function attach(unit, id)
    local north = id == 0
    local index = north and 1 or 2
    local muzzle = north and 26 or 22
    local gun = unit:GetWeapon(index)
    local death = unit:GetWeapon(north and 6 or 5)
    local create = gun.CreateProjectileForWeapon
    local fire = death.Fire
    local seq = 0
    mark('watch', id, index, muzzle)
    gun.CreateProjectileForWeapon = function(self, selector, ...)
        seq = seq + 1
        local n = seq
        local x, y, z = unit:GetPositionXYZ(muzzle)
        local i, j, k = unit:GetBoneDirection(muzzle)
        mark('call', id, n, index, tostring(selector), unit:GetFireState(), x, y, z, i, j, k)
        local p = create(self, selector, unpack(arg))
        if p and not p:BeenDestroyed() then
            local a, b, c = p:GetPositionXYZ()
            local q = p:GetOrientation()
            local u, v, w = p:GetVelocity()
            mark('birth', id, n, p:GetEntityId(), a, b, c, q[4], q[1], q[2], q[3], u, v, w)
        else
            mark('empty', id, n)
        end
        return p
    end
    death.Fire = function(self, ...)
        local x, y, z = unit:GetPositionXYZ()
        mark('death', id, unit:GetFireState(), x, y, z)
        return fire(self, unpack(arg))
    end
end

local function sample(tick, id)
    local unit = GetEntityById(tostring(id))
    if not unit or unit:BeenDestroyed() then
        LOG(string.format('M757|%d|%d|absent', tick, id))
        return
    end
    local x, y, z = unit:GetPositionXYZ()
    local q = unit:GetOrientation()
    local health = unit:GetHealth()
    local dead = unit.IsDead and unit:IsDead()
    LOG(string.format('M757|%d|%d|%s|%.17g|%.17g|%.17g|%.17g|%.17g|%.17g|%.17g|%.17g|%d',
        tick, unit:GetEntityId(), unit:GetUnitId(), x, y, z,
        q[4], q[1], q[2], q[3], health, dead and 1 or 0))
    if not dead and health > 0 then
        if not observed[id] then
            attach(unit, id)
            observed[id] = true
        end
        mark('state', id, unit:GetFireState())
    end
end

function OnStart(self)
    originalStart(self)
    ForkThread(function()
        while GetGameTick() <= 9000 do
            local tick = GetGameTick()
            sample(tick, 0)
            sample(tick, 1048576)
            WaitTicks(1)
        end
    end)
end
