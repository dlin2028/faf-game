Prop = {
    __index = function(self, key)
        return moho.prop_methods[key] or moho.entity_methods[key]
    end,
}
