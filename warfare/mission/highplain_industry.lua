local count = table.getn

local function item(bp,mass,energy,ticks,tier)
    return {bp=bp, mass=mass, energy=energy, ticks=ticks, tier=tier or 1}
end

Catalog = {
    item("uel0001", 0, 0, 0),
    item("uel0105", 48, 190, 40),
    item("uel0101", 24, 100, 30),
    item("uel0201", 54, 230, 45),
    item("uel0202", 96, 380, 65, 2),
    item("uel0103", 68, 320, 55),
    item("uel0104", 45, 240, 40),
    item("uea0101", 28, 230, 40),
    item("uea0102", 52, 410, 50),
    item("uea0103", 80, 620, 65),
    item("uea0203", 112, 740, 75, 2),
    item("ueb0101", 200, 950, 95),
    item("ueb0102", 195, 1200, 100),
    item("ueb1101", 56, 125, 40),
    item("ueb1103", 45, 210, 35),
    item("ueb2101", 110, 570, 65),
}
Upgrades = {
    [2]={mass=180, energy=1200},
    [3]={mass=300, energy=1800},
}

function Account(a)
    a.mass = a.brain:GetEconomyStored("MASS")
    a.energy = a.brain:GetEconomyStored("ENERGY")
    a.incomeMass = a.brain:GetEconomyIncome("MASS") * 10
    a.incomeEnergy = a.brain:GetEconomyIncome("ENERGY") * 10
end

local function pay(a, cost)
    if a.mass < cost.mass or a.energy < cost.energy then return false end
    local m = a.brain:TakeResource("MASS",cost.mass)
    local e = a.brain:TakeResource("ENERGY",cost.energy)
    a.spentMass = a.spentMass + m
    a.spentEnergy = a.spentEnergy + e
    a.mass, a.energy = a.mass - m, a.energy - e
    return true
end

function Promote(a,tier)
    if tier ~= a.tier + 1 or not Upgrades[tier] then return false end
    Account(a)
    if not pay(a, Upgrades[tier]) then return false end
    a.tier = tier
    return true
end

function Deposit(world,x,z,reach)
    local best, distance = nil, reach * reach
    for _, site in ipairs(world.sites) do
        if site.type == "Mass" and not site.owner then
            local dx, dz = site.x-x, site.z-z
            local d = dx*dx + dz*dz
            if d <= distance then
                best, distance = site, d
            end
        end
    end
    return best
end

function Open(world,a)
    local function add(role,dx,dz)
        return world.spawn(a,role,a.x+a.dir*dx,a.z+dz)
    end
    add(12,-4,-23)
    add(13,-4,23)
    add(14,-23,0)
    local site = Deposit(world,a.x,a.z,40)
    local extractor = world.spawn(a,15,site.x,site.z)
    extractor.site, site.owner = site, extractor
    add(2,7,-6)
    add(2,7,6)
    add(3,30,0)
    add(4,26,-8)
    add(4,26,8)
    add(6,18,16)
    add(7,18,-16)
    add(8,37,14)
    add(9,37,-14)
end

function Train(world,u,role)
    local a = world.armies[u.army]
    if count(u.queue) >= 12 or not Catalog[role] or a.tier < Catalog[role].tier then return false end
    if (u.role == 12 and role >= 2 and role <= 7) or (u.role == 13 and role >= 8 and role <= 11) then
        table.insert(u.queue,{role=role})
        return true
    end
    return false
end

function Build(world,u,role,x,z)
    if u.role > 2 or count(u.queue) >= 6 or role < 12 or role > 16 then return false end
    if x < 5 or x > 2043 or z < 5 or z > 2043 then return false end
    local job = {role=role, x=x, z=z}
    if role == 15 then
        local site = Deposit(world,x,z,14)
        if not site then return false end
        job.x, job.z, job.site = site.x, site.z, site
        site.owner = u
    else
        for _, other in ipairs(world.near(x,z,9)) do
            if other.role >= 12 then return false end
        end
    end
    table.insert(u.queue, job)
    return true
end

local function complete(world,a,u,job)
    if job.role >= 12 then
        local building = world.spawn(a,job.role,job.x,job.z)
        if job.site then
            building.site = job.site
            job.site.owner = building
        end
    else
        local rank = a.built - math.floor(a.built/7)*7 - 3
        local recruit = world.spawn(a,job.role,u.x + a.dir*10,u.z + rank*2)
        world.move(recruit,u.rallyX or u.x + a.dir*48,u.rallyZ or u.z + rank*5)
    end
    table.remove(u.queue,1)
    a.built = a.built + 1
end

local function advance(world,a,u,job)
    if job.x then
        local dx,dz = job.x-u.x,job.z-u.z
        if dx*dx + dz*dz > 17*17 then
            if not job.march or job.march + 90 <= world.tick then
                world.move(u,job.x-a.dir*4,job.z)
                job.march = world.tick
            end
            return
        end
    end
    if not job.start then
        local cost = Catalog[job.role]
        if not pay(a,cost) then return end
        job.start = world.tick
        local discount = job.role <= 11 and (a.tier-1)*5 or 0
        job.finish = world.tick + cost.ticks - discount
    elseif world.tick >= job.finish then
        complete(world,a,u,job)
    end
end

function Work(world,a)
    local length = count(a.units)
    for i=1,length do
        local producer = a.units[i]
        if count(a.units) >= world.limit then return end
        if producer.queue[1] then advance(world,a,producer,producer.queue[1]) end
    end
end
