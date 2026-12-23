function DoCallback(name,args,units)
    if name~='ToggleOvercharge' and name~='OrbitalReload' then return end
    for _,u in ipairs(units or {}) do
        if u:GetUnitId()=='xnl0001' and OkayToMessWithArmy(u:GetArmy()) then
            if name=='ToggleOvercharge' then
                import('/lua/sim/Ordnance.lua').Toggle(u)
            elseif u.battery and type(args)=='table' then
                u:SetAutoMode(args.enabled==true)
            end
            u:NotifyPanel()
        end
    end
end
