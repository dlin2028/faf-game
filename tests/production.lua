-- Both armies start with one builder. Each player chooses a factory and
-- sends a counted production order. The first pair of workers wins.
local leaders={}
for i=1,2 do
    leaders[i]=CreateUnitHPR('uel0001',i,80*i+0.5,10,110.5,0,0,0)
end
local finished={}
local function sample(t,i)
    local b=GetArmyBrain(i)
    local plant
    local rows={}
    local complete=0
    for _,u in ipairs(b:GetListOfUnits(categories.ALLUNITS,false)) do
        if u:GetUnitId()=='uel0105' then
            local p=u:GetPosition()
            local f=u:GetFractionComplete()
            if f==1 then complete=complete+1 end
            table.insert(rows,string.format('%d/%.6f/%.4f/%.6f/%.6f/%.6f/%d',u:GetEntityId(),f,
                u:GetHealth(),p[1],p[2],p[3],u:IsUnitState('Attached') and 1 or 0))
        elseif u:GetUnitId()~='uel0001' then
            plant=u
        end
    end
    table.sort(rows)
    if complete==2 and not finished[i] then finished[i]=t end
    LOG(string.format('LINE t=%d i=%d mass=%.6f power=%.6f plant=%s/%d/%.6f/%d workers=%s',t,i,
        b:GetEconomyStored('MASS'),b:GetEconomyStored('ENERGY'),plant and plant:GetUnitId() or '-',
        plant and plant:GetEntityId() or -1,plant and plant:GetFractionComplete() or -1,
        plant and table.getn(plant:GetCommandQueue()) or 0,table.getn(rows)>0 and table.concat(rows,'|') or '-'))
end
ForkThread(function()
    for t=1,900 do
        while GetGameTick()<t do coroutine.yield(1) end
        for i=1,2 do sample(GetGameTick(),i) end
    end
    local a,b=assert(finished[1]),assert(finished[2])
    LOG(string.format('PRODUCED a=%d b=%d winner=%d',a,b,a==b and 0 or (a<b and 1 or 2)))
    EndGame()
end)
