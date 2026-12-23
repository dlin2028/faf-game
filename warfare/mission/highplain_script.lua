local data = import("/maps/highplain/highplain_data.lua").HighPlain
local industry = import("/maps/highplain/highplain_industry.lua")
local general = import("/maps/highplain/highplain_general.lua")
local orders = import("/maps/highplain/highplain_orders.lua")
local combat = import("/maps/highplain/highplain_combat.lua")
local report = import("/maps/highplain/highplain_report.lua")
local count = table.getn
local floor = math.floor

local function search(world, x, z, radius)
    local result = {}
    for row = floor((z - radius) / 96), floor((z + radius) / 96) do
        for col = floor((x - radius) / 96), floor((x + radius) / 96) do
            local bucket = world.cells[row * 64 + col]
            if bucket then
                for i = 1, count(bucket) do
                    local u = bucket[i]
                    local dx, dz = u.x - x, u.z - z
                    if not u.dead and dx * dx + dz * dz <= radius * radius then
                        result[count(result) + 1] = u
                    end
                end
            end
        end
    end
    return result
end

local function index(world, u)
    local key = floor(u.z / 96) * 64 + floor(u.x / 96)
    local bucket = world.cells[key]
    if not bucket then
        bucket = {}
        world.cells[key] = bucket
    end
    bucket[count(bucket) + 1] = u
end

local function retire(world, victim, killer)
    if victim.dead then return end
    victim.dead = true
    victim.hp = 0
    world.byId[victim.id] = nil
    local army = world.armies[victim.army]
    army.lost = army.lost + 1
    if killer and killer.team ~= victim.team then
        local attacker = world.armies[killer.army]
        attacker.kills = attacker.kills + 1
    end
    if victim.site then victim.site.owner = nil end
    for _, job in ipairs(victim.queue) do
        if job.site then job.site.owner = nil end
    end
    if not victim.unit:BeenDestroyed() then victim.unit:Destroy() end
end

local function spawn(world, army, role, x, z)
    local bp = world.catalog[role].bp
    local native = CreateUnitHPR(bp, army.id, x, GetTerrainHeight(x,z), z, 0, army.dir * 1.5707963, 0)
    native:SetFireState("HoldFire")
    if role <= 11 then
        local factor = role <= 7 and 3 or 1.5
        native:SetSpeedMult(factor)
        native:SetAccMult(factor)
        native:SetTurnMult(factor)
    end
    if role == 1 or role == 14 or role == 15 then
        if role == 1 then
            native:SetProductionPerSecondMass(8)
            native:SetProductionPerSecondEnergy(50)
        elseif role == 14 then
            native:SetProductionPerSecondEnergy(110)
        else
            native:SetProductionPerSecondMass(12)
        end
        native:SetProductionActive(true)
    end
    local u = {
        id=tonumber(native:GetEntityId()), unit=native, army=army.id, team=army.team, role=role,
        x=x, y=GetTerrainHeight(x,z), z=z, hp=native:GetHealth(), maxHp=native:GetMaxHealth(),
        dead=false, queue={}, seen=0, cooldown=0, born=world.tick,
    }
    world.units[count(world.units) + 1] = u
    world.byId[u.id] = u
    army.units[count(army.units) + 1] = u
    index(world, u)
    return u
end

local function move(u, x, z)
    x = math.max(2, math.min(2046, x))
    z = math.max(2, math.min(2046, z))
    IssueClearCommands({u.unit})
    IssueMove({u.unit}, {x, GetTerrainHeight(x,z), z})
    u.goalX, u.goalZ = x, z
end

local function refresh(world)
    world.cells = {}
    for _, u in ipairs(world.units) do
        if u.unit:BeenDestroyed() or u.unit:GetHealth() <= 0 then
            world.kill(u)
        else
            u.x, u.y, u.z = u.unit:GetPositionXYZ()
            u.hp = u.unit:GetHealth()
            index(world, u)
        end
    end
end

local function compact(list)
    local alive = 0
    for n = 1, count(list) do
        if not list[n].dead then
            alive = alive + 1
            list[alive] = list[n]
        end
    end
    for n = count(list), alive + 1, -1 do list[n] = nil end
end

local function resolve(world)
    local living = {[2]=0, [3]=0}
    for _, a in ipairs(world.armies) do
        if a.alive and a.commander.dead then
            a.alive = false
            for _, u in ipairs(a.units) do world.kill(u) end
        end
        compact(a.units)
        if a.alive then living[a.team] = living[a.team] + 1 end
    end
    compact(world.units)
    if living[2] == 0 or living[3] == 0 then
        if living[2] > 0 then world.winner = 2
        elseif living[3] > 0 then world.winner = 3
        else world.winner = 0 end
    end
end

local function begin()
    local options = ScenarioInfo.Options or {}
    local pilots = options.HighPlainPilots or "bots"
    local world = {
        tick=GetGameTick(), seed=tonumber(options.HighPlainSeed) or 436,
        pilots=pilots, units={}, cells={}, byId={}, armies={}, sites=data.resources,
        shots={}, impacts={}, flights={}, catalog=industry.Catalog, upgrades=industry.Upgrades,
        move=move, limit=52,
    }
    world.near = function(x,z,r) return search(world,x,z,r) end
    world.kill = function(victim,killer) retire(world,victim,killer) end
    world.spawn = function(a,role,x,z) return spawn(world,a,role,x,z) end

    for id, start in ipairs(data.starts) do
        local a = {
            id=id, team=start.team, x=start.x, z=start.z, dir=start.team==2 and 1 or -1,
            auto=id > 2 or pilots=="bots" or (id==2 and pilots=="solo"),
            brain=GetArmyBrain(id), units={}, alive=true, mass=0, energy=0,
            incomeMass=0, incomeEnergy=0, spentMass=0, spentEnergy=0,
            tier=1, built=0, lost=0, kills=0,
        }
        world.armies[id] = a
        a.commander = world.spawn(a,1,a.x,a.z)
        industry.Open(world,a)
        general.Initialize(world,a)
    end
    orders.Bind(world)
    return world
end

local function waitFor(tick)
    while GetGameTick() < tick do coroutine.yield(tick - GetGameTick()) end
end

local function battle()
    waitFor(5)
    local world = begin()
    while true do
        world.tick = GetGameTick()
        refresh(world)
        combat.Step(world)
        resolve(world)
        for _, a in ipairs(world.armies) do
            if a.alive then
                industry.Account(a)
                if not world.winner then
                    if a.auto then general.Plan(world,a) end
                    industry.Work(world,a)
                end
            end
        end
        if world.winner or world.tick == 5 or floor(world.tick / 10) * 10 == world.tick then
            report.Frame(world)
        end
        if world.winner then
            LOG("HP END " .. world.tick .. " " .. world.winner)
            Sync.GameEnded = true
            EndGame()
            return
        end
        waitFor(world.tick + 5)
    end
end

function OnPopulate()
    for i, start in ipairs(data.starts) do
        for j = 1, i-1 do
            SetAlliance(i, j, start.team == data.starts[j].team and "Ally" or "Enemy")
        end
    end
end

function OnStart()
    ForkThread(battle)
end
