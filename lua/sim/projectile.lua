local methods = {}
function methods:OnImpact(kind, target)
    if (self.radius or 0)>0 then
        DamageArea(self:GetLauncher(),self:GetPosition(),self.radius,self.power,'Normal',false,false)
    elseif self.power and target then
        Damage(self:GetLauncher(),self:GetPosition(),target,self.power,'Normal')
    end
    self:Destroy()
end

Projectile = {
    __index = function(self, name)
        return methods[name] or moho.projectile_methods[name] or moho.entity_methods[name]
    end,
}
