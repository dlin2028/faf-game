ForkThread(function()
    local player=GetFocusArmy()
    local function send(at,state)
        while GetGameTimeSeconds()<at do WaitSeconds(0.25) end
        SetFireState({assert(GetUnitById(player-1))},state)
    end
    send(player==1 and 2 or 12,2)
    send(115,1)
end)
