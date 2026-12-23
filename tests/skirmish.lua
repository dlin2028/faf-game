-- Both players already have units in motion when the outpost comes under fire.
local workers={}
for i=1,2 do
    workers[i]=CreateUnitHPR('uel0105',i,30+160*(i-1),10,128,0,0,0)
end
ForkThread(function()
    while GetGameTick()<100 do coroutine.yield(1) end
    local unit=CreateUnitHPR('uel0001',1,114,10,108,0,0,0)
    local plant=CreateUnitHPR('ueb1101',2,115,10,124,0,0,0)
    for t=100,600,10 do
        while GetGameTick()<t do coroutine.yield(1) end
        local a,b=workers[1]:GetPosition(),workers[2]:GetPosition()
        local gun=unit:GetPosition()
        LOG(string.format('BATTLE tick=%d hp=%d removed=%s gun=%g,%g workers=%g,%g,%g,%g',
            t,plant:BeenDestroyed() and 0 or plant:GetHealth(),tostring(plant:BeenDestroyed()),
            gun[1],gun[3],a[1],a[3],b[1],b[3]))
    end
    EndGame()
end)
