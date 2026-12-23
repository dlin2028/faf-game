-- Bridge the installed game's terminal result to the headless server.
-- Let the installed methods decide and publish every individual outcome.
local function observe(send)
    return function(self)
        local before = table.getn(Sync.GameResult)
        send(self)
        for i = before+1,table.getn(Sync.GameResult) do
            local row = Sync.GameResult[i]
            LOG('DELTA result '..row[1]..' '..row[2]..' '..GetGameTick())
            if row[2] == 'victory' or row[2] == 'draw' then
                Sync.GameEnded = true
            end
        end
    end
end
AIBrain.OnDefeat = observe(AIBrain.OnDefeat)
AIBrain.OnVictory = observe(AIBrain.OnVictory)
AIBrain.OnDraw = observe(AIBrain.OnDraw)
