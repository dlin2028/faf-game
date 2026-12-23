-- With no power generation, a full capacitor provides a finite energy
-- supply for the initial charge. It should stop drawing when charged.
local battery = CreateUnitHPR('ueb2303',1,80,10,80,0,0,0)
CreateUnitHPR('ueb1105',1,98,10,80,0,0,0)
local grid = battery:GetAIBrain()
grid:GiveResource('ENERGY',5000)
ForkThread(function()
    for t=1,400 do
        while GetGameTick()<t do coroutine.yield(1) end
        LOG(string.format('CHARGE tick=%d requested=%.6f stored=%.6f',GetGameTick(),
            grid:GetEconomyRequested('ENERGY'),grid:GetEconomyStored('ENERGY')))
    end
    EndGame()
end)
