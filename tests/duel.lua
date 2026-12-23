-- The two human slots choose when to open and cease fire. No simulation
-- script fires the weapons. End the round on remaining hull strength.
local a=CreateUnitHPR('uel0001',1,80,10,108,0,0,0)
local b=CreateUnitHPR('uel0001',2,80,10,125,0,0,0)
a:SetFireState(1)
b:SetFireState(1)
ForkThread(function()
    for t=1,1200 do
        while GetGameTick()<t do coroutine.yield(1) end
        local p,q=a:GetPosition(),b:GetPosition()
        LOG(string.format('DUEL tick=%d state=%d,%d hp=%d,%d positions=%g,%g,%g,%g',
            GetGameTick(),a:GetFireState(),b:GetFireState(),a:GetHealth(),b:GetHealth(),
            p[1],p[3],q[1],q[3]))
    end
    local winner=0
    if a:GetHealth()>b:GetHealth() then winner=1 end
    if b:GetHealth()>a:GetHealth() then winner=2 end
    LOG(string.format('DUELRESULT winner=%d',winner))
    EndGame()
end)
