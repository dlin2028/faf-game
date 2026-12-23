local industry = import("/maps/highplain/highplain_industry.lua")
local count = table.getn
local floor = math.floor
local function mod(n,d) return n - floor(n/d)*d end

-- Independent, reproducible streams. A reinforcement decision in one army
-- must not draw a different plan for its allies.
local function draw(a,n)
    a.state = mod(a.state*251+47,32749)
    return mod(a.state,n)
end

function Initialize(world,a)
    a.state = mod(world.seed + 829*a.id,32749)
    a.doctrine = draw(a,3)
    a.march = 40 + draw(a,10)*5
    a.flank = draw(a,2) == 1 and 1 or -1
    a.nextPlan = 5
end

local land = {
    {4,4,6,5,7,4,5,3},
    {6,4,7,6,4,4,5,6},
    {7,4,4,5,6,4,7,5},
}
local air = {
    {10,9,10,11,8,10},
    {9,10,9,11,10,8},
    {10,11,9,10,9,11},
}

local function inventory(a)
    local force = {}
    for i=1,16 do force[i] = 0 end
    for _, u in ipairs(a.units) do
        force[u.role] = force[u.role]+1
        for _, job in ipairs(u.queue) do force[job.role] = force[job.role]+1 end
    end
    return force
end

local function recruit(world,a,u,f)
    local cycle = u.role == 12 and land[a.doctrine+1] or air[a.doctrine+1]
    local role = cycle[1+mod(u.output or 0,count(cycle))]
    if u.role == 12 then
        if f[2] < 2 then role = 2
        elseif f[7] < 2 and f[4] > 3 then role = 7
        elseif role == 5 and a.tier < 2 then role = 4 end
    else
        if f[8] < 1 then role = 8
        elseif f[9] < 1 then role = 9
        elseif role == 11 and a.tier < 2 then role = 10 end
    end
    if industry.Train(world,u,role) then
        u.output = (u.output or 0) + 1
        f[role] = f[role]+1
    end
end

local function develop(world,a,u,f)
    local role,x,z
    if f[12] == 0 then role,x,z = 12,a.x-4*a.dir,a.z-23
    elseif f[13] == 0 then role,x,z = 13,a.x-4*a.dir,a.z+23
    elseif f[14] < 2 then role,x,z = 14,a.x-27*a.dir,a.z+12*f[14]
    elseif f[15] < 3 then
        local site = industry.Deposit(world,a.x,a.z,90)
        if site then role,x,z=15,site.x,site.z end
    elseif f[12] < 2 then role,x,z = 12,a.x+45*a.dir,a.z-38
    elseif f[16] < 2 then role,x,z = 16,a.x+62*a.dir,a.z-24+48*f[16]
    elseif f[15] < 5 then
        local site = industry.Deposit(world,a.x+185*a.dir,a.z,140)
        if site then role,x,z=15,site.x,site.z end
    elseif f[14] < 3 then role,x,z = 14,a.x-27*a.dir,a.z-23
    elseif f[13] < 2 then role,x,z = 13,a.x+48*a.dir,a.z+43
    end
    if role and industry.Build(world,u,role,x,z) then f[role] = f[role]+1 end
end

local function objective(world,a)
    local best, cost
    for _, other in ipairs(world.armies) do
        if other.alive and other.team ~= a.team then
            local lane = math.max(128, math.min(1920, a.z + a.flank*180))
            local score = math.abs(a.x-other.x)*0.4 + math.abs(lane-other.z)
            if other.commander.seen == 1 then
                score = score - 250 - (1-other.commander.hp/other.commander.maxHp)*350
            end
            if not cost or score < cost then
                best, cost = other, score
            end
        end
    end
    return best
end

local function deploy(world,a)
    local enemy = objective(world,a)
    local x,z = enemy.x,enemy.z
    if enemy.commander.seen == 1 then x,z = enemy.commander.x,enemy.commander.z end
    if a.focus ~= enemy.id or enemy.commander.seen == 1 then
        a.focus = enemy.id
        a.lossesAtContact = a.lost
    end
    -- After losing a full army without sighting the target, approach from
    -- behind its base. The long route needs a clear flank to succeed.
    local detour = a.tier == 3 and a.lost - a.lossesAtContact >= world.limit and math.abs(a.z - z) > 640
    local viaX,viaZ = x + a.dir*175, a.z
    for _, u in ipairs(a.units) do
        if u.role >= 3 and u.role <= 11 then
            local dx, dz = -a.dir*draw(a,38), draw(a,74)-37
            if u.role == 6 then dx = -a.dir*130 end
            if u.role == 8 or u.role == 3 then dx = a.dir*42 end
            if detour then
                if u.route ~= enemy.id then
                    world.move(u,viaX + dx,viaZ + dz)
                    IssueMove({u.unit},{x+dx,GetTerrainHeight(x+dx,z+dz),z+dz})
                    u.route, u.deployed = enemy.id,enemy.id
                end
            elseif u.route or u.deployed ~= enemy.id or u.role >= 8 then
                world.move(u,x+dx,z+dz)
                u.route, u.deployed = nil,enemy.id
            end
        end
    end
    if a.commander.hp > a.commander.maxHp*0.6 and not a.commander.deployed and
       a.tier >= 2 and count(a.units) > 26 then
        world.move(a.commander,a.x+a.dir*195,a.z+a.flank*48)
        a.commander.deployed = true
    end
    a.march = world.tick + 85 + draw(a,12)*5
end

function Plan(world,a)
    if a.nextPlan > world.tick then return end
    a.nextPlan = world.tick + 10
    local f = inventory(a)
    if a.tier < 3 and a.built >= a.tier*7 then industry.Promote(a,a.tier+1) end
    for _, u in ipairs(a.units) do
        if u.role == 2 and not u.queue[1] then
            develop(world,a,u,f)
        elseif (u.role == 12 or u.role == 13) and not u.queue[1] then
            recruit(world,a,u,f)
        end
    end
    if world.tick >= a.march then deploy(world,a) end
end
