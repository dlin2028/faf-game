local function deposit(marker)
    local pos = marker.position
    CreateResourceDeposit(marker.type, pos[1], pos[2], pos[3], marker.size or 1)
    local path = '/env/common/props/'..string.lower(marker.type)..'deposit01_prop.bp'
    CreatePropHPR(path, pos[1], pos[2], pos[3], Random(0,360), 0, 0)
end

local function deploy(leader)
    -- Existing moves continue while new orders wait for deployment.
    while GetGameTick() < 29 do coroutine.yield(1) end
    if leader:BeenDestroyed() then return end
    leader:SetBlockCommandQueue(true)
    leader:SetUnSelectable(true)
    ForkThread(function()
        while GetGameTick() < 30 do coroutine.yield(1) end
        if not leader:BeenDestroyed() then
            leader:CreateProjectile('/signals/landing_proj.bp',0,1.35,0)
        end
    end)
    while GetGameTick() < 50 do coroutine.yield(1) end
    if leader:BeenDestroyed() then return end
    leader:SetUnSelectable(false)
    leader:SetBlockCommandQueue(false)
    leader:SetBusy(false)
end

function InitializeArmies()
    local markers = Scenario.MasterChain._MASTERCHAIN_.Markers
    -- The scenario VM's iteration order determines the entity IDs and
    -- maps the simulation's random headings to the deposits.
    for _,marker in pairs(markers) do
        if marker.resource then deposit(marker) end
    end
    for index, brain in ipairs(ArmyBrains) do
        if brain.Name=='NEUTRAL_CIVILIAN' then
            for other in ipairs(ArmyBrains) do
                if other~=index then SetAlliance(index,other,'Neutral') end
            end
        end
        local scenarioArmy = Scenario.Armies and Scenario.Armies[brain.Name]
        local group = scenarioArmy and scenarioArmy.Units
        if group and group.Units then
            import('/lua/sim/Site.lua').Place(index,group.Units)
        end
        local marker = markers[brain.Name]
        if marker and marker.position then
            local p = marker.position
            SetArmyStart(index, p[1], p[3])
            if ShouldCreateInitialArmyUnits() then
                local faction = brain:GetFactionIndex()
                local starter = faction == 1 and 'uel0001' or 'outrider'
                if faction==5 and import('/lua/Variant.lua').Nomads then starter='xnl0001' end
                local leader = CreateUnitHPR(starter, index, p[1], p[2], p[3], 0,0,0)
                leader:SetBusy(true)
                if brain.computer and starter=='uel0001' then
                    import('/lua/sim/Planner.lua').Launch(brain,leader)
                end
                -- Queue deployment after the opening scenario threads.
                ForkThread(function()
                    coroutine.yield(1)
                    ForkThread(deploy,leader)
                end)
            end
        end
    end
end

function AreaToRect(name)
    local area = assert(Scenario.Areas[name], 'Unknown area '..name)
    return area.rectangle
end
