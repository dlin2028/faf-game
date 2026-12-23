local Hull=import('/lua/sim/Hull.lua').Hull
local Grid=import('/lua/sim/Grid.lua')
local Tool=Prototype(moho.entity_methods)
Facility=Prototype(Hull)

function Facility:OnStartBeingBuilt()
    local size=self:GetBlueprint().Physics.SkirtSizeX
    import('/lua/sim/Site.lua').Foundation(self,size/2)
end

function Facility:OnStopBeingBuilt()
    Hull.OnStopBeingBuilt(self)
    if self:GetUnitId()=='ueb1103' then
        self:SetConsumptionPerSecondEnergy(2)
        self:SetConsumptionActive(true)
        self:Mark(true)
    elseif self:GetAIBrain().jobs then
        import('/lua/sim/Planner.lua').Activate(self)
    end
end

function Facility:OnAdjacentTo(other)
    if self:GetUnitId()=='ueb1103' and other:GetUnitId()=='ueb1103' then
        Grid.Supply(other,self)
    elseif self:GetUnitId()~='ueb1103' and (other:GetUnitId()=='ueb1103' or other:GetUnitId()=='ueb1101') then
        Grid.Supply(self,other)
        self:RefreshLoad()
    end
end

function Facility:OnNotAdjacentTo(other)
    if self.links then
        Grid.Disconnect(self,other,0)
        if not self:BeenDestroyed() then
            if self:GetUnitId()=='ueb1103' then self:SetConsumptionPerSecondEnergy(2)
            else self:RefreshLoad() end
        end
    end
end

-- The two resources have different adjacency rates. They also change
-- when a new neighbour comes online partway through a build.
function Facility:RefreshLoad()
    if not self.project then return end
    local mass,power=1,1
    for neighbour in pairs(self.links or {}) do
        if neighbour:GetUnitId()=='ueb1103' then mass=mass-0.025
        else power=power-1/64 end
    end
    local cost=self.project:GetBlueprint().Economy
    local rate=self:GetBuildRate()/cost.BuildTime
    self:SetConsumptionPerSecondMass(cost.BuildCostMass*rate*mass)
    self:SetConsumptionPerSecondEnergy(cost.BuildCostEnergy*rate*power)
end

function Facility:OnStartBuild(target)
    self.project=target
    self:RefreshLoad()
    self:SetConsumptionActive(true)
    self:Mark(true)
    ForkThread(function()
        if self.project==target and not self:BeenDestroyed() and not target:BeenDestroyed() then
            target:AttachTo(self,self:GetBlueprint().Display.BuildAttachBone)
        end
    end)
    local size=target:GetBlueprint()
    ForkThread(function()
        coroutine.yield(1)
        ForkThread(function()
            if self.project~=target or target:BeenDestroyed() or self:BeenDestroyed() then return end
            local spark=Tool()
            self.tools={spark}
            _c_CreateEntity(spark)
            local pos=target:GetPosition()
            -- The welder samples a point on the part every 2 to 13 ticks.
            -- The scheduler counts the current tick in a multi-tick yield.
            local period=2+math.floor(Random()*12)
            while self.project==target and not self:BeenDestroyed() and not target:BeenDestroyed() do
                local x,y,z=Random(),Random(),Random()
                Warp(spark,{pos[1]+size.SizeX*(x-0.5),pos[2]+size.SizeY*y+size.CollisionOffsetY,pos[3]+size.SizeZ*(0.5-z)})
                coroutine.yield(period+1)
            end
        end)
    end)
    return true
end

-- The hangar lowers a completed worker onto a short exit ramp before
-- starting the next assembly. Calibrate deck travel in simulation units
-- (Q32.32) from positions of the passenger on a level test site.
local travel={
    {-109286,183}, {-655708483,73}, {-1311307679,-38},
    {-1966907441,-149}, {-2622506584,-259}, {-3278105931,-370},
}
local function lower(plant,worker,exit)
    plant.unloading=worker
    plant.lift=plant.lift or CreateSlider(plant,'Hoist',0,0,0,-1)
    local function adjust(y,z)
        moho.SlideManipulator.SetGoal(plant.lift,0,(y-travel[1][1])/4294967296,(z-travel[1][2])/4294967296)
    end
    ForkThread(function()
        if plant:BeenDestroyed() then return end
        plant:SetBlockCommandQueue(true)
        if not worker:BeenDestroyed() then worker:AttachTo(plant,'Hoist') end
        adjust(travel[2][1],travel[2][2])
        for i=3,table.getn(travel) do
            coroutine.yield(1)
            if plant:BeenDestroyed() then return end
            adjust(travel[i][1],travel[i][2])
        end
        coroutine.yield(1)
        if plant:BeenDestroyed() then return end
        coroutine.yield(1)
        if not worker:BeenDestroyed() then worker:DetachFrom(true) end
        adjust(travel[1][1],travel[1][2])
        while not worker:BeenDestroyed() and not IsCommandDone(exit) do coroutine.yield(1) end
        coroutine.yield(7)
        if not plant:BeenDestroyed() then
            plant.unloading=nil
            plant:SetBlockCommandQueue(false)
        end
    end)
end

function Facility:GetUnitBeingBuilt()
    return self.project or self.unloading
end

function Facility:OnStopBuild(target)
    Hull.OnStopBuild(self)
    if not target or target:BeenDestroyed() then return end
    local pos=self:GetPosition()
    local ground=self:GetUnitId()~='ueb0102'
    local rally=self:GetRallyPoint() or pos
    if self:GetAIBrain().jobs and target:GetFractionComplete()==1 then
        import('/lua/sim/Planner.lua').Deploy(self,target)
    end
    local dx,dz=rally[1]-pos[1],rally[3]-pos[3]
    -- Order the exit while coupled so the engine can route across
    -- the pad before it releases the worker.
    local alongX=ground or dx<0
    local exit=IssueMove({target},{pos[1]+(alongX and (dx<0 and -3 or 3) or 0),pos[2],pos[3]+(alongX and 0 or (dz<0 and -3 or 3))})
    if ground then
        self.unloading=target
        ForkThread(function()
            if self:BeenDestroyed() then return end
            if not target:BeenDestroyed() then target:DetachFrom(true) end
            self:SetBlockCommandQueue(true)
            -- The ground pad checks for clearance every four ticks.
            while not target:BeenDestroyed() and not IsCommandDone(exit) do coroutine.yield(5) end
            if not self:BeenDestroyed() then
                self.unloading=nil
                self:SetBlockCommandQueue(false)
            end
        end)
    else
        lower(self,target,exit)
    end
end
