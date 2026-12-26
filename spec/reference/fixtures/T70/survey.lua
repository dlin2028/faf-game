local setup = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart()
    ForkThread(function()
        WaitTicks(5)
        for i, bp in ipairs(types) do
            local x, z = 30 + 38*math.mod(i-1,6), 14 + 25*math.floor((i-1)/6)
            local p = CreatePropHPR(bp,x,16,z,0,0,0)
            LOG('T70create|'..GetGameTick()..'|'..i..'|'..tostring(p and not p:BeenDestroyed()))
            if measure then
                local b = p:GetBlueprint()
                local f = b.Footprint or {}
                local d = b.Display or {}
                LOG('T70size|'..i..'|'..(b.SizeX or '-')..'|'..(b.SizeZ or '-')..
                    '|'..(f.SizeX or '-')..'|'..(f.SizeZ or '-')..'|'..(d.UniformScale or '-'))
            end
        end
    end)
end
