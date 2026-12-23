local c=CreateUnitHPR('xnl0001',1,80,10,120,0,0,0)
local b=c:GetAIBrain()
for i=1,8 do
    CreateResourceDeposit('Mass',32+i*6,10,60,1)
    CreateUnitHPR('xnb1103',1,32+i*6,10,60,0,0,0)
end
local target=CreateUnitHPR('xnb0101',2,150,10,120,0,0,0)
target:SetMaxHealth(30000)
target:SetHealth(nil,30000)
b:GiveStorage('ENERGY',300000)
b:GiveResource('ENERGY',300000)
ForkThread(function()
    for t=1,limit do
        while GetGameTick()<t do coroutine.yield(1) end
        if t==20 then IssueScript({c},{TaskName='EnhanceTask',Enhancement='OrbitalBombardment'}) end
        if t==upgrade then IssueScript({c},{TaskName='EnhanceTask',Enhancement='OrbitalBombardmentHeavy'}) end
        if t==1500 or t==reload then IssueSiloBuildTactical({c}) end
        if strikes[t] then IssueTactical({c},{150,10,120}) end
        local row=string.format('SHOT %d %.5f %.5f %.5f %.5f %d %d',GetGameTick(),b:GetEconomyStored('MASS'),
            b:GetEconomyStored('ENERGY'),b:GetEconomyRequested('ENERGY'),c:GetWorkProgress(),c:GetTacticalSiloAmmoCount(),target:GetHealth())
        LOG(row)
    end
    EndGame()
end)
