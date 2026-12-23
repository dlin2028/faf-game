Hull = Prototype(moho.entity_methods, moho.unit_methods)
local Marker = Prototype(moho.entity_methods)

function Hull:OnStopBeingBuilt()
    local rates = self:GetBlueprint().Economy
    self:SetProductionPerSecondEnergy(rates.ProductionPerSecondEnergy or 0)
    self:SetProductionPerSecondMass(rates.ProductionPerSecondMass or 0)
    self:SetProductionActive(true)
end

function Hull:Mark(active)
    if active and not self.marker then
        local anchor = Marker()
        _c_CreateEntity(anchor)
        anchor:AttachTo(self, -1)
        self.marker = anchor
    elseif not active and self.marker then
        self.marker:Destroy()
        self.marker = nil
    end
end

function Hull:OnDestroy()
    self:Mark(false)
end

function Hull:OnDamage(source, amount, direction, kind)
    if self.dying or kind=='TreeForce' or kind=='TreeFire' then return end
    if kind=='Overcharge' then
        if EntityCategoryContains(categories.COMMAND,self) then amount=400
        elseif EntityCategoryContains(categories.STRUCTURE,self) then amount=800 end
    end
    local health = self:GetHealth()
    self:AdjustHealth(source, -amount)
    if amount >= health then
        self.dying = true
        self:Kill(source, kind, (amount - health) / self:GetMaxHealth())
    end
end

function Hull:OnKilled(source,kind,overkill)
    self.dying = true
    import('/lua/sim/Breakup.lua').Start(self,overkill)
end

function Hull:GetUnitBeingBuilt()
    return self.project
end

function Hull:OnStartBuild(target)
    local cost = target:GetBlueprint().Economy
    if not cost.BuildTime then return false end
    if self.marker then self:Mark(false) end
    self.project = target
    local factor = self:GetBuildRate() / cost.BuildTime
    self:SetConsumptionPerSecondMass(cost.BuildCostMass*factor)
    self:SetConsumptionPerSecondEnergy(cost.BuildCostEnergy*factor)
    self:SetConsumptionActive(true)
    self:Mark(true)
    self.tools = import('/lua/sim/Assembly.lua').Start(target,self)
    return true
end

function Hull:OnStopBuild()
    self:SetConsumptionActive(false)
    self:SetConsumptionPerSecondEnergy(0)
    self:SetConsumptionPerSecondMass(0)
    self:Mark(false)
    self.project = nil
    for _,tool in ipairs(self.tools or {}) do
        if not tool:BeenDestroyed() then tool:Destroy() end
    end
    self.tools = nil
end
