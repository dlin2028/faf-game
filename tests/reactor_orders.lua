ForkThread(function()
    local player=GetFocusArmy()
    local at=player==1 and 2 or 12
    while GetGameTimeSeconds()<at do WaitSeconds(0.25) end
    SetFireState({assert(GetUnitById(player-1))},2)
end)
