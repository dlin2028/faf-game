-- Opening orders only. P supplies power, F builds ground units, A is
-- the aircraft plant, and M uses a mass deposit. The scores and order
-- lengths come from observed choices, including the first tie winner.
local mixed='PPFMMPPA'
local power='PPFPMPPPPA'
local air='PPAMMPPA'
local coast='PPAMMMPPF'
local ground='PPFMMPPF'

local function selectPlan(brain)
    local w,h=GetMapSize()
    local size=math.max(w,h)
    local island,sea,excluded=false,false,false
    for _,m in pairs(Scenario.MasterChain._MASTERCHAIN_.Markers) do
        if m.type=='Island' then island=true end
        if m.type=='Naval Exclude' then excluded=true end
        if m.type=='Naval Area' then sea=true end
    end
    local best=-1
    local order
    local function offer(program,lo,hi)
        local score=Random(lo,hi or 100)
        if score>best then order,best=program,score end
    end
    if size<=256 then offer(brain:GetMapWaterRatio()>0.5 and mixed or ground,98)
    elseif size<=1024 then offer(mixed,50)
    else offer(mixed,25,island and 50 or 75) end
    if size>256 then
        offer(power,size>512 and 65 or 50,size>512 and 100 or 75)
        offer(air,size>512 and 80 or 25,size>512 and 100 or 75)
    end
    if island or size>512 then offer(power,island and 50 or 60) end
    if sea and not excluded and size>=512 and brain:GetMapWaterRatio()>=0.5 then offer(coast,size>512 and 80 or 50) end
    if size==512 and not island then offer(ground,75) end
    return order
end

-- The engine checks the terrain, build restrictions and other reservations.
-- Deposit searches use the map's resource markers instead of these offsets.
local id={P='ueb1101',F='ueb0101',A='ueb0102',M='ueb1103'}
local templates={
    {{'P'},{0,-1},{0,1},{-2,-1},{-2,1},{2,-1},{2,1},{0,-3},{0,3},{2,3},{2,-3},{-2,-3},{-2,3},{0,-5},{0,5}},
    {{'F','A'},{-5,0},{5,0},{-1,6},{1,-6},{-1,-6},{1,6},{3,-6},{3,6},{-3,-6},{-3,6},{7,0},{-7,0},{-5,-8},{-5,8},{10,0},{-13,0}},
}

local function plan(brain,u,program)
    local x,z=brain:GetArmyStartPos()
    local jobs={}
    for i=1,string.len(program) do
        local kind=string.sub(program,i,i)
        local bp=id[kind]
        local deposit=kind=='M'
        local spot=brain:FindPlaceToBuild(deposit and 'T1Resource' or kind,bp,templates,true,nil,nil,x,z,deposit and 5 or 0)
        if spot then
            local site={x+spot[1],z+spot[2],0}
            table.insert(jobs,{bp,site})
            brain:BuildStructure(u,bp,site,false)
        end
    end
    -- The queued orders reserve space during planning. Release them
    -- and start one at a time so that a new command has a real target.
    IssueClearCommands({u})
    if jobs[1] then brain:BuildStructure(u,jobs[1][1],jobs[1][2],false) end
    brain.jobs=jobs
end

function Launch(brain,unit)
    ForkThread(function()
        -- Initial scheduling and plan evaluation consume the shared RNG
        -- even when the score is recomputed before dispatch.
        Random(0,150)
        selectPlan(brain)
        while GetGameTick()<10 do coroutine.yield(1) end
        if unit:BeenDestroyed() then return end
        brain.strategy=selectPlan(brain)
        local available={unit}
        local builder=available[Random(1,table.getn(available))]
        ForkThread(plan,brain,builder,brain.strategy)
    end)
end

function Next(brain,unit)
    if not brain.jobs then return end
    table.remove(brain.jobs,1)
    local task=brain.jobs[1]
    if task then
        ForkThread(function()
            if not unit:BeenDestroyed() then brain:BuildStructure(unit,task[1],task[2],false) end
        end)
    end
end

function Activate(factory)
    -- Select a worker once the factory can accept orders. The base's
    -- rally point is set independently after its local area is surveyed.
    ForkThread(function()
        coroutine.yield(1)
        if factory:BeenDestroyed() then return end
        local choices={'uel0105'}
        IssueBuildFactory({factory},choices[Random(1,table.getn(choices))],1)
        coroutine.yield(9)
        if factory:BeenDestroyed() then return end
        local p=factory:GetPosition()
        local nearest,dist
        for _,m in pairs(Scenario.MasterChain._MASTERCHAIN_.Markers) do
            if m.type=='Rally Point' then
                local r=m.position
                local dx,dz=p[1]-r[1],p[3]-r[3]
                local d=dx*dx+dz*dz
                if not dist or d<dist then nearest,dist=r,d end
            end
        end
        if nearest then
            IssueClearFactoryCommands({factory})
            IssueFactoryRallyPoint({factory},nearest)
        end
    end)
end

-- Commit the second worker before sending the first down the ramp.
-- The deposit reservation uses the first worker's actual build position.
function Deploy(factory,worker)
    factory.launched=(factory.launched or 0)+1
    local choices={'uel0105'}
    if factory:GetUnitId()=='ueb0101' and factory.launched>=3 then
        choices={factory.launched<7 and 'uel0101' or 'uel0106'}
    end
    IssueBuildFactory({factory},choices[Random(1,table.getn(choices))],1)
    if worker:GetUnitId()=='uel0101' then import('/lua/sim/Recon.lua').Assign(factory:GetAIBrain(),worker) end
    if worker:GetUnitId()~='uel0105' then return end
    -- Choose the job before movement and tree collisions consume their
    -- random draws. Resolve the deposit when the order actually starts.
    local jobs={'ueb1103'}
    local bp=jobs[Random(1,table.getn(jobs))]
    ForkThread(function()
        if worker:BeenDestroyed() then return end
        local b=worker:GetAIBrain()
        worker.assignment=true
        local p=worker:GetPosition()
        local site=b:FindPlaceToBuild('T1Resource',bp,templates,true,worker,'Enemy',p[1],p[3],5)
        if site then
            IssueClearCommands({worker})
            local goal={site[1]+p[1],site[2]+p[3],0}
            b:BuildStructure(worker,bp,goal,false)
            coroutine.yield(60)
            if not worker:BeenDestroyed() and not worker.project then
                IssueClearCommands({worker})
                b:BuildStructure(worker,bp,goal,false)
            end
        end
    end)
end

function Reassign(worker)
    ForkThread(function()
        if worker:BeenDestroyed() then return end
        local b=worker:GetAIBrain()
        IssueClearCommands({worker})
        local p=worker:GetPosition()
        local jobs={'ueb1103'}
        local bp=jobs[Random(1,table.getn(jobs))]
        local site=b:FindPlaceToBuild('T1Resource',bp,templates,true,worker,'Enemy',p[1],p[3],5)
        if site then
            local goal={site[1]+p[1],site[2]+p[3],0}
            b:BuildStructure(worker,bp,goal,false)
            IssueClearCommands({worker})
            b:BuildStructure(worker,bp,goal,false)
        end
    end)
end
