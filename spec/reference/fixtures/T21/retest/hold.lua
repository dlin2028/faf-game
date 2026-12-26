local setup = import('/lua/sim/ScenarioUtilities.lua')
local id = 'uec1401'
local observe = false

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    ForkThread(function()
        WaitTicks(5)
        local parent = CreateUnit(id, 1, 118.5, 16, 66.25, 0, -0.3173046564, 0, 0.9483236552)
        LOG(string.format('T21READY %d %d', GetGameTick(), parent:GetEntityId()))
        if observe then
            ForkThread(function()
                for tick = 6, 56 do
                    WaitTicks(1)
                    if tick == 7 or tick == 16 or tick == 24 or tick == 56 then
                        local key = 'FIRST_CHILD'
                        local child = GetEntityById(key)
                        if not child or child:GetParent() ~= parent then
                            LOG('T21UNBOUND')
                            return
                        end
                        local p = child:GetPosition()
                        local q = child:GetOrientation()
                        LOG(string.format('T21CHILD %d %s %d %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
                            GetGameTick(), key, parent:GetEntityId(), p[1], p[2], p[3], q[4], q[1], q[2], q[3]))
                    end
                end
            end)
        end
        WaitTicks(17)
        Warp(parent, {118.5, 16, 66.25}, {0, 0.8526401644, 0, 0.5224985647})
    end)
end

