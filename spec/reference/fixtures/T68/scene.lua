local util = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    util.InitializeArmies()
end

local function mark(...)
    local line = 'FLOW'
    for i = 1, table.getn(arg) do
        line = line .. '|' .. tostring(arg[i])
    end
    LOG(line)
end

local function spawn(label, site)
    local name, x, z = site[1], site[2], site[3]
    mark('create', GetGameTick(), label, name, x, z)
    local u = CreateUnitHPR(name, 1, x, GetSurfaceHeight(x, z), z, 0, 0, 0)
    mark('created', GetGameTick(), label)
    return u
end

local function live(u)
    return u and not u:BeenDestroyed() and not u:IsDead()
end

local function status(label, u)
    local tick = GetGameTick()
    if not live(u) then
        mark('absent', tick, label)
        return
    end
    local x, y, z = u:GetPositionXYZ()
    local bp = u:GetBlueprint()
    local f, p = bp.Footprint or {}, bp.Physics or {}
    mark('status', tick, label, u:GetUnitId(), u:GetArmy(), u:GetCurrentLayer(),
        x, y, z, u:IsMobile(), u:IsBeingBuilt(), u:GetFractionComplete(), u:GetHealth(),
        f.SizeX or 0, f.SizeZ or 0, p.SkirtSizeX or 0, p.SkirtSizeZ or 0,
        p.SkirtOffsetX or 0, p.SkirtOffsetZ or 0,
        u:GetProductionPerSecondEnergy(), u:GetProductionPerSecondMass(),
        u:GetConsumptionPerSecondEnergy(), u:GetConsumptionPerSecondMass())
end

local function remove(label, u)
    if u then
        mark('remove', GetGameTick(), label)
        u:Destroy()
        mark('removed', GetGameTick(), label)
    end
end

local function build()
    local brain = GetArmyBrain(1)
    local commander = brain:GetListOfUnits(categories.COMMAND, false, true)[1]
    local A, B, C, builder, power, mass = false, false, false, false, false, false
    local completed = false
    local previous = 0
    local function sample(tick)
        local count, partners, known, extras = 0, 0, 0, 0
        for _, u in ipairs(brain:GetListOfUnits(categories.ALLUNITS, false, false)) do
            if live(u) then
                if u == commander or u == builder or u == power or u == mass then
                    known = known + 1
                elseif u == B or u == C then
                    partners = partners + 1
                elseif u:GetUnitId() == kind then
                    if not A then A = u end
                    if u ~= A then mark('different', tick) end
                    count = count + 1
                else
                    extras = extras + 1
                    status('extra', u)
                end
            end
        end
        mark('counts', tick, count, partners, known, extras, brain:GetEconomyUsage('MASS'),
            brain:GetEconomyUsage('ENERGY'))
        status('A', A)
        status('B', B)
        status('C', C)
        if tick == 5 then
            status('commander', commander)
            status('builder', builder)
            status('power', power)
            status('mass', mass)
        end
        if not completed and live(A) and A:GetFractionComplete() >= 1 and not A:IsBeingBuilt() then
            completed = tick
            mark('complete', tick)
        end
    end
    while GetGameTick() <= limit - 1 do
        local tick = GetGameTick()
        if previous ~= tick then
            mark('begin', tick)
            if tick == 5 then
                builder = spawn('builder', {'uel0309',40.5,40.5})
                power = spawn('power', {'ueb1301',128.5,40.5})
                mass = spawn('mass', {'ueb1302',160.5,40.5})
            end
            if tick == 6 and siteB then B = spawn('B', siteB) end
            if tick == 7 and siteC then C = spawn('C', siteC) end
            if tick == 10 then
                if instant then
                    A = spawn('A', {kind,48.5,40.5})
                else
                    local site = {48.5,16,40.5}
                    local can = builder:CanBuild(kind)
                    local valid = brain:CanBuildStructureAt(kind, site)
                    mark('request', tick, builder:GetUnitId(), kind, can, valid)
                    if not can or not valid then
                        mark('reject', tick)
                        return
                    end
                    IssueBuildMobile({builder}, site, kind, {}, false)
                    mark('issued', tick)
                end
            end
            sample(tick)
            if completed and tick == completed + 20 then
                mark('before', tick)
                remove('C', C)
                remove('B', B)
                mark('after', tick)
                sample(tick)
            end
            mark('finish', tick)
            if completed and tick == completed + 30 then
                mark('done', tick)
                return
            end
            previous = tick
        end
        WaitTicks(1)
    end
    mark('incomplete', GetGameTick())
end

function OnStart()
    ForkThread(function()
        WaitTicks(5)
        build()
    end)
end
