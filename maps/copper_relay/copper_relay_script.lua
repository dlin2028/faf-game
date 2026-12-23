-- Copper Relay is a two-player race. Every second the nearer courier
-- transmits a packet. A tie transmits nothing. At 10 min the lead wins.
local runners = {}
function OnPopulate()
    for i = 1, 2 do
        local x = 48 + 160*(i-1)
        SetArmyStart(i, x, 128)
        runners[i] = CreateUnitHPR('uel0105', i, x, 10, 128, 0, 0, 0)
    end
end

local function distance(unit)
    local pos = unit:GetPosition()
    local x, z = pos[1]-128, pos[3]-128
    return x*x + z*z
end

local function relay()
    local score = {0,0}
    for round = 1, 600 do
        while GetGameTick() < 10*round do coroutine.yield(1) end
        local a, b = distance(runners[1]), distance(runners[2])
        if a < b then score[1] = score[1]+1 end
        if b < a then score[2] = score[2]+1 end
        if Sync then Sync.Relay = {score[1],score[2]} end
        LOG(string.format('RELAY tick=%d score=%d,%d d2=%.17g,%.17g', GetGameTick(), score[1], score[2], a, b))
    end
    local winner = 0
    if score[1] ~= score[2] then
        winner = score[1] > score[2] and 1 or 2
        SetArmyOutOfGame(3-winner)
    end
    LOG(string.format('RESULT tick=%d winner=%d score=%d,%d', GetGameTick(), winner, score[1], score[2]))
    EndGame()
end

local function practice()
    local waypoints = {{146,128},{122,119},{128,129},{132,131},{123,122},{126,128}}
    local i = 1
    while GetGameTick() < 6000 do
        local target = waypoints[i]
        IssueMove({runners[2]}, {target[1],10,target[2]})
        i = i % table.getn(waypoints) + 1
        coroutine.yield(500)
    end
end

function OnStart()
    if ScenarioInfo.Options and ScenarioInfo.Options.RelayPractice == 'on' then
        ForkThread(practice)
    end
    ForkThread(relay)
end
