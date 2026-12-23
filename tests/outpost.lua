-- Test connected and disconnected radar loads, and a separately powered
-- interceptor. Construction order and altitude vary across the five pads.
local receptors,plants={},{}
local function link(panel,source,x,z,dx,dz,first)
    local function generator() return CreateUnitHPR(source,1,x+dx,10,z+dz,0,0,0) end
    local g=first and generator()
    local r=CreateUnitHPR(panel,1,x,10,z,0,0,0)
    table.insert(plants,g or generator())
    table.insert(receptors,r)
end
link('ueb3101','ueb1101',42,64,0,2,false)
link('ueb3101','ueb1101',52,64,-2,0,true)
link('ueb3101','ueb1201',72,64,-4,2,true)
link('uab3101','uab1101',102,64,0,2,false)
link('uab3101','uab1101',112,64,0,-2,true)
local sensor=CreateUnitHPR('uab3101',1,156,10,120,0,0,0)
table.insert(receptors,sensor)
table.insert(plants,CreateUnitHPR('uab1101',1,154,10,120,0,0,0))
table.insert(plants,CreateUnitHPR('uab1101',1,158,10,120,0,0,0))
local silo=CreateUnitHPR('ueb2108',2,194,10,128,0,0,0)
CreateUnitHPR('ueb1105',2,206,10,128,0,0,0)
CreateUnitHPR('ueb1106',2,222,10,128,0,0,0)
local army=silo:GetAIBrain()
army:GiveResource('MASS',500)
army:GiveResource('ENERGY',5000)
ForkThread(function()
    for _,t in ipairs({1,2,100,101,150,151,300,301,302,303,400,500,700}) do
        while GetGameTick()<t do coroutine.yield(1) end
        local loads={}
        for _,r in ipairs(receptors) do
            table.insert(loads,string.format('%.2f',r:GetConsumptionPerSecondEnergy()))
        end
        LOG(string.format('OUTPOST tick=%d loads=%s ammo=%d stock=%.2f,%.2f',
            t,table.concat(loads,','),silo:GetTacticalSiloAmmoCount(),
            army:GetEconomyStored('MASS'),army:GetEconomyStored('ENERGY')))
        if t==100 then
            for i=1,6 do plants[i]:Destroy() end
        elseif t==150 then
            plants[7]:Destroy()
        end
    end
    EndGame()
end)
