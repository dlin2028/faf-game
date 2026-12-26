local seen = {0, 0}
            for step=1,23 do
                WaitTicks(1)
                for i=1,2 do
                    if seen[i] < 2 then
                        local p = GetEntityById(i == 1 and '268435457' or '268435458')
                        if p then
                            local xyz = p:GetPosition()
                            local pos = shooter:GetPosition()
                            LOG(string.format('T11SHOT %d %d %d %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
                                GetGameTick(), i, seen[i], xyz[1], xyz[2], xyz[3], pos[1], pos[2], pos[3], shooter:GetHeading()))
                            seen[i] = seen[i] + 1
                        end
                    end
                end
            end
