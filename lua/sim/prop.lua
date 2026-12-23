local methods = {}
function methods:OnDamage(source, amount)
    self:AdjustHealth(source, -amount)
    if self:GetHealth() <= 0 then self:Destroy() return end
    -- An explosion can damage a wreck before an engineer reaches it.
    -- Recompute the yield from hull health and shorten the reclaim time.
    if self.potential then
        local ratio=self:GetHealth()/self:GetMaxHealth()
        self.salvage=self.potential*ratio
        self.remaining=self.remaining*ratio
    end
end

Prop = {
    __index=function(self,name)
        return methods[name] or moho.prop_methods[name] or moho.entity_methods[name]
    end,
}
