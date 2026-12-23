Projectile = {
    __index = function(self, key)
        return moho.projectile_methods[key] or moho.entity_methods[key]
    end,
}
