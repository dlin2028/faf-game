local priorWorld, priorTick
local format = string.format

local function bit(value)
    if value and value ~= 0 then return 1 end
    return 0
end

local function round(value)
    return math.floor(value + 0.5)
end

local function position(value)
    return math.max(0, round(value))
end

local function roster(catalog)
    for role = 1, 16 do
        local spec = catalog[role]
        LOG(format("HP R %d %d %d %d %d", role, round(spec.mass or 0),
            round(spec.energy or 0), spec.ticks or 0, spec.tier))
    end
end

local function army(a)
    LOG(format("HP A %d %d %d %d %d %.0f %.0f %.0f %.0f %.0f %.0f %d %d %d",
        a.id, a.team, bit(a.alive), bit(a.auto), a.tier,
        round(a.mass), round(a.energy), round(10 * a.incomeMass), round(10 * a.incomeEnergy),
        round(a.spentMass), round(a.spentEnergy), a.built, a.lost, a.kills))
end

local function unit(u)
    if bit(u.dead) == 1 or u.hp <= 0 then return nil end
    local first = u.queue[1]
    return format(" %.0f %d %d %d %d %.0f %.0f %d %.0f %d %d %d",
        u.id, u.army, u.role, position(u.x), position(u.z), round(u.hp), round(u.maxHp),
        bit(u.seen), u.target or -1, table.getn(u.queue),
        first and first.role or 0, first and first.finish or 0)
end

local function event(e)
    return format(" %d %.0f %.0f %d %d %d %d %d %d %d %d",
        e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], e[10], e[11])
end

local function batch(tag, limit, rows, encode)
    local line, count, size = tag, 0, 0
    for i = 1, table.getn(rows) do
        local text = encode(rows[i])
        if text then
            if size == limit or string.len(line) + string.len(text) > 880 then
                LOG(line)
                line, size = tag, 0
            end
            line = line .. text
            size, count = size + 1, count + 1
        end
    end
    if size > 0 then LOG(line) end
    return count
end

function Frame(world)
    if priorWorld ~= world then
        roster(world.catalog)
    elseif priorTick == world.tick then
        return
    end
    priorWorld, priorTick = world, world.tick
    LOG(format("HP F %d %d", world.tick, world.seed))
    for i = 1, 16 do army(world.armies[i]) end
    local n = batch("HP U", 8, world.units, unit)
    local s = batch("HP S", 7, world.shots, event)
    local hits = batch("HP I", 7, world.impacts, event)
    LOG(format("HP Z %d %d %d %d", world.tick, n, s, hits))
    world.shots, world.impacts = {}, {}
end

return {Frame = Frame}
