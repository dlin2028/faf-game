-- A fatal fifth hit exercises death, wreck creation and fragment motion.
local attacker = CreateUnitHPR('uel0105',1,60,10,110,0,0,0)
local defender = CreateUnitHPR('uel0105',2,55,10,110,0,0,0)
ForkThread(function()
    for i=1,5 do
        while GetGameTick()<10*i do coroutine.yield(1) end
        Damage(attacker,defender:GetPosition(),defender,30,'Normal')
        LOG(string.format('HIT tick=%d hp=%d removed=%s',
            GetGameTick(),defender:GetHealth(),tostring(defender:BeenDestroyed())))
    end
    while GetGameTick()<80 do coroutine.yield(1) end
    for id=2,20 do
        local obj=GetEntityById(id)
        if obj and obj:GetMaxHealth()==150 then
            local seconds,energy,mass=attacker:GetReclaimCosts(obj)
            LOG(string.format('SCRAP hp=%.6g mass=%.6g energy=%.6g time=%.6g',
                obj:GetHealth(),mass,energy,seconds))
        end
    end
    while GetGameTick()<300 do coroutine.yield(1) end
    LOG('REMOVED '..tostring(defender:BeenDestroyed()))
    EndGame()
end)
