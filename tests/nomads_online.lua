-- Two normal player seats on Caldera. The upgrade and salvo draw
-- from the actual economy. No fixture resources or units are spawned.
ForkThread(function()
    local army=GetFocusArmy()
    local function wait(t)
        while GameTick()<t do WaitSeconds(.1) end
    end
    wait(30)
    local commander,platoon=nil,{}
    for id=0,40 do
        local u=GetUnitById(id)
        if u and u:GetArmy()==army then
            if u:GetUnitId()=='xnl0001' then commander=u end
            if u:GetUnitId()=='kiln_lancer' then table.insert(platoon,u) end
        end
    end
    if army==1 then
        assert(table.getn(platoon)==5)
        IssueUnitCommand(platoon,'UNITCOMMAND_Move',{2746,10,256},true)
        LOG('BARRAGE defense '..GameTick())
        return
    end
    assert(commander)
    SelectUnits({commander})
    SimCallback({Func='ToggleOvercharge',Args={}},true)
    for i,z in ipairs({252,255,258,261}) do
        __engine_build_click({commander},'xnb1101',{2843,10,z},i==1)
    end
    wait(650)
    IssueUnitCommand({commander},'UNITCOMMAND_Script',{TaskName='EnhanceTask',Enhancement='OrbitalBombardment'},false)
    LOG('BARRAGE requested '..GameTick())
    local panel=import('/lua/ui/game/gamemain.lua').Nomad
    local function state() return panel[commander:GetEntityId()] or {} end
    while not state().loading do WaitSeconds(.1) end
    assert(state().tier==1 and state().automatic and state().reload)
    LOG('BARRAGE loading '..GameTick())
    while state().ammo~=1 do WaitSeconds(.1) end
    LOG('BARRAGE armed '..GameTick())
    IssueUnitCommand({commander},'UNITCOMMAND_Tactical',{2746,10,256},true)
    while state().ammo~=0 do WaitSeconds(.1) end
    LOG('BARRAGE fired '..GameTick())
    while state().ammo~=1 do WaitSeconds(.1) end
    LOG('BARRAGE rearmed '..GameTick())
end)
