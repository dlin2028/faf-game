-- Four isolated lanes. No overlap of sight or engagement radii between lanes.
local ids={'uel0101','uel0106','uel0201','uel0103'}
local units={}
local plant
local brain=ArmyBrains[1]

if mode=='queue' then
    plant=CreateUnitHPR('ueb0101',1,78.5,10,120.5,0,0,0)
    CreateUnitHPR('uel0001',1,65,10,124,0,0,0)
    brain:GiveResource('MASS',500)
    brain:GiveResource('ENERGY',3000)
else
    for i,id in ipairs(ids) do
        local x=23+i*42
        local shooter=CreateUnitHPR(id,1,x,10,108,0,0,0)
        if mode=='fire' then
            units[i]=CreateUnitHPR('ueb1101',2,x,10,120,0,0,0)
        else
            units[i]=shooter
        end
    end
end

local function sample(i)
    local u=units[i]
    if not u then return '-' end
    if u:BeenDestroyed() then return 'X' end
    local p=u:GetPosition()
    return string.format('%s:%.10f:%.10f:%.10f:%.10f',u:GetUnitId(),u:GetFractionComplete(),u:GetHealth(),p[1],p[3])
end

ForkThread(function()
    for t=1,duration do
        while GetGameTick()<t do coroutine.yield(1) end
        if mode=='queue' then
            if t==10 then
                IssueFactoryRallyPoint({plant},{80,10,130})
                for i=1,4 do
                    IssueBuildFactory({plant},ids[reverse and 5-i or i],1)
                end
            end
            for _,u in ipairs(brain:GetListOfUnits(categories.MOBILE,false)) do
                for i,id in ipairs(ids) do
                    if u:GetUnitId()==id then
                        assert(not units[i] or units[i]==u)
                        units[i]=u
                    end
                end
            end
        elseif mode=='move' and t==20 then
            for _,u in ipairs(units) do IssueMove({u},{u:GetPosition()[1],10,123}) end
        end
        LOG(string.format('GROUND %d %s %s %s %s',GetGameTick(),sample(1),sample(2),sample(3),sample(4)))
    end
    EndGame()
end)
