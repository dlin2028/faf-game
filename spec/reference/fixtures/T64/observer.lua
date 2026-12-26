    ForkThread(function()
        local function mark(...)
            local line = 'T64'
            for i = 1, table.getn(arg) do
                line = line .. '|' .. tostring(arg[i])
            end
            LOG(line)
        end
        local active = {}
        WaitTicks(5)
        while GetGameTick() <= 18374 do
            local tick = GetGameTick()
            mark('begin', tick)
            local alive, missing, inactive, duplicates = 0, 0, 0, 0
            for army = 1, 8 do
                local brain = GetArmyBrain(army)
                if brain and brain.GetListOfUnits then
                    local units = brain:GetListOfUnits(categories.STRUCTURE, false, false)
                    for _, u in ipairs(units) do
                        if u:BeenDestroyed() or (u.IsDead and u:IsDead()) then
                            inactive = inactive + 1
                        else
                            if not u.IsDead then missing = missing + 1 end
                            local id = u:GetEntityId()
                            local name = u:GetUnitId()
                            local layer = u:GetCurrentLayer()
                            local x, y, z = u:GetPositionXYZ()
                            local progress = u:GetFractionComplete()
                            local building = u:IsBeingBuilt()
                            local prev = active[id]
                            if prev and prev.tick == tick then duplicates = duplicates + 1 end
                            if not prev or name ~= prev.name or army ~= prev.army or
                                layer ~= prev.layer or x ~= prev.x or z ~= prev.z or
                                building ~= prev.building or (progress >= 1) ~= (prev.progress >= 1) then
                                local bp = u:GetBlueprint()
                                local f = bp.Footprint or {}
                                local p = bp.Physics or {}
                                mark('unit', tick, id, name, army, u:GetArmy(), layer, x, z,
                                    f.SizeX or 0, f.SizeZ or 0, p.SkirtSizeX or 0, p.SkirtSizeZ or 0,
                                    p.SkirtOffsetX or 0, p.SkirtOffsetZ or 0, u:IsMobile(), building,
                                    progress, prev and prev.progress or -1)
                                prev = {name=name, army=army, layer=layer, x=x, z=z, building=building}
                                active[id] = prev
                            end
                            prev.tick = tick
                            prev.progress = progress
                            alive = alive + 1
                        end
                    end
                else
                    mark('missing', tick, army)
                end
            end
            for id, item in pairs(active) do
                if item.tick ~= tick then
                    mark('removed', tick, id, item.progress)
                    active[id] = nil
                end
            end
            mark('end', tick, alive, inactive, missing, duplicates)
            WaitTicks(2)
        end
    end)
