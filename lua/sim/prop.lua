local methods = {}
function methods:OnDamage(source, amount)
    self:AdjustHealth(source, -amount)
    if self:GetHealth() <= 0 then self:Destroy() end
end

Prop = {
    __index=function(self,name)
        return methods[name] or moho.prop_methods[name] or moho.entity_methods[name]
    end,
}
