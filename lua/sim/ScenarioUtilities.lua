local function deploy(unit)
    coroutine.yield(30)
    unit:SetBlockCommandQueue(true)
    unit:SetBusy(true)
    unit:SetUnSelectable(true)
    local signal = moho.entity_methods.CreateProjectile(unit, Arrival, 0, 1.35, 0)
    signal:SetCollision(false)
    moho.entity_methods.SetMaxHealth(signal, 1)
    moho.entity_methods.SetHealth(signal, unit, 1)
    coroutine.yield(20)
    signal.groundAngle = Random() * 2 * math.pi
    coroutine.yield(2)
    unit:SetBlockCommandQueue(false)
    unit:SetBusy(false)
    unit:SetUnSelectable(false)
end

local function fund(brain, tick)
    coroutine.yield(tick)
    brain:GiveResource('Mass', 650)
    brain:GiveResource('Energy', 4000)
end

function InitializeArmies()
    for i, brain in ipairs(ArmyBrains) do
        local name = brain.Name
        local army = ScenarioInfo.ArmySetup[name]
        local c = Commanders[army.Faction]
        SetArmyEconomy(name, 0, 0)
        local u = CreateInitialArmyUnit(name, c.id)
        u:SetProductionPerSecondMass(1)
        u:SetProductionPerSecondEnergy(20)
        u:SetProductionActive(true)
        for _, sensor in ipairs({'Vision', 'Omni', 'WaterVision'}) do
            moho.entity_methods.InitIntel(u, name, sensor, 26)
            moho.entity_methods.EnableIntel(u, sensor)
        end
        if army.Faction==1 then
            u.arm=CreateBuilderArmController(u, 'Torso','Left_Arm_Barrel','Left_Arm_Muzzle')
        elseif army.Faction==2 then
            u.arm=CreateBuilderArmController(u, 'Torso','Left_Turret','Left_Turret_Muzzle')
        else
            u.arm=CreateBuilderArmController(u,'pivot','tool','probe')
        end
        u.arm:SetAimingArc(-180, 180, 360, -90, 90, 360)
        u:SetCustomName(brain.Nickname)
        ForkThread(fund, brain, c.reserveTick)
        if ScenarioInfo.Options.PrebuiltUnits == 'Off' then ForkThread(deploy, u) end
        for j, peer in ipairs(ArmyBrains) do
            if j > i then
                local ally = army.Team > 1 and army.Team == ScenarioInfo.ArmySetup[peer.Name].Team
                SetAlliance(i, j, ally and 'Ally' or 'Enemy')
            end
        end
    end
end
