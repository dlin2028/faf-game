ForkThread(function()
    local player = GetFocusArmy()
    local function send(at, id, x)
        while GetGameTimeSeconds()<at do WaitSeconds(0.25) end
        local unit = assert(GetUnitById(id))
        IssueUnitCommand({unit}, 'UNITCOMMAND_Move', {x,0,152}, true)
    end
    send(2,player-1,player==1 and 48 or 208)
    send(26,player+1,player==1 and 24 or 218)
end)
