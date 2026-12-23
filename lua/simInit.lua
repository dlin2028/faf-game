doscript('/lua/Prelude.lua')
doscript('/lua/dataInit.lua')
Sync = {}
ArmyBrains = {}
function SetupSession()
    doscript(ScenarioInfo.save)
    doscript(ScenarioInfo.script)
end

function OnCreateArmyBrain(index, brain, name, nickname)
    ArmyBrains[index] = brain
    brain.Name = name
    brain.Nickname = nickname
    -- In FAF the army keeps a small energy reserve even if the
    -- commander is lost. The base rules give all storage to the unit.
    if import('/lua/Variant.lua').Nomads then brain:GiveStorage('ENERGY',100) end
    InitializeArmyAI(index)
end

function BeginSession()
    OnPopulate()
    if OnStart then OnStart() end
end
