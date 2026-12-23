-- Test breakup at angles outside the calibration set, including slopes.
-- Keep a worker away from the test stands until the movement test.
local worker=CreateUnitHPR('uel0105',1,42,10,128,0,0,0)
local rows={
    {'desert','cactus01','1','2'}, {'desert','manzanita01','1','2'},
    {'evergreen','brch01','01','02'}, {'evergreen','dc01','1','2'},
    {'evergreen','oak01','1','2'}, {'evergreen','pine06_big','a','b'},
    {'evergreen','pine06','a','b'}, {'evergreen','pine07','a','b'},
    {'lava','dead01','1','2'}, {'redrocks','carotenoid01','1','2'},
    {'redrocks','redtree01','1','2'}, {'tropical','ficus01','1','2','3'},
    {'tropical','ficus02','1','2','3'}, {'tropical','palm01','1','2','3','4'},
    {'tropical','palm02','1','2','3','4'}, {'tundra','tund_pine01','1','2'},
}
local debris,groups,mass,energy={},0,0,0
local function disturb(name)
    groups=groups+1
    local x,z=16+20*(groups%12),18+20*math.floor(groups/12)
    local group = CreatePropHPR(name,x,GetTerrainHeight(x,z),z,17.125*groups,groups%11-5,7-groups%15)
    local first=group:GetEntityId()+1
    Damage(worker,{x,10,z-1},group,1,'Force')
    assert(group:BeenDestroyed())
    for i=first,first+100 do
        local t=GetEntityById(i)
        if not t then break end
        assert(not t:BeenDestroyed() and t:GetHealth()==50)
        local a,b=t.MaxMassReclaim or 0,t.MaxEnergyReclaim or 0
        local key=t:GetBlueprint().BlueprintId
        LOG(string.format('DEBRIS %d %d %s %.3f %.3f',groups,i-first+1,key,a,b))
        mass,energy=mass+a,energy+b
        table.insert(debris,t)
    end
end
for n=1,3 do
    for _,row in ipairs(rows) do
        for i=3,table.getn(row) do
            disturb('/env/'..row[1]..'/props/trees/groups/'..row[2]..'_group'..row[i]..'_prop.bp')
        end
    end
end

local pines={}
for i=1,24 do
    local pine=CreatePropHPR('/env/evergreen/props/trees/pine07_prop.bp',45+i,10,128,0,0,0)
    table.insert(pines,pine)
end
IssueMove({worker},{80,10,128})
ForkThread(function()
    for _,tick in ipairs({1,20,100,300,450,600,850,1200}) do
        while GetGameTick()<tick do coroutine.yield(1) end
        if tick==20 then
            for i=1,table.getn(debris),3 do
                local tree=debris[i]
                Damage(worker,tree:GetPosition(),tree,1,'Fire')
            end
        end
        local live,damage,standing=0,0,0
        for _,tree in ipairs(debris) do
            if not tree:BeenDestroyed() then
                live=live+1
                damage=damage+50-tree:GetHealth()
            end
        end
        for _,pine in ipairs(pines) do
            if not pine:BeenDestroyed() then standing=standing+1 end
        end
        LOG(string.format('GROVE tick=%d groups=%d mass=%.2f energy=%.2f trees=%d damage=%d lane=%d',
            tick,groups,mass,energy,live,damage,standing))
    end
    EndGame()
end)
