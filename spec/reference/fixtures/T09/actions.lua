local setup = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    local unit = GetArmyBrain(2):GetListOfUnits(categories.COMMAND, false, true)[1]
    local function stand(x, z, sine, cosine)
        Warp(unit, { x, 0, z }, { 0, sine, 0, cosine })
    end
    ForkThread(function()
        WaitTicks(3)
        stand(2, 2, 0, 1)
        WaitTicks(8)
        stand(6, 194, 1, 0)
        WaitTicks(8)
        stand(64, 32, 0.70710678, 0.70710678)
        WaitTicks(8)
        stand(196, 120, 0.38268343, 0.92387953)
        WaitTicks(8)
        stand(45.625, 22.875, -0.5, 0.8660254)
        WaitTicks(8)
        stand(127.5, 129.5, -0.70710678, 0.70710678)
        WaitTicks(8)
        stand(8, 5, 0, 1)
        WaitTicks(8)
        IssueMove({ unit }, { 24, 0, 40 })
    end)
end
