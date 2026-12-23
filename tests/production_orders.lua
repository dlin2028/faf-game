ForkThread(function()
    -- Find the completed factory by type. A peer's turn can arrive first,
    -- so entity IDs cannot be assumed to be consecutive or player ordered.
    local i=GetFocusArmy()
    local kind=i==1 and 'ueb0101' or 'ueb0102'
    while GetGameTimeSeconds()<2 do WaitSeconds(0.25) end
    __engine_build_click({assert(GetUnitById(i-1))},kind,{80*i-5,0,110},true)
    while GetGameTimeSeconds()<40 do WaitSeconds(0.25) end
    for id=2,24 do
        local u=GetUnitById(id)
        if u and u:GetBlueprint().BlueprintId==kind then
            IssueBlueprintCommandToUnit(u,'UNITCOMMAND_BuildFactory','uel0105',2,true)
            return
        end
    end
    error('no factory for army '..i)
end)
