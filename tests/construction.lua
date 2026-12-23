local worker = CreateUnitHPR('uel0105',1,60,10,110,0,0,0)
local battery = CreateUnitHPR('ueb1105',1,75,10,125,0,0,0)
local silo = CreateUnitHPR('ueb1106',1,78,10,125,0,0,0)
local grid = GetArmyBrain(1)

local function wait(t)
    while GetGameTick()<t do coroutine.yield(1) end
end

local function audit(t)
    wait(t)
    local target = worker:GetUnitBeingBuilt()
    local f = target and target:GetFractionComplete() or -1
    LOG(string.format('PLANT tick=%d progress=%.6f draw=%.6g,%.6g stores=%.6g,%.6g income=%.6g',
        t,f,worker:GetConsumptionPerSecondMass(),worker:GetConsumptionPerSecondEnergy(),
        grid:GetEconomyStored('MASS'),grid:GetEconomyStored('ENERGY'),grid:GetEconomyIncome('ENERGY')))
end
ForkThread(function()
    wait(5)
    grid:GiveResource('MASS',200)
    grid:GiveResource('ENERGY',300)
    IssueBuildMobile({worker},{64,10,110},'ueb1101',{})
    for _,t in ipairs({6,10,50,100,120,150}) do audit(t) end
    grid:GiveResource('ENERGY',1500)
    for _,t in ipairs({151,160,200,300,320,400}) do audit(t) end
    IssueBuildMobile({worker},{60,10,106},'ueb1101',{})
    for _,t in ipairs({401,410,500,650,660,710,800}) do audit(t) end
    EndGame()
end)
