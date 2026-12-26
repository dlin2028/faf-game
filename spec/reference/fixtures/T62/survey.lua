function OnStart()
    ForkThread(function()
        WaitTicks(5)
        local actors = {}
        for i, name in ipairs(kinds) do
            local x = 32 + math.mod(i-1, 5) * 40
            local z = 40 + math.floor((i-1)/5) * 56
            actors[i] = spawn(i, name, x, z)
            sample(i, actors[i])
        end
        for _, delay in ipairs({6, 16, 31}) do
            WaitTicks(delay)
            for i, unit in ipairs(actors) do
                sample(i, unit)
            end
        end
        local seen = {}
        local unique = 0
        for _, unit in ipairs(actors) do
            local n = tonumber(unit:GetEntityId())
            if n and not seen[n] then
                seen[n] = true
                unique = unique + 1
            end
        end
        logRow('done', GetGameTick(), table.getn(actors), unique)
    end)
end
