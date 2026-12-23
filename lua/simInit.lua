doscript('/lua/commanders.lua')
ArmyBrains = {}
function ResetSyncTable()
    Sync = {}
end

local modules = {}
function import(path)
    local key = string.lower(path)
    if not modules[key] then
        local scope = setmetatable({}, {__index=_G})
        modules[key] = scope
        if DiskGetFileInfo(key) then doscript(key, scope) end
    end
    return modules[key]
end

function SetupSession()
    ResetSyncTable()
    doscript(ScenarioInfo.save)
    doscript(ScenarioInfo.script)
end

function OnCreateArmyBrain(i, brain, name, player)
    ArmyBrains[i] = brain
    brain.Name = name
    brain.Nickname = player
end

function BeginSession()
    OnPopulate()
    OnStart()
end
