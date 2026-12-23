-- The headless build has no D3D texture factory. Sending that key to the
-- prefetcher aborts simInit before the installation's own AI hooks can run.
-- Keep native animation and model requests, along with unknown-type errors.
if CreatePrefetchSet then
    local create = CreatePrefetchSet
    function CreatePrefetchSet()
        local assets = create()
        return {
            Update=function(self, groups)
                local supported = {}
                for kind, names in groups do
                    if kind != 'd3d_textures' then supported[kind] = names end
                end
                return assets:Update(supported)
            end
        }
    end
end
