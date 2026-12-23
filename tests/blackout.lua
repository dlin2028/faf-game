-- Sudden loss of all generation also checks when production stops.
local worker = CreateUnitHPR('uel0105',1,60,10,110,0,0,0)
local generator = CreateUnitHPR('ueb1101',2,55,10,110,0,0,0)
local grid = GetArmyBrain(2)
ForkThread(function()
    for t=10,300,10 do
        while GetGameTick()<t do coroutine.yield(1) end
        if t==50 then Damage(worker,generator:GetPosition(),generator,600,'Normal') end
        LOG(string.format('GRID tick=%d income=%g removed=%s',GetGameTick(),
            grid:GetEconomyIncome('ENERGY'), tostring(generator:BeenDestroyed())))
        if t==80 then
            for id=2,20 do
                local wreck=GetEntityById(id)
                if wreck and wreck:GetMaxHealth()==600 then
                    local time,energy,mass=worker:GetReclaimCosts(wreck)
                    LOG(string.format('SCRAP hp=%.6g mass=%.6g energy=%.6g time=%.6g',
                        wreck:GetHealth(),mass,energy,time))
                end
            end
        end
    end
    EndGame()
end)
