local methods = {}
function methods:OnImpact(kind, target)
    self:Destroy()
end

Projectile = {
    __index = function(self, name)
        return methods[name] or moho.projectile_methods[name] or moho.entity_methods[name]
    end,
}
