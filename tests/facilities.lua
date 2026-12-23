-- Two independent supply chains. A 300-tick build at full funding should
-- finish at the same time for both plants despite their different costs.
local builders,plants={},{}
local function wait(t)
    while GetGameTick()<t do coroutine.yield(1) end
end
for i=1,2 do
    builders[i]=CreateUnitHPR('uel0001',i,80*i+0.5,10,110.5,0,0,0)
end
ForkThread(function()
    wait(10)
    for i,id in ipairs({'ueb0101','ueb0102'}) do
        IssueBuildMobile({builders[i]},{80*i-4.5,10,110.5},id,{})
    end
    for _,t in ipairs({11,12,21,111,161,310,311,312,375,376,600}) do
        wait(t)
        for i=1,2 do
            local brain=GetArmyBrain(i)
            local site=builders[i]:GetUnitBeingBuilt()
            if site then plants[i]=site end
            local plant=assert(plants[i])
            local q=assert(plant:GetRallyPoint())
            LOG(string.format('WORKS tick=%d army=%d active=%s progress=%.6f rally=%g,%g stored=%.1f,%g',
                GetGameTick(),i,tostring(site~=nil),plant:GetFractionComplete(),q[1],q[3],
                brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY')))
            if t==375 then brain:GiveResource('MASS',1000) end
        end
    end
    EndGame()
end)
