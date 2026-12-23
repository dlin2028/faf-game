-- The sound anchors and physical construction effects participate in lockstep.
local methods = {}
local pavings = {'concrete'}
local entity = {__index = moho.entity_methods}

local function anchor(parent)
    local e = _c_CreateEntity(setmetatable({}, entity), {})
    if parent then e:AttachBoneTo(-1, parent, -1) end
    return e
end

local function marker(site, kind, x, y, z, origin)
    local m = (origin or site):CreateProjectile(kind, x, y, z)
    m:SetCollision(false)
    m:SetMaxHealth(1)
    m:SetHealth(site, 1)
    table.insert(site.markers, m)
    return m
end

-- The two tips sweep the outer edge closest to the builder. Use the same
-- world-space top edge on each pass to avoid accumulating rounding errors.
local function scan(site, one, two, dx, dz)
    local p = site:GetPosition()
    local ceiling = p[2] + .75
    local sign = 1
    local x, z = p[1]+.5*dx, p[3]+.5*dz
    local tx, tz = math.abs(dz), math.abs(dx)
    coroutine.yield(8)
    while site.markers do
        local level = ceiling - .75 * site:GetFractionComplete()
        for _, spark in ipairs({one,two}) do
            Warp(spark, {x+.5*sign*tx, level, z+.5*sign*tz})
            spark:SetVelocity(-sign*tx*2,0,-sign*tz*2)
            sign = -sign
        end
        sign = -sign
        coroutine.yield(6)
    end
end

local function assemble(site, builder)
    local p, b = site:GetPosition(), builder:GetPosition()
    local dx, dz = b[1]-p[1], b[3]-p[3]
    if math.abs(dx) > math.abs(dz) then
        dx, dz = dx > 0 and 1 or -1, 0
    else
        dx, dz = 0, dz > 0 and 1 or -1
    end
    site.markers = {}
    marker(site, Plane, 0,0,0)
    local tx, tz = math.abs(dz), math.abs(dx)
    local left = marker(site, Seam, .5*(dx+tx),0,.5*(dz+tz))
    local right = marker(site, Seam, .5*(dx-tx),0,.5*(dz-tz))
    ForkThread(scan, site, left, right, dx, dz)
    coroutine.yield(1)
    if not site.markers then return end
    local shell = marker(site, Frame, 0,-.75,0)
    shell:SetVelocity(0,1.05,0)
    coroutine.yield(8)
    if not site.markers then return end
    shell:SetVelocity(0,0,0)
    coroutine.yield(3)
    while site.markers do
        local offset = .75 * (1 - site:GetFractionComplete())
        marker(site, Plane, 0,offset,0, shell)
        coroutine.yield(12)
    end
end

local function base(site, builder)
    builder.beam = anchor()
    Warp(builder.beam, site:GetPosition())
    coroutine.yield(1)
    local glow = site:CreateProjectile(Foundation)
    glow:SetCollision(false)
    glow:SetMaxHealth(1)
    glow:SetHealth(site, 1)
    site.glow = glow
end

local function fade(glow)
    coroutine.yield(5)
    glow:Destroy()
end

function methods:CheckBuildRestriction(bp)
    return bp and bp.BlueprintId and self:CanBuild(bp.BlueprintId)
end

function methods:OnStartBeingBuilt()
    local spec = self:GetBlueprint().Physics
    if spec.FlattenSkirt then
        local pos = self:GetPosition()
        local left = math.floor(pos[1] - spec.SkirtSizeX / 2)
        local top = math.floor(pos[3] - spec.SkirtSizeZ / 2)
        local right = math.ceil(pos[1] + spec.SkirtSizeX / 2)
        local bottom = math.ceil(pos[3] + spec.SkirtSizeZ / 2)
        FlattenMapRect(left, top, right-left, bottom-top, pos[2])
    end
end

function methods:OnStartBuild(site)
    local plan = site:GetBlueprint().Economy
    local speed = self:GetBuildRate() / plan.BuildTime
    self:SetConsumptionPerSecondMass(speed * plan.BuildCostMass)
    self:SetConsumptionPerSecondEnergy(speed * plan.BuildCostEnergy)
    self:SetConsumptionActive(true)
    if not site.pad then
        local surface = pavings[Random(1, table.getn(pavings))]
        site.pad = {pattern=surface, turn=Random(1,4)}
    end
    self.sound = anchor(self)
    if site:GetBlueprint().BlueprintId == 'uab1101' then
        ForkThread(base, site, self)
    elseif site:GetBlueprint().BlueprintId == 'ueb1101' then
        self.project = site
        ForkThread(assemble, site, self)
    end
end

function methods:OnStopBuild()
    local site = self.project
    if site and site.markers then
        site.markers[2]:Destroy()
        site.markers[3]:Destroy()
        self.project = nil
    end
    if self.beam then
        self.beam:Destroy()
        self.beam = nil
    end
    if self.sound then
        self.sound:Destroy()
        self.sound = nil
    end
    if site and site.markers then
        local active = site.markers
        site.markers = nil
        -- Retire the remaining scaffold after the builders finish this tick.
        ForkThread(function()
            for _, m in ipairs(active) do
                if not m:BeenDestroyed() then m:Destroy() end
            end
        end)
    end
    self:SetConsumptionActive(false)
    self:SetConsumptionPerSecondMass(0)
    self:SetConsumptionPerSecondEnergy(0)
end

function methods:OnStopBeingBuilt()
    if self.glow then ForkThread(fade, self.glow) end
    local economy = self:GetBlueprint().Economy
    if self:GetBlueprint().Physics.FlattenSkirt then self.loop = anchor(self) end
    if economy.ProductionPerSecondEnergy then
        self:SetProductionPerSecondEnergy(economy.ProductionPerSecondEnergy)
        self:SetProductionActive(true)
    end
end

Unit = {
    __index = function(self, name)
        return methods[name] or moho.unit_methods[name] or moho.entity_methods[name]
    end,
}
