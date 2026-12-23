-- Run the real map scripts on a flat field with synthetic costs of travel and health.
local modules = {}
function import(path)
    if not modules[path] then
        local env = setmetatable({}, {__index = _G})
        local chunk = assert(loadstring(assert(scripts[path], path), path))
        setfenv(chunk, env)()
        modules[path] = env
    end
    return modules[path]
end

local tick, entities, brains = 0, {}, {}
local brain = {}
function brain:GetEconomyStored(key) return self[key] end
function brain:GetEconomyIncome(key) return self.rate[key] end
function brain:TakeResource(key, amount)
    assert(self[key] >= amount and amount > 0)
    self[key] = self[key] - amount
    return amount
end

function GetArmyBrain(id)
    if not brains[id] then
        brains[id] = setmetatable({
            MASS=650, ENERGY=4000, rate={MASS=0, ENERGY=0}, serial=0,
        }, {__index=brain})
    end
    return brains[id]
end

local speeds = {
    uel0001=2, uel0105=2, uel0101=6, uel0201=3.5, uel0202=2.5, uel0103=3,
    uel0104=3, uea0101=16, uea0102=16, uea0103=12, uea0203=10,
}
local health = {
    uel0001=10000, uel0105=120, uel0101=80, uel0201=320, uel0202=720,
    uel0103=190, uel0104=170, uea0101=120, uea0102=210, uea0103=400,
    uea0203=580, ueb0101=2800, ueb0102=2800, ueb2101=790, ueb1101=550, ueb1103=470,
}
local unit = {}
function unit:GetArmy() return self.army end
function unit:GetEntityId() return string.format("%d", self.id) end
function unit:GetPositionXYZ() return self.x, 0, self.z end
function unit:GetHealth() return self.hp end
function unit:GetMaxHealth() return health[self.bp] end
function unit:AdjustHealth(source, delta) self.hp = math.max(0, self.hp + delta) end
function unit:SetProductionPerSecondMass(n) self.mass = n end
function unit:SetProductionPerSecondEnergy(n) self.energy = n end
function unit:SetProductionActive(on) self.on = on end
function unit:SetFireState(name) assert(name == "HoldFire") end
function unit:SetSpeedMult(n) self.speed = speeds[self.bp] * n end
function unit:SetAccMult(n) assert(n > 0) end
function unit:SetTurnMult(n) assert(n > 0) end
function unit:BeenDestroyed() return self.dead end
function unit:Destroy() self.dead = true end

function CreateUnitHPR(bp, id, x, y, z)
    assert(tick >= 4)
    local a = brains[id]
    local u = setmetatable({
        army=id, id=(id-1)*1048576 + a.serial, x=x, z=z, bp=bp,
        hp=assert(health[bp], bp), mass=0, energy=0, moves={},
    }, {__index=unit})
    a.serial = a.serial + 1
    table.insert(entities, u)
    return u
end

function GetTerrainHeight(x, z) return 0 end
function IssueClearCommands(group)
    for _,u in ipairs(group) do u.moves = {} end
end
function IssueMove(group, point)
    for _,u in ipairs(group) do
        assert(not u.dead)
        table.insert(u.moves, point)
    end
end
function IssueGuard(group, target) IssueMove(group, {target.x, 0, target.z}) end

local function travel(u, seconds)
    local goal = u.moves[1]
    if not goal then return end
    local dx, dz = goal[1] - u.x, goal[3] - u.z
    local distance = math.sqrt(dx*dx + dz*dz)
    local step = u.speed * seconds
    if step >= distance then
        u.x, u.z = goal[1], goal[3]
        table.remove(u.moves, 1)
    else
        u.x = u.x + step * dx / distance
        u.z = u.z + step * dz / distance
    end
end

function SetAlliance(i, j, kind)
    assert(kind == (i%2 == j%2 and "Ally" or "Enemy"))
end
function GetGameTick() return tick end
local source
function GetCurrentCommandSource() return source end
function LOG(text) previous, latest = latest, text end
function EndGame() ended = true end
Sync = {}
ScenarioInfo = {Options={HighPlainSeed=seed, HighPlainPilots=mode}}

local orders = import("/maps/highplain/highplain_orders.lua")
local bind = orders.Bind
function orders.Bind(w)
    world = w
    bind(w)
end

function order(seat, op, option, x, z, target, ...)
    source = seat
    local args = {op=op, option=option, x=x, z=z, target=target}
    orders.DoCallback("HighPlainOrder", args, {...})
end

local thread
function ForkThread(fn) thread = coroutine.create(fn) end
local function resume()
    local ok, delay = coroutine.resume(thread)
    if not ok then error(debug.traceback(thread, delay)) end
    assert(ended or delay == 5)
end

function advance(ticks)
    assert(ticks % 5 == 0)
    for _ = 5, ticks, 5 do
        if ended then return end
        tick = tick + 5
        for _,a in ipairs(brains) do a.rate = {MASS=0, ENERGY=0} end
        for _,u in ipairs(entities) do
            if not u.dead then
                if u.on then
                    local rate = brains[u.army].rate
                    rate.MASS = rate.MASS + u.mass/10
                    rate.ENERGY = rate.ENERGY + u.energy/10
                end
                travel(u, 0.5)
            end
        end
        for _,a in ipairs(brains) do
            a.MASS = math.min(650, a.MASS + a.rate.MASS*5)
            a.ENERGY = math.min(4000, a.ENERGY + a.rate.ENERGY*5)
        end
        resume()
    end
end

local mission = import("/maps/highplain/highplain_script.lua")
mission.OnPopulate()
mission.OnStart()
resume()
advance(5)
