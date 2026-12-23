local modules = {}

function import(path)
    if not modules[path] then
        local exports = setmetatable({}, {__index = _G})
        doscript(path, exports)
        modules[path] = exports
    end
    return modules[path]
end

function ResetSyncTable()
    Sync = {}
end

function SetupSession()
    ResetSyncTable()
    doscript(ScenarioInfo.script)
end

function OnCreateArmyBrain(index, brain, army)
    SetArmyFactionIndex(army, index)
    for source = 0, 1 do
        SetCommandSource(index - 1, source, source == index - 1)
    end
end

function BeginSession()
    OnPopulate()
    OnStart()
end
