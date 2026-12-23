-- A separate hull per pad. Include rotated and offset collision boxes,
-- several sizes of aircraft, eight empty pads and one reclaim order.
local worker=CreateUnitHPR('uel0105',1,27,10,102,0,0,0)
local limit=worker:GetEntityId()
local storage=CreateUnitHPR('ueb1106',1,19,10,102,0,0,0)
local function collect()
    local used,target=0,nil
    for id=0,limit-1 do
        local obj=GetEntityById(id)
        if obj and not obj:BeenDestroyed() and obj:GetMaxHealth()>50 and not obj.GetWeaponCount then
            local p=obj:GetPosition()
            local box=obj:GetCollisionExtents()
            local time,energy,mass=worker:GetReclaimCosts(obj)
            local row=math.floor((p[3]-75)/27+0.5)
            local col=math.floor((p[1]-30)/28+0.5)
            local pad=row*8+col+1
            if pad==9 then target=obj end
            LOG(string.format('HULL %d %d %.6f %.6f %.6f %.6f %.6f %.6f %.6f %.6f %.6f %.6f %.6f',
                pad,id,obj:GetHealth(),obj:GetMaxHealth(),mass,energy,time,
                box.Min[1]-p[1],box.Min[2]-p[2],box.Min[3]-p[3],
                box.Max[1]-p[1],box.Max[2]-p[2],box.Max[3]-p[3]))
            used=used+1
        end
    end
    return target,used
end
ForkThread(function()
    -- Wait for transient shield components to finish detaching.
    while GetGameTick()<2 do coroutine.yield(1) end
    local target,used=collect()
    for _,tick in ipairs({2,10,20,40,80,300}) do
        while GetGameTick()<tick do coroutine.yield(1) end
        if tick==10 then IssueReclaim({worker},target) end
        LOG(string.format('YARD tick=%d start=%d mass=%.6f removed=%s',GetGameTick(),used,
            storage:GetAIBrain():GetEconomyStored('MASS'),tostring(target:BeenDestroyed())))
    end
    EndGame()
end)
