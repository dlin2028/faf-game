TypeClass = Prototype(import('/lua/sim/Hull.lua').Hull)

function TypeClass:OnMotionHorzEventChange(now, before)
    self:Mark(self.project~=nil or now ~= 'Stopped' and now ~= 'Stopping')
end

-- Each further damage band selects a side and one of thirteen hull vents.
-- Both choices belong to the simulation, even in headless sessions.
function TypeClass:OnHealthChanged(band, previous)
    if band > previous then
        self.breach = nil
    elseif previous < 1 then
        self.breach = {side=Random(1,2), vent=Random(1,13), severity=1-band}
    end
end

local Tether = Prototype(moho.entity_methods)
function TypeClass:OnStartReclaim(target)
    self:Mark(true)
    local tether = Tether()
    _c_CreateEntity(tether)
    -- Anchor at the prop's origin. Its collision box can be offset or
    -- much taller than the surface being reclaimed.
    Warp(tether,target:GetPosition())
    self.tether = tether
end

function TypeClass:OnStopReclaim()
    self:Mark(false)
    if self.tether then
        self.tether:Destroy()
        self.tether = nil
    end
end

function TypeClass:GetReclaimCosts(target)
    local mass, energy = target.MaxMassReclaim or 0, target.MaxEnergyReclaim or 0
    local rate = 10*self:GetBuildRate()
    return math.max(mass,energy)/rate, energy, mass
end

function TypeClass:OnStopBuild(target)
    import('/lua/sim/Hull.lua').Hull.OnStopBuild(self)
    if self.assignment and target and not target:BeenDestroyed() and target:GetFractionComplete()==1 then
        import('/lua/sim/Planner.lua').Reassign(self)
    end
end
