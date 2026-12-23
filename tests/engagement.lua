-- Same lane, actors and initial fire state for each counterfactual.
-- The driver supplies route, total duration and which unit gets an order.
local units={
    CreateUnitHPR('uel0001',1,80,10,108,0,0,0),
    CreateUnitHPR('uel0001',2,80,10,125,0,0,0),
}
if single then units[2]:SetFireState(1) end

local function metrics(unit)
    if unit:BeenDestroyed() then return '-1 - -' end
    local p=unit:GetPosition()
    return string.format('%d %.8f %.8f',unit:GetHealth(),p[1],p[3])
end

ForkThread(function()
    for tick=1,duration do
        while GetGameTick()<tick do coroutine.yield(1) end
        if tick==100 and active then
            IssueMove({units[active]},{destinationX,10,destinationZ})
        end
        LOG(string.format('ENGAGE %d %s %s',GetGameTick(),metrics(units[1]),metrics(units[2])))
    end
    EndGame()
end)

-- Read the public weapon controller independently of health and position.
-- The two implementations attach their guns to different models.
if single then
    local gun=units[1]:GetWeapon(1)
    local controller=assert(gun.mount or gun.AimControl)
    local muzzle=gun.mount and 'Nozzle' or gun:GetBlueprint().RackBones[1].MuzzleBones[1]
    ForkThread(function()
        for t=1,duration do
            while GetGameTick()<t do coroutine.yield(1) end
            local h,p=moho.AimManipulator.GetHeadingPitch(controller)
            local pos=units[1]:GetPosition(muzzle)
            LOG(string.format('TRACK %d %.10f %.10f %.10f %.10f %.10f',GetGameTick(),h,p,pos[1],pos[2],pos[3]))
        end
    end)
end
