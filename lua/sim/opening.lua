-- Lay out power in pairs next to the commander. Reserve space for the
-- first production building to the west, and expansion to the northeast.
local function outline(unit, spec, easy)
    local start = unit:GetPosition()
    local plan = {}
    local function place(id, x, z)
        table.insert(plan,{id=id, at={start[1]+x, start[3]+z, 0}})
    end
    local function pair(x)
        place(spec.generator, x, -1)
        place(spec.generator, x, 1)
    end
    pair(0)
    place(spec.land, -5, 0)
    pair(2)
    if easy then
        place(spec.generator, 0, -3)
        place(spec.generator, 0, 3)
        place(spec.generator, 2, -3)
        place(spec.air, 7, 0)
    else
        place(spec.air, 3, -6)
    end
    return plan
end

local function nextProject(unit)
    local pending = unit.projects
    if pending then
        local job = table.remove(pending.list, 1)
        if job then
            if unit:CanPathTo({job.at[1],0,job.at[2]}) then
                pending.brain:BuildStructure(unit, job.id, job.at, false)
            end
        else
            unit.projects = nil
        end
    end
end

-- Each production site gets an independent search order for expansion.
local function searchOrder()
    local headings = {1,2,3,4,5,6,7,8}
    local order = {}
    for count=8,1,-1 do
        table.insert(order,table.remove(headings,Random(1,count)))
    end
    return order
end

function OpenBase(brain, unit, spec)
    local easy = ScenarioInfo.ArmySetup[brain.Name].AIPersonality == 'easy'
    coroutine.yield(1)
    brain.scoutDelay = Random(0,150)
    brain.basePriority = easy and 100 or Random(98,100)
    coroutine.yield(9)
    brain.buildPriority = easy and 100 or Random(98,100)
    local plans = {outline}
    local selected = plans[Random(1,table.getn(plans))]
    brain.expansion = {searchOrder()}
    if not easy then brain.expansion[2] = searchOrder() end
    local plan = selected(unit, spec, easy)
    for _,job in ipairs(plan) do brain:BuildStructure(unit,job.id,job.at,false) end
    IssueClearCommands({unit})
    unit.projects={list=plan,brain=brain}
    unit.advance=nextProject
    nextProject(unit)
end

function WatchBase(brain, unit)
    local p = unit:GetPosition()
    local origin = {p[1],0,p[3]}
    coroutine.yield(10)
    while not unit:BeenDestroyed() do
        brain.enemyBases = brain:GetThreatsAroundPosition(origin, 16, true, 'StructuresNotMex')
        coroutine.yield(49)
    end
end
