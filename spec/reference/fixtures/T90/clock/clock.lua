local setup = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    setup.InitializeArmies()
end

local function mark(event, label, value)
    LOG(string.format('D2V2|%s|%d|%s|%d', event, GetGameTick(), label, value))
end

local function observeTicks()
    WaitTicks(5)
    mark('begin', 'clock', 0)
    for step = 1, 13 do
        WaitTicks(1)
        mark('pulse', 'clock', step)
    end
    mark('end', 'clock', 13)
end

local function measure(initial, ticks)
    local label = tostring(initial)
    WaitTicks(initial)
    mark('start', label, ticks)
    WaitTicks(ticks)
    mark('finish', label, ticks)
end

function OnStart(self)
    ForkThread(observeTicks)
    for _, initial in ipairs({5, 11}) do
        for ticks = 2, 5 do
            ForkThread(measure, initial, ticks)
        end
    end
    ForkThread(measure, 11, 7)
end
