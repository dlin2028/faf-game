local function shots()
    local seen = {}
    for step=1,81 do
        WaitTicks(1)
        for i=1,8 do
            local count = seen[i] or 0
            if count < 2 then
                local entity = GetEntityById(string.format('268435%03d', 456 + i))
                if entity then
                    local p = entity:GetPosition()
                    local q = entity:GetOrientation()
                    LOG(string.format('T13FRAME %d %d %d %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
                        GetGameTick(), i, count, p[1], p[2], p[3], q[4], q[1], q[2], q[3]))
                    seen[i] = count + 1
                end
            end
        end
    end
end
