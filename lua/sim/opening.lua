-- The simulation owns reservations, path tests and the ranking of deposits.
-- Supply a small layout for two kinds of structure and let the brain choose
-- its closest legal site each time.
local function layout(easy)
    local power = {{'Dynamo'}}
    for distance=1,3,2 do
        for x=0,2,2 do
            table.insert(power, {x,-distance,0})
            table.insert(power, {x,distance,0})
        end
    end
    local industry = {{'Factory'}, {-5,0,0}}
    table.insert(industry, easy and {7,0,0} or {3,-6,0})
    return {power,industry}
end

local function nextProject(unit)
    local pending = unit.projects
    if not pending then return end
    while table.getn(pending.list)>0 do
        local job = table.remove(pending.list,1)
        if unit:CanPathTo({job.at[1],0,job.at[2]}) then
            pending.brain:BuildStructure(unit,job.id,job.at,false)
            return
        end
    end
    unit.projects = nil
end

local function survey(brain, unit, spec, easy)
    local start = unit:GetPosition()
    local plan, grid = {}, layout(easy)
    local function reserve(kind, id)
        local pos
        if kind == 'T1Resource' then
            pos = brain:FindPlaceToBuild(kind,id,grid,true,unit,'Enemy',start[1],start[3],5)
        else
            pos = brain:FindPlaceToBuild(kind,id,grid,true,unit,nil,start[1],start[3])
        end
        if not pos then return false end
        local at = {start[1]+pos[1],start[3]+pos[2],0}
        table.insert(plan, {id=id,at=at})
        brain:BuildStructure(unit,id,at,false)
        return true
    end
    local function power(count)
        for i=1,count do reserve('Dynamo',spec.generator) end
    end
    power(2)
    reserve('Factory',spec.land)
    brain.expansion = {}
    for n=1,(easy and 1 or 2) do
        if not reserve('T1Resource',spec.extractor) then
            -- Explore other headings when no deposit can be claimed.
            local headings = {1,2,3,4,5,6,7,8}
            local order = {}
            for i=8,1,-1 do table.insert(order,table.remove(headings,Random(1,i))) end
            table.insert(brain.expansion,order)
        end
        if easy then power(1) end
    end
    power(easy and 4 or 2)
    reserve('Factory',brain.buildPriority == 100 and spec.air or spec.land)
    IssueClearCommands({unit})
    unit.projects={list=plan,brain=brain}
    unit.advance=nextProject
    nextProject(unit)
end

function OpenBase(brain, unit, spec)
    local easy = ScenarioInfo.ArmySetup[brain.Name].AIPersonality == 'easy'
    coroutine.yield(1)
    brain.scoutDelay = Random(0,150)
    brain.basePriority = easy and 100 or Random(98,100)
    coroutine.yield(9)
    brain.buildPriority = easy and 100 or Random(98,100)
    local plans = {survey}
    ForkThread(plans[Random(1,table.getn(plans))],brain,unit,spec,easy)
end

function WatchBase(brain, unit)
    local p = unit:GetPosition()
    local origin = {p[1],0,p[3]}
    coroutine.yield(10)
    while not unit:BeenDestroyed() do
        brain.enemyBases = brain:GetThreatsAroundPosition(origin,16,true,'StructuresNotMex')
        coroutine.yield(49)
    end
end
