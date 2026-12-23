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

function methods:GetWeaponClass(label)
    return import('/lua/sim/weapon.lua').Weapon
end

function methods:OnCollisionCheck(other)
    return self:GetArmy() ~= other:GetArmy()
end

function methods:OnDamage(instigator, amount, direction, kind)
    self:AdjustHealth(instigator, -amount)
    if self:GetHealth() <= 0 then self:Kill(instigator, kind, 0) end
end

-- Damage overlays are picked on downward crossings of the three hull bands.
local plumes = {
    [0.75] = {'smoke'}, [0.50] = {'smoke','flame','embers'}, [0.25] = {'flame','embers'},
}
function methods:OnHealthChanged(now, before)
    local bp = self:GetBlueprint()
    if not bp.Economy.BuildRate then return end
    self.scars = self.scars or {}
    if now > before then self.scars[now] = nil return end
    if not plumes[before] then return end
    local layer = {}
    self.scars[before] = layer
    for n=1,2 do
        local group = Random(1,2) == 1 and plumes[before] or {'sparks'}
        local joint = Random(1,self:GetBoneCount()) - 1
        for _,effect in ipairs(group) do
            local vent = bp.BlueprintId == 'uel0001' and Random(1,3) or nil
            table.insert(layer, {kind=effect, bone=joint, vent=vent})
        end
    end
end

function methods:CheckCanBeKilled() return true end
local function ignition(source, key)
    local shell = key == Halo and source:CreateProjectile(key) or source:CreateProjectile(key,0,0,0)
    shell:SetMaxHealth(1)
    shell:SetHealth(source,1)
    return shell
end

local function release(self, pulse)
    if self:GetBlueprint().BlueprintId == 'ual0001' then
        -- First flare of the reactor cloud. Its spread and lifetime are
        -- chosen before the distortion front and either damage ring.
        pulse.flare = {
            driftX=math.sin((Random() - .5) * .4),
            driftZ=math.cos((Random() - .5) * .4),
            lifetime=.05 + .1 * Random(),
        }
        ignition(pulse, Halo)
    end
    DamageArea(self, self:GetPosition(), 30, 45000, 'Deathnuke', true, true)
    DamageArea(self, self:GetPosition(), 40, 5000, 'Deathnuke', true, true)
end

function methods:OnKilled()
    self:DisableIntel('Omni')
    local bp = self:GetBlueprint()
    if bp.Economy.BuildRate then
        local pulse = ignition(self, bp.BlueprintId == 'ual0001' and Shock or Core)
        ForkThread(release, self, pulse)
    end
end
