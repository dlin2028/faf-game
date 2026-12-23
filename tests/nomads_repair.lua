local units={}
local source=CreateUnitHPR('xnl0105',2,150,10,120,0,0,0)
for i,id in ipairs({'xnb0101','xnb1101','xnb1103'}) do
    local x=32+i*16
    if i==3 then CreateResourceDeposit('Mass',x,10,60,1) end
    units[i]=CreateUnitHPR(id,1,x,10,60,0,0,0)
end
ForkThread(function()
    for t=1,limit do
        while GetGameTick()<t do coroutine.yield(1) end
        local row='REPAIR '..t
        for i,u in ipairs(units) do
            if t==5 or t==702 then Damage(source,u:GetPosition(),u,100,'Normal') end
            local p=u:GetPosition()
            local q=u:GetOrientation()
            row=row..string.format(' %.10f %.10f %.10f %.10f %.10f %.10f',u:GetHealth(),p[2],q[1],q[2],q[3],q[4])
        end
        LOG(row)
    end
    EndGame()
end)
