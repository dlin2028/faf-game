-- Exercise the seven ground units independently of the orbital ship
-- that the commander deploys automatically.
local ids=EntityCategoryGetUnitList(categories.NOMADS)
table.sort(ids)
for _,id in ipairs(ids) do LOG('NATIVE '..id) end
local actors={}
local order={}
for i,id in ipairs({'xnl0001','xnl0105','xnl0201','xnb0101','xnb1101','xnb1103','xnb2101','xnb1105'}) do
    if (mode=='squad' and i<=7) or mode==id then
        local x=60+15*i
        if id=='xnb1103' then CreateResourceDeposit('Mass',x,10,120,1) end
        local unit=CreateUnitHPR(id,1,x,10,120,0,0,0)
        table.insert(actors,unit)
        if i<=3 then table.insert(order,{unit=unit,x=x}) end
    end
end

ForkThread(function()
    for t=1,300 do
        while GetGameTick()<t do coroutine.yield(1) end
        if t==1 and mode=='squad' then
            for _,u in ipairs(ArmyBrains[1]:GetListOfUnits(categories.NOMADS,false)) do
                if u:GetUnitId()=='xno0001' then table.insert(actors,u) end
            end
            assert(table.getn(actors)==8)
        end
        if t==60 then
            for _,op in ipairs(order) do IssueMove({op.unit},{op.x,10,135}) end
        end
        local row='ROSTER '..GetGameTick()
        for _,u in ipairs(actors) do
            local p=u:GetPosition()
            row=row..string.format(' %s:%d:%.10f:%.10f:%.10f:%.10f',u:GetUnitId(),u:GetEntityId(),u:GetHealth(),p[1],p[2],p[3])
        end
        LOG(row)
    end
    EndGame()
end)
