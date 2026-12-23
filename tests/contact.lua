-- Autonomous fire control, projectile impact and damage to a structure.
local dx, dz = 0, 16
local gun = CreateUnitHPR('uel0001',1,68,10,128,0,0,0)
local plant = CreateUnitHPR('ueb1101',2,68+dx,10,128+dz,0,0,0)
ForkThread(function()
    local last
    for t=1,300 do
        while GetGameTick()<t do coroutine.yield(1) end
        local hp = plant:BeenDestroyed() and 0 or plant:GetHealth()
        local state = string.format('hp=%d removed=%s',hp,tostring(plant:BeenDestroyed()))
        if last~=state or t%10==0 then
            LOG(string.format('CONTACT tick=%d %s',t,state))
            last=state
        end
    end
    EndGame()
end)
