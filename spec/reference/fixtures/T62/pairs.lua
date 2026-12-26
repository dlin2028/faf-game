local rows = {
    {'ueb1201', 'ueb4202', 6},
    {'ueb1301', 'ueb4202', 7},
    {'ueb1201', 'ueb0101', 7},
    {'ueb1201', 'ueb1105', 4},
    {'ueb1301', 'ueb1105', 5},
    {'ueb1103', 'ueb1106', 2},
    {'ueb1201', 'ueb1201', 6},
    {'ueb1101', 'ueb1103', 2}
}

local function draw(actors)
    for _, site in ipairs(actors) do
        for _, item in ipairs(site) do
            sample(item[1], item[2])
        end
    end
end

function OnStart()
    ForkThread(function()
        local actors = {}
        local gap = 0
        if mode == 'ab2' or mode == 'ba2' then gap = 2 end
        WaitTicks(5)
        for i, pair in ipairs(rows) do
            if not only or only == i then
                local x = 30.5 + 56 * math.mod(i-1, 4)
                local z = 34.5 + 56 * math.floor((i-1)/4)
                local site = {}
                local function place(suffix, kind, px)
                    local label = tostring(i) .. suffix
                    local actor = spawn(label, kind, px, z)
                    table.insert(site, {label, actor})
                end
                if mode == 'ba0' or mode == 'ba2' then
                    place('b', pair[2], x + pair[3] + gap)
                    place('a', pair[1], x)
                else
                    if mode ~= 'b' then place('a', pair[1], x) end
                    if mode ~= 'a' then place('b', pair[2], x + pair[3] + gap) end
                end
                table.insert(actors, site)
            end
        end
        draw(actors)
        for _, delay in ipairs({11, 16, 15}) do
            WaitTicks(delay)
            draw(actors)
        end
        WaitTicks(2)
        for _, site in ipairs(actors) do
            local item = site[2]
            if item then
                logRow('remove', GetGameTick(), item[1])
                item[2]:Destroy()
            end
        end
        draw(actors)
        for _, delay in ipairs({11, 21}) do
            WaitTicks(delay)
            draw(actors)
        end
        logRow('done', GetGameTick(), table.getn(actors))
    end)
end
