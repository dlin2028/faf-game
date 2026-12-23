local army=GetFocusArmy()
LOG('TEST seated '..army)
local commander,plant
for i=0,80 do
    local u=GetUnitById(i)
    if u and u:GetArmy()==army then
        local id=u:GetUnitId()
        if id=='uel0001' or id=='xnl0001' then commander=u end
        if id=='ueb0101' or id=='xnb0101' then plant=u end
    end
end
assert(commander and plant)
local function after(t)
    while GameTick()<t do WaitSeconds(0) end
end
SelectUnits({plant})
IssueBlueprintCommandToUnit(plant,'UNITCOMMAND_BuildFactory',plant:GetUnitId()=='ueb0101' and 'uel0201' or 'xnl0201',2,false)
ForkThread(function()
    local start=GameTick()
    local camera=GetCamera('WorldCamera')
    local focus=plant:GetPosition()
    camera:MoveTo(focus,nil,42,.3)
    after(start+12)
    press('First queue item')
    after(start+24)
    local function quantity(n)
        local q=SetCurrentFactoryForQueueDisplay(plant)
        assert(q and q[1] and q[1].count==n,'expected '..n..' units')
        LOG('PRODUCTION '..q[1].id..' x '..n)
    end
    quantity(3)
    snap('base')
    press('First queue item',true)
    after(start+36)
    quantity(2)
    SelectUnits({commander})
    if army==2 then
        IssueUnitCommand({commander},'UNITCOMMAND_Move',{54,10,128},true)
    else
        IssueUnitCommand({commander},'UNITCOMMAND_Move',{58,10,128},true)
    end
    local ui=import('/lua/ui/game/gamemain.lua')
    local overview=false
    local nextFrame=GameTick()+10
    while not ui.Battle or ui.Battle.winner==nil do
        if GameTick()>=nextFrame then
            if not overview and GameTick()>=740 then
                overview=true
                camera:MoveTo({54,10,128},nil,44,.7)
            elseif not overview then
                camera:MoveTo(commander:GetPosition(),nil,62,.35)
            end
            if army==1 then
                local tick=GameTick()
                LOG('FRAME '..tick)
                snap('battle/'..string.format('%04d',tick))
            end
            nextFrame=nextFrame+10
        end
        WaitSeconds(.1)
    end
    LOG('TEST RESULT '..army..' '..tostring(ui.Battle.winner))
    WaitSeconds(1)
    snap('result')
    press('Return to lobby')
end)
