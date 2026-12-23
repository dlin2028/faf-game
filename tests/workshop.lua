-- Two workshops face each other on the generated test map. Their workers
-- receive orders exclusively through the UI and the network.
local workers, grids, reactors = {}, {}, {}
for i=1,2 do
    workers[i] = CreateUnitHPR('uel0105',i,48+160*(i-1),10,128,0,0,0)
end
for i=1,2 do
    local x = 48+160*(i-1)
    CreateUnitHPR('ueb1105',i,x-4,10,144,0,0,0)
    CreateUnitHPR('ueb1106',i,x+4,10,144,0,0,0)
    grids[i]=GetArmyBrain(i)
end

local function wait(t)
    while GetGameTick()<t do coroutine.yield(1) end
end

ForkThread(function()
    wait(5)
    for i=1,2 do
        grids[i]:GiveResource('MASS',200)
        grids[i]:GiveResource('ENERGY',2000)
    end
    for t=10,1200,10 do
        wait(t)
        for i=1,2 do
            local unit = workers[i]
            local grid = grids[i]
            local p = unit:GetPosition()
            local site = unit:GetUnitBeingBuilt()
            if site and not reactors[i] then reactors[i]=site end
            if t==850 then
                local plant = reactors[i]
                Damage(workers[3-i],plant:GetPosition(),plant,600,'Normal')
            end
            LOG(string.format('YARD tick=%d army=%d x=%.9g z=%.9g mass=%.9g energy=%.9g income=%.9g build=%.9g',
                t,i,p[1],p[3],grid:GetEconomyStored('MASS'),grid:GetEconomyStored('ENERGY'),
                grid:GetEconomyIncome('ENERGY'),site and site:GetFractionComplete() or -1))
        end
        if t==850 then
            for n=850,856 do
                wait(n)
                for i=1,2 do
                    LOG(string.format('TRIP tick=%d army=%d gone=%s income=%g',n,i,
                        tostring(reactors[i]:BeenDestroyed()),grids[i]:GetEconomyIncome('ENERGY')))
                end
            end
        elseif t==870 then
            for id=2,240 do
                local wreck=GetEntityById(id)
                if wreck and wreck:GetMaxHealth()==600 and wreck:GetHealth()==540 then
                    local p=wreck:GetPosition()
                    local time,energy,mass=workers[1]:GetReclaimCosts(wreck)
                    LOG(string.format('YARDSCRAP x=%g z=%g mass=%g energy=%g time=%g',
                        p[1],p[3],mass,energy,time))
                end
            end
        end
    end
    EndGame()
end)
