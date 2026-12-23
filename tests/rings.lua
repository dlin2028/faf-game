-- A fatal hit, commanders in both damage bands and one beyond both.
local function deploy(army,x)
    local u=CreateUnitHPR('uel0001',army,x,10,108,0,0,0)
    u:SetFireState(1)
    return u
end
local center,near,outer,far=deploy(1,80),deploy(2,105),deploy(2,115),deploy(2,128)
local function health(unit)
    if unit:BeenDestroyed() then return -1 end
    return unit:GetHealth()
end
ForkThread(function()
    for tick=1,1500 do
        while GetGameTick()<tick do coroutine.yield(1) end
        if tick==10 then Damage(nil,center:GetPosition(),center,12000,'Normal') end
        if tick==1 or tick==10 or tick==11 or tick%50==0 then
            LOG(string.format('RADIUS tick=%d hp=%d,%d,%d,%d', GetGameTick(),
                health(center),health(near),health(outer),health(far)))
        end
    end
    EndGame()
end)
