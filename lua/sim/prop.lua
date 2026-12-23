local methods = {}
-- Remove the wreck from this tick's entity list at the end of a
-- reclaim. The engine alone would defer removal to the next tick.
function methods:OnKilled() self:Destroy() end
function methods:OnReclaimed() self:Destroy() end

function methods:OnDamage(source, amount)
    -- The physical marker for a deposit survives explosions. Only the
    -- extractor above it can be destroyed.
    if self:GetBlueprint().BlueprintId=='/lua/seam_prop.bp' then return end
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
