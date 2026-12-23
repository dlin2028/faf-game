-- Normal fire and manual overcharge use the same turret. The first
-- overcharge in the repeat case is below the minimum energy threshold.
local commander=CreateUnitHPR('xnl0001',1,80,10,120,0,0,0)
CreateUnitHPR('xnb1105',1,70,10,120,0,0,0)
local target=CreateUnitHPR('xnb0101',2,80,10,138,0,0,0)
local bank=commander:GetAIBrain()
ForkThread(function()
    for t=1,limit do
        while GetGameTick()<t do coroutine.yield(1) end
        if t==supply then bank:GiveResource('ENERGY',9500) end
        if t==shot or t==attempt then IssueOverCharge({commander},target) end
        local p=commander:GetPosition('Muzzle1')
        LOG(string.format('FIRE %d %d %.10f %.10f %d %.10f %.10f %.10f',GetGameTick(),
            target:GetHealth(),bank:GetEconomyStored('ENERGY'),bank:GetEconomyUsage('ENERGY'),
            commander:IsOverchargePaused() and 1 or 0,p[1],p[2],p[3]))
    end
    EndGame()
end)
