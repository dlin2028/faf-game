-- Two seats in the AI exhibition also receive production orders over
-- the network. They use the same build queue that a human player uses.
ForkThread(function()
    local army=GetFocusArmy()
    while GetGameTimeSeconds()<3 do WaitSeconds(0.2) end
    for id=0,300 do
        local u=GetUnitById(id)
        if u and u:GetArmy()==army then
            local bp=u:GetUnitId()
            if bp=='ueb0101' or bp=='xnb0101' then
                local kind=bp=='ueb0101' and 'kiln_lancer' or 'xnl0201'
                IssueBlueprintCommandToUnit(u,'UNITCOMMAND_BuildFactory',kind,2,false)
                LOG('CALDERA ORDER',army,id,kind)
                return
            end
        end
    end
    error('No starting plant for '..army)
end)
