local setup = import('/lua/sim/ScenarioUtilities.lua')
local id = 'uec1401'
local observe = false

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    ForkThread(function()
        WaitTicks(5)
        local first = CreateUnit(id, 1, 18, 16, 20, 0, 0, 0, 1)
        local second = CreateUnit(id, 1, 178, 16, 208, 0, 0.382683432, 0, 0.923879533)
        LOG(string.format('T21READY %d %d %d', GetGameTick(), first:GetEntityId(), second:GetEntityId()))
        if observe then
            ForkThread(function()
                for tick = 6, 56 do
                    WaitTicks(1)
                    if tick == 7 or tick == 16 or tick == 24 or tick == 34 or tick == 42 or tick == 56 then
                        local function sample(key)
                            local child = GetEntityById(key)
                            if not child then
                                LOG('T21MISSING')
                                return
                            end
                            local parent = child:GetParent()
                            if parent ~= first and parent ~= second then
                                LOG('T21UNBOUND')
                                return
                            end
                            local p = child:GetPosition()
                            local q = child:GetOrientation()
                            LOG(string.format('T21CHILD %d %s %d %.9g %.9g %.9g %.9g %.9g %.9g %.9g',
                                GetGameTick(), key, parent:GetEntityId(), p[1], p[2], p[3], q[4], q[1], q[2], q[3]))
                        end
                        sample('FIRST_CHILD')
                        sample('SECOND_CHILD')
                    end
                end
            end)
        end
        WaitTicks(17)
        Warp(first, {18, 16, 20}, {0, 0.707106781, 0, 0.707106781})
        Warp(second, {178, 16, 208}, {0, -0.5, 0, 0.866025404})
        WaitTicks(18)
        Warp(first, {18, 16, 20}, {0, 1, 0, 0})
        Warp(second, {178, 16, 208}, {0, 0.258819045, 0, 0.965925826})
    end)
end

