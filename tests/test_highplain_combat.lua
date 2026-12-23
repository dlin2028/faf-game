-- Run from the project root with a Lua 5.1 interpreter.
dofile("warfare/mission/highplain_combat.lua")

local function field()
    local w = {tick=0, units={}, byId={}, shots={}, impacts={}, deaths={}}
    function w.add(role, id, team, x, hp, z)
        local native = {hp=hp}
        function native:BeenDestroyed() return self.gone end
        function native:GetHealth() assert(not self.gone) return self.hp end
        function native:AdjustHealth(source, amount)
            assert(not self.gone and not (source and source.gone))
            assert(amount < 0)
            self.lastSource = source
            self.hp = math.max(0, self.hp + amount)
        end
        local u = {role=role, team=team, id=id, x=x, z=z or 100, hp=hp, maxHp=hp,
                   dead=false, cooldown=0, seen=0, unit=native}
        table.insert(w.units, u)
        w.byId[id] = u
        return u
    end
    function w.near(x, z, radius)
        local found = {}
        for _, u in ipairs(w.units) do
            local dx, dz = u.x - x, u.z - z
            if not u.dead and dx*dx + dz*dz <= radius*radius then table.insert(found, u) end
        end
        return found
    end
    function w.kill(u, killer)
        assert(not u.dead and u.unit.hp == 0)
        u.dead, u.unit.gone, w.byId[u.id] = true, true, nil
        w.deaths[u.id] = killer.id
    end
    function w.run(tick)
        while w.tick < tick do
            w.tick = w.tick + 5
            Step(w)
        end
    end
    return w
end

-- Zero is a valid ID. No instant damage or cooldown bypass at maximum range.
local w = field()
local t = w.add(4, 12, 2, 20.4, 250)
local u = w.add(2, 0, 3, 128.4, 200)
t.target = 0
w.run(5)
assert(table.getn(w.shots) == 1 and u.hp == 200 and t.cooldown == 20)
assert(table.concat(w.shots[1], " ") == "5 12 0 4 20 100 128 100 94 10 2")
w.shots = {}
w.run(15)
assert(table.getn(w.shots) == 0 and u.hp == 106 and u.unit.lastSource == t.unit)
assert(table.concat(w.impacts[1], " ") == "15 12 0 4 20 100 128 100 94 10 2")
w.run(20)
assert(table.getn(w.shots) == 1)
w.run(45)
assert(u.dead and w.deaths[0] == 12 and w.byId[0] == nil)
assert(w.impacts[3][9] == 12)

-- A shell keeps travelling after the shooter dies. Simultaneous duels can draw.
w = field()
local a = w.add(4, 0, 2, 100, 85)
local b = w.add(4, 1, 3, 150, 85)
w.run(10)
assert(a.dead and b.dead and w.deaths[0] == 1 and w.deaths[1] == 0)
assert(not a.unit.lastSource and b.unit.lastSource == a.unit)

-- Artillery needs a spotter. The moving target leaves the blast.
w = field()
local gun = w.add(6, 2, 2, 10, 300)
local mover = w.add(2, 3, 3, 228, 300)
gun.target = mover.id
w.run(5)
assert(mover.seen == 0 and table.getn(w.shots) == 0)
local eye = w.add(8, 4, 2, 180, 100)
local enemy = w.add(2, 5, 3, 240, 300)
local ally = w.add(2, 6, 2, 223, 300)
local plane = w.add(8, 7, 3, 228, 100)
w.run(10)
assert(mover.seen == 1 and table.getn(w.shots) == 1)
mover.z = 175
eye.x, ally.x = 900, 223
w.run(30)
assert(mover.hp == 300 and enemy.hp < 300 and ally.hp == 300 and plane.hp == 100)
assert(w.impacts[1][9] == 300-enemy.hp)
ally.x = 900
w.run(45)
assert(enemy.seen == 0 and table.getn(w.shots) == 1)

-- Two consecutive sightings produce a lead. A straight course intersects the salvo.
w = field()
local battery = w.add(16, 1, 2, 100, 300)
local runner = w.add(2, 2, 3, 194, 200)
battery.cooldown = 10
w.run(5)
runner.x = 200
w.run(10)
assert(w.shots[1][7] == 212)
runner.x = 206
w.run(15)
runner.x = 212
w.run(20)
assert(runner.hp == 35 and w.impacts[1][9] == 165)

-- A generator sees distant aircraft by radar and does not reveal ground targets.
w = field()
local radar = w.add(14, 1, 2, 100, 500)
local air = w.add(8, 2, 3, 310, 400)
local land = w.add(2, 3, 3, 310, 400)
w.run(5)
assert(air.seen == 1 and land.seen == 0)
local aa = w.add(7, 4, 2, 150, 400)
local interceptor = w.add(9, 5, 2, 160, 400)
aa.target, interceptor.target = land.id, land.id
w.run(20)
assert(table.getn(w.shots) == 4 and land.hp == 400 and air.hp < 400)
for _, shot in ipairs(w.shots) do assert(shot[3] == air.id) end

-- Minimum range, ID tie-breaking, manual focus and immunity to friendly orders.
w = field()
local artillery = w.add(6, 11, 2, 100, 200)
local close = w.add(2, 8, 3, 130, 1000)
w.run(5)
assert(table.getn(w.shots) == 0)
local left = w.add(2, 20, 3, 25, 1000)
local right = w.add(2, 10, 3, 175, 1000)
artillery.target = artillery.id
w.run(10)
assert(w.shots[1][3] == right.id)
artillery.target = left.id
w.run(45)
assert(w.shots[2][3] == left.id and close.hp == 1000)

-- Bombers concentrate on infrastructure while gunships attack anti-air batteries.
w = field()
w.add(10, 1, 2, 100, 500)
w.add(11, 2, 2, 100, 500)
w.add(13, 3, 3, 151, 2000)
w.add(7, 4, 3, 149, 450)
w.run(5)
assert(w.shots[1][3] == 3 and w.shots[2][3] == 4)
w.winner = 0
w.run(100)
assert(table.getn(w.impacts) == 0)

-- A concentrated attack can defeat a commander by fire alone.
w = field()
local commander = w.add(1, 0, 3, 100, 10000)
for id = 1, 8 do w.add(4, id, 2, 10, 250) end
w.run(60)
assert(not commander.dead and commander.hp < 10000)
w.run(180)
assert(commander.dead)
print("PASS High Plain combat")
