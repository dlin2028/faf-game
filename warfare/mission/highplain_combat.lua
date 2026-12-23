-- Distances are yard units. Speed is distance per five-tick combat step.
local sight = {153, 92, 205, 116, 136, 97, 148, 315, 185, 112, 137, 91, 91, 85, 62, 121}
local weapons = {
    [1]  = {range=125, reload=10, damage=166, speed=94},
    [3]  = {range=69,  reload=10, damage=31,  speed=76},
    [4]  = {range=108, reload=15, damage=94,  speed=86},
    [5]  = {range=125, reload=20, damage=185, speed=79},
    [6]  = {range=235, reload=35, damage=231, speed=62, blast=31, minimum=44},
    [7]  = {range=165, reload=10, damage=132, speed=98, blast=18, air=true},
    [9]  = {range=155, reload=10, damage=181, speed=121, air=true},
    [10] = {range=90,  reload=40, damage=356, speed=54, blast=39},
    [11] = {range=110, reload=10, damage=87,  speed=96},
    [16] = {range=155, reload=25, damage=165, speed=80, blast=21},
}

local function airborne(unit)
    return unit.role >= 8 and unit.role <= 11
end

local function distance2(unit, x, z)
    local dx, dz = unit.x - x, unit.z - z
    return dx * dx + dz * dz
end

local function spot(world, observer)
    local vision = sight[observer.role]
    local radar = vision
    if observer.role == 14 then radar = 225 end
    if observer.role == 7 then radar = 181 end
    local contacts = world.near(observer.x, observer.z, radar)
    for i = 1, table.getn(contacts) do
        local enemy = contacts[i]
        if observer.team ~= enemy.team and enemy.seen == 0 then
            local limit = vision
            if airborne(enemy) then limit = radar end
            if distance2(enemy, observer.x, observer.z) <= limit * limit then
                enemy.seen = 1
            end
        end
    end
end

-- The score trades distance against the urgency of the threat.
local function priority(role, target)
    if target == 1 then return 140 end
    if target == 10 or target == 11 then return 82 end
    if role == 10 and target >= 12 then return 90 end
    if role == 6 and (target == 6 or target == 16) then return 85 end
    if role == 11 and target == 7 then return 75 end
    if weapons[target] then return 40 end
    return 0
end

local function acquire(world, shooter, gun, reserved)
    local nearby = world.near(shooter.x, shooter.z, gun.range)
    local nearest = gun.minimum or 0
    local best, high
    for i = 1, table.getn(nearby) do
        local enemy = nearby[i]
        if enemy.team ~= shooter.team and enemy.seen == 1 and airborne(enemy) == (gun.air or false) then
            local d = distance2(enemy, shooter.x, shooter.z)
            if d <= gun.range * gun.range and d >= nearest * nearest then
                if shooter.target == enemy.id then return enemy end
                local score = priority(shooter.role, enemy.role) - math.floor(math.sqrt(d))
                if (reserved[enemy.id] or 0) >= enemy.hp then score = score - 500 end
                if not best or score > high or (score == high and enemy.id < best.id) then
                    best, high = enemy, score
                end
            end
        end
    end
    return best
end

local function rounded(value)
    return math.max(0, math.floor(value + 0.5))
end

local function event(tick, shot, x, z, damage)
    return {tick, shot.source.id, shot.target.id, shot.source.role,
            rounded(shot.x), rounded(shot.z), rounded(x), rounded(z),
            rounded(damage), shot.flight, shot.source.team}
end

local function damageAgainst(source, victim, damage)
    if victim.role == 1 then
        return math.max(1, rounded(damage * 2.6 * victim.maxHp / 10000))
    end
    if victim.role >= 12 then return rounded(damage * 1.6) end
    if victim.role == 5 and (source.role == 3 or source.role == 4) then
        return rounded(damage * 0.74)
    end
    return damage
end

local function launch(world, source, target, gun, reserved)
    local steps = math.max(1, math.ceil(math.sqrt(distance2(source, target.x, target.z)) / gun.speed))
    local shot = {source=source, target=target, x=source.x, z=source.z,
                  aimX=target.x, aimZ=target.z, flight=5 * steps, gun=gun}
    -- Ground bombardment commits to a point. A course change can evade it.
    if gun.blast and not gun.air and target.lastSight == world.tick - 5 then
        shot.aimX = math.max(0, math.min(2048, target.x + (target.x - target.lastX) * steps))
        shot.aimZ = math.max(0, math.min(2048, target.z + (target.z - target.lastZ) * steps))
    end
    local due = world.tick + shot.flight
    if not world.flights[due] then world.flights[due] = {} end
    table.insert(world.flights[due], shot)
    local damage = damageAgainst(source, target, gun.damage)
    reserved[target.id] = (reserved[target.id] or 0) + damage
    table.insert(world.shots, event(world.tick, shot, shot.aimX, shot.aimZ, damage))
    source.cooldown = world.tick + gun.reload
end

local function hit(world, source, victim, raw)
    local instigator = nil
    if not source.dead and not source.unit:BeenDestroyed() then instigator = source.unit end
    local before = victim.unit:GetHealth()
    victim.unit:AdjustHealth(instigator, -damageAgainst(source, victim, raw))
    victim.hp = victim.unit:GetHealth()
    if victim.hp <= 0 then world.kill(victim, source) end
    return before - victim.hp
end

local function impact(world, shot)
    local gun, target = shot.gun, shot.target
    local x, z, amount = shot.aimX, shot.aimZ, 0
    if not target.dead and (gun.air or not gun.blast) then x, z = target.x, target.z end
    if gun.blast then
        local nearby = world.near(x, z, gun.blast)
        for i = 1, table.getn(nearby) do
            local victim = nearby[i]
            if victim.team ~= shot.source.team and airborne(victim) == (gun.air or false) then
                local d = distance2(victim, x, z)
                if d <= gun.blast * gun.blast then
                    local damage = rounded(gun.damage * (1 - 0.7 * math.sqrt(d) / gun.blast))
                    amount = amount + hit(world, shot.source, victim, damage)
                end
            end
        end
    elseif not target.dead then
        amount = hit(world, shot.source, target, gun.damage)
    end
    table.insert(world.impacts, event(world.tick, shot, x, z, amount))
end

function Step(world)
    if world.winner ~= nil then return end
    if not world.flights then world.flights = {} end
    local due = world.flights[world.tick]
    if due then
        for i = 1, table.getn(due) do impact(world, due[i]) end
        world.flights[world.tick] = nil
    end

    local units = world.units
    for i = 1, table.getn(units) do units[i].seen = 0 end
    for i = 1, table.getn(units) do
        if not units[i].dead then spot(world, units[i]) end
    end
    local reserved = {}
    for i = 1, table.getn(units) do
        local source = units[i]
        local gun = weapons[source.role]
        if gun and not source.dead and source.cooldown <= world.tick then
            local target = acquire(world, source, gun, reserved)
            if target then launch(world, source, target, gun, reserved) end
        end
    end
    for i = 1, table.getn(units) do
        local unit = units[i]
        if unit.seen == 1 then
            unit.lastSight, unit.lastX, unit.lastZ = world.tick, unit.x, unit.z
        end
    end
end
