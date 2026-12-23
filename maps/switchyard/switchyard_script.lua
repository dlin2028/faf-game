local lanes = {32, 64, 96}

local function squad(army, x, heading)
    SetArmyStart(army, x, 64)
    local units = {}
    for i = 1, 3 do
        units[i] = CreateUnitHPR("sy_runner", army, x, 2, lanes[i], 0, heading, 0)
        units[i]:EnableIntel("Vision")
    end
    return units
end

local function count(units, lane)
    local n = 0
    for i = 1, 3 do
        local runner = units[i]
        if not runner:BeenDestroyed() and runner:GetHealth() > 0 then
            local x, y, z = runner:GetPositionXYZ()
            local dx, dz = x - 64, z - lane
            if dx * dx + dz * dz <= 100 then
                n = n + 1
            end
        end
    end
    return n
end

local function play(west, east)
    local w, e = 0, 0
    for tick = 10, 1500, 10 do
        while GetGameTick() < tick do
            coroutine.yield(tick - GetGameTick())
        end
        for i = 1, 3 do
            local a, b = count(west, lanes[i]), count(east, lanes[i])
            if a > b then
                w = w + 1
            elseif b > a then
                e = e + 1
            end
        end
        local result = tick .. " " .. w .. " " .. e
        LOG("YARD score " .. result)
        if w >= 60 or e >= 60 or tick >= 1500 then
            local winner = 0
            if w > e then
                winner = 1
            elseif e > w then
                winner = 2
            end
            LOG("YARD end " .. result .. " " .. winner)
            Sync.GameEnded = true
            EndGame()
            return
        end
    end
end

local west, east

function OnPopulate()
    SetAlliance("ARMY_1", "ARMY_2", "Enemy")
    west = squad("ARMY_1", 18, 1.5707963)
    east = squad("ARMY_2", 110, -1.5707963)
end

function OnStart()
    ForkThread(play, west, east)
end
