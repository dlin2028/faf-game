local function note(stage, id, entity)
    local p = entity:GetPosition()
    local q = entity:GetOrientation()
    LOG(string.format('T11FRAME %d %s %s %.9g %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
        GetGameTick(), stage, id, p[1], p[2], p[3], q[4], q[1], q[2], q[3], entity:GetHeading()))
end

local function pair(stage, shooter, target)
    note(stage, '00000000', shooter)
    note(stage, '00100000', target)
end

local function shots(shooter, target)
    local seen = {0, 0}
    for step=1,23 do
        WaitTicks(1)
        for i=1,2 do
            if seen[i] < 2 then
                local p = GetEntityById(i == 1 and '268435457' or '268435458')
                if p then
                    if seen[i] == 0 then pair('shot' .. i, shooter, target) end
                    note(seen[i] == 0 and 'first' or 'second', i == 1 and '10000001' or '10000002', p)
                    seen[i] = seen[i] + 1
                end
            end
        end
    end
end
