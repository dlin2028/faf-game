-- A courier scores by reaching the far bank alive. Both players control
-- two couriers. The sentries cover the central routes, leaving a flank open.
local lanes = {48,208,24,218}
local couriers = {}
for id,x in ipairs(lanes) do
    local player = 1 + (id-1)%2
    couriers[id] = CreateUnitHPR('uel0105',player,x,10,90,0,0,0)
end
CreateUnitHPR('uel0001',2,53,10,128,0,0,0)
CreateUnitHPR('uel0001',1,213,10,128,0,0,0)

ForkThread(function()
    local last = {}
    for t=1,700 do
        while GetGameTick()<t do coroutine.yield(1) end
        for id,unit in ipairs(couriers) do
            local hp = unit:BeenDestroyed() and -1 or unit:GetHealth()
            if last[id]~=hp or t%10==0 then
                local z = hp<0 and -1 or unit:GetPosition()[3]
                LOG(string.format('CROSS tick=%d courier=%d hp=%d z=%.8f',t,id,hp,z))
                last[id] = hp
            end
        end
    end
    local score = {0,0}
    for id,unit in ipairs(couriers) do
        if not unit:BeenDestroyed() and unit:GetPosition()[3]>=150 then
            local player = 1 + (id-1)%2
            score[player] = score[player]+1
        end
    end
    local winner = 0
    if score[1]>score[2] then winner=1 elseif score[2]>score[1] then winner=2 end
    LOG(string.format('CROSSING winner=%d score=%d,%d',winner,score[1],score[2]))
    EndGame()
end)
