-- Start with one human army on the supplied terrain. Use a line of small,
-- damageable probes to observe the radius and timing of the arrival.
local leader = assert(GetUnitById(36))
local origin = leader:GetPosition()
local probes = {}
for i=0,80 do
    local prop = CreatePropHPR('/env/common/props/massdeposit01_prop.bp',
        origin[1]+i/2, origin[2], origin[3], 0,0,0)
    table.insert(probes, prop)
end
local friend = CreateUnitHPR('uel0105',1,origin[1]+3,origin[2],origin[3],0,0,0)
ForkThread(function()
    local previous
    while GetGameTick() <= 120 do
        local hits,health = 0,0
        for _,prop in ipairs(probes) do
            local hp = prop:GetHealth()
            if hp < 50 then hits=hits+1 end
            health=health+hp
        end
        local state = string.format('busy=%s blocked=%s hits=%d hp=%d units=%d,%d',
            tostring(leader:IsUnitState('Busy')),tostring(leader:IsUnitState('BlockCommandQueue')),
            hits,health,leader:GetHealth(),friend:GetHealth())
        if state~=previous then
            LOG(string.format('LAND tick=%d %s', GetGameTick(), state))
            previous=state
        end
        coroutine.yield(1)
    end
end)
