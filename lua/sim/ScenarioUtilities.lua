doscript('/lua/sim/opening.lua')
local function deploy(unit)
    coroutine.yield(30)
    unit:SetBlockCommandQueue(true)
    unit:SetBusy(true)
    unit:SetUnSelectable(true)
    local signal = moho.entity_methods.CreateProjectile(unit, Arrival, 0, 1.35, 0)
    signal:SetCollision(false)
    -- Keep the beacon upright in world space while the commander turns.
    signal:SetOrientation({0,0,0,1}, true)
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
    for _, m in Scenario.MasterChain._MASTERCHAIN_.Markers do
        if m.resource and m.type == 'Mass' then
            local p = m.position
            CreateResourceDeposit('Mass',p[1],p[2],p[3],m.size)
            -- Deposits include a physical marker. Its position in the prop
            -- pool affects later wrecks even when no one mines this site.
            CreatePropHPR('/lua/seam_prop.bp',p[1],p[2],p[3],Random(0,360),0,0)
        end
    end
    -- Create the scout threads first so their moves precede orders from
    -- interrupted commanders when both decisions land on the same tick.
    for _,brain in ipairs(ArmyBrains) do
        local army=ScenarioInfo.ArmySetup[brain.Name]
        if not army.Human and Commanders[army.Faction].land then ForkThread(DispatchScouts,brain) end
    end
    local byName = {}
    for i, brain in ipairs(ArmyBrains) do
        local name = brain.Name
        byName[name] = i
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
        if not army.Human and c.land then
            ForkThread(OpenBase, brain, u, c)
            ForkThread(WatchBase, brain, u)
            ForkThread(Alert, brain, u)
        end
        if ScenarioInfo.Options.PrebuiltUnits == 'Off' then ForkThread(deploy, u) end
        for j = 1,table.getn(ArmyBrains) do
            if i != j then SetAlliance(i, j, 'Enemy') end
        end
    end
    -- Team membership follows the lobby table traversal. The order matters
    -- because linking allies rebuilds visibility on existing units.
    local teams = {}
    for name, army in ScenarioInfo.ArmySetup do
        local i = byName[name]
        if i and army.Team > 1 then
            teams[army.Team] = teams[army.Team] or {}
            table.insert(teams[army.Team], i)
        end
    end
    for team=2,table.getn(ArmyBrains)+1 do
        for _,i in ipairs(teams[team] or {}) do
            for _,j in ipairs(teams[team]) do SetAlliance(i, j, 'Ally') end
        end
    end
end
