local function findGenerator(brain, commander, neighbor)
    local count = 0
    local others = 0
    local building = false
    for _, unit in ipairs(brain:GetListOfUnits(categories.ALLUNITS, false, false)) do
        if not unit:BeenDestroyed() and unit ~= commander and unit ~= neighbor then
            if unit:GetUnitId() == 'ueb1101' then
                count = count + 1
                building = unit
            else
                others = others + 1
            end
        end
    end
    return building, count, others
end

local function build()
    local brain = GetArmyBrain(1)
    local commander = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local site = {14.5, 16, 8.5}
    local can = commander:CanBuild('ueb1101')
    local valid = brain:CanBuildStructureAt('ueb1101', site)
    logRow('request', GetGameTick(), commander:GetUnitId(), can, valid)
    if not can or not valid then return end
    IssueBuildMobile({commander}, site, 'ueb1101', {}, false)
    local other = false
    local previous = 0
    while GetGameTick() <= 185 do
        local tick = GetGameTick()
        if previous ~= tick then
            logRow('start', tick)
            if tick == arrival then
                other = spawn('B', neighborId, neighborX, 8.5)
                logRow('placed', GetGameTick())
            end
            if tick == 170 and other then
                logRow('remove', tick, 'B')
                other:Destroy()
                logRow('removed', GetGameTick())
            end
            local generator, count, extras = findGenerator(brain, commander, other)
            logRow('usage', tick, count, extras, brain:GetEconomyUsage('MASS'), brain:GetEconomyUsage('ENERGY'))
            sample('A', generator)
            sample('B', other)
            logRow('finish', tick)
            previous = tick
        end
        if tick == 185 then break end
        WaitTicks(1)
    end
    logRow('done', GetGameTick())
end

function OnStart()
    ForkThread(function()
        WaitTicks(5)
        build()
    end)
end
