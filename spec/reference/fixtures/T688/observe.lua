-- Append in a disposable diagnostic replay mount only. Keep the native replay unchanged.
local t688Start = OnStart
local function t688Sample(tick, id)
    local u = GetEntityById(tostring(id))
    if not u or u:BeenDestroyed() then
        LOG(string.format('M688|%d|%d|absent', tick, id))
        return
    end
    local x,y,z = u:GetPositionXYZ()
    local q = u:GetOrientation()
    LOG(string.format('M688|%d|%d|%s|%.17g|%.17g|%.17g|%.17g|%.17g|%.17g|%.17g',
        tick, u:GetEntityId(), u:GetUnitId(), x, y, z, q[4], q[1], q[2], q[3]))
end
function OnStart(self)
    t688Start(self)
    ForkThread(function()
        while GetGameTick() <= 435 do
            local tick = GetGameTick()
            t688Sample(tick, 0)
            t688Sample(tick, 1048576)
            WaitTicks(1)
        end
    end)
end
