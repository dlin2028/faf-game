-- Passive samples of both AI players. Leave the normal scenario running.
local function sample(t,i)
    local brain=GetArmyBrain(i)
    local units=brain:GetListOfUnits(categories.ALLUNITS,false)
    local rows={}
    for _,u in ipairs(units) do
        local pos=u:GetPosition()
        local queue={}
        for _,q in ipairs(u:GetCommandQueue()) do
            table.insert(queue,string.format('%d/%s/%.3f/%.3f',q.commandType,q.blueprintId or '-',q.x,q.z))
        end
        local rally='-'
        if u:GetUnitId()=='ueb0101' or u:GetUnitId()=='ueb0102' then
            local r=u:GetRallyPoint()
            if r then rally=string.format('%.6f,%.6f',r[1],r[3]) end
        end
        table.insert(rows,string.format('%d:%s:%.6f:%.6f:%.6f:%.4f:%s:%s',
            u:GetEntityId(),u:GetUnitId(),pos[1],pos[3],u:GetFractionComplete(),u:GetHealth(),
            rally,table.concat(queue,',')))
    end
    table.sort(rows)
    LOG(string.format('BASE tick=%d army=%d mass=%.6f energy=%.6f units=%s',t,i,
        brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),table.concat(rows,'|')))
end
ForkThread(function()
    for _,t in ipairs({1,10,11,12,136,137,138,262,263,264,562,563,564,565,566,571,
                       572,573,600,623,624,625,684,685,686,694,695,696,700,708,716,725,750,800,900,1000,1200}) do
        while GetGameTick()<t do coroutine.yield(1) end
        for i=1,2 do sample(GetGameTick(),i) end
    end
end)
