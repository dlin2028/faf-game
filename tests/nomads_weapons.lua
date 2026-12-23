
-- Run this read-only probe after the roster callback appends the orbiter.
ForkThread(function()
    while GetGameTick()<1 do coroutine.yield(1) end
    for _,u in ipairs(actors) do
        local count=u:GetWeaponCount()
        local row='LOADOUT '..u:GetUnitId()..' '..count
        for i=1,count do
            local bp=u:GetWeapon(i):GetBlueprint()
            row=row..' '..tostring(bp.Label)..':'..tostring(bp.Damage)..':'..tostring(bp.MaxRadius)
        end
        LOG(row)
    end
end)
