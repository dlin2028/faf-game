local setup = import('/lua/sim/ScenarioUtilities.lua')
local engage = false

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
    local shooter = GetArmyBrain(1):GetListOfUnits(categories.COMMAND, false, true)[1]
    local target = GetArmyBrain(2):GetListOfUnits(categories.COMMAND, false, true)[1]
    shooter:SetFireState('1')
    target:SetFireState('1')
    ForkThread(function()
        WaitTicks(15)
        Warp(shooter, {128, 16, 120}, {0, 0, 0, 1})
        Warp(target, {128, 16, 136}, {0, 1, 0, 0})
        WaitTicks(15)
        if engage then
            shooter:SetFireState('2')
            IssueAttack({shooter}, target)
        end
    end)
end
