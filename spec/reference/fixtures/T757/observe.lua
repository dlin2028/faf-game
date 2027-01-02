-- Only for the diagnostic copy of the generated scenario in T757.
local start = OnStart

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
end

function OnStart(self)
    start(self)
    ForkThread(function()
        while GetGameTick() < 6000 do
            local tick = GetGameTick()
            sample(tick, 0)
            sample(tick, 1048576)
            WaitTicks(1)
        end
    end)
end
