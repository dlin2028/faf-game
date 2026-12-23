-- Travel across the target bearing, turn and return. The two destinations
-- leave the mortar outside its minimum range throughout the encounter.
local actor=CreateUnitHPR(unitId,1,76,10,108,0.52,0,0)
local target=CreateUnitHPR('ueb1101',2,80,10,119,0,0,0)
local gun=actor:GetWeapon(1)
local muzzle=gun.mount and 'Port' or gun:GetBlueprint().TurretBoneMuzzle
local second=unitId=='uel0106' and (gun.mount and 'Port2' or gun:GetBlueprint().TurretBoneDualMuzzle)
local function xyz(bone)
    local p=bone and actor:GetPosition(bone) or actor:GetPosition()
    return string.format('%.10f %.10f %.10f',p[1],p[2],p[3])
end
ForkThread(function()
    for t=1,duration do
        while GetGameTick()<t do coroutine.yield(1) end
        if t==1 then IssueMove({actor},{85,10,111}) end
        if t==84 then IssueMove({actor},{76,10,108}) end
        local hp=target:BeenDestroyed() and 0 or target:GetHealth()
        LOG(string.format('TRAVERSE %d %d %s %s %s',GetGameTick(),hp,xyz(),xyz(muzzle),second and xyz(second) or '-'))
    end
    EndGame()
end)
