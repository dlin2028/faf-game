-- Headless has no Direct3D texture loader. Forward every other resource group.
local create = CreatePrefetchSet
function CreatePrefetchSet()
    local native = create()
    return {
        Update = function(self, entries)
            local supported = {}
            for name, resources in pairs(entries) do
                if name ~= "d3d_textures" then
                    supported[name] = resources
                end
            end
            return native:Update(supported)
        end,
        Reset = function(self)
            return native:Reset()
        end,
    }
end

-- Installed AI templates refer to categories absent from the one-runner catalog.
local empty = categories.LAND - categories.LAND
setmetatable(categories, {__index = function() return empty end})
