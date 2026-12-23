local loaded = {}

function import(path)
    if not loaded[path] then
        local module = setmetatable({}, {__index = _G})
        doscript(path, module)
        loaded[path] = module
    end
    return loaded[path]
end

function ResetSyncTable()
    Sync = {}
end

ArmyBrains = {}

function SetupSession()
    ResetSyncTable()
    doscript(ScenarioInfo.save)
    doscript(ScenarioInfo.script)
end

function OnCreateArmyBrain(index, brain, army, player)
    ArmyBrains[index] = brain
    brain.Name = army
    brain.Nickname = player
    brain.ArmyIndex = index
    brain.BrainType = index <= 2 and "Human" or "AI"
    -- The command permissions API numbers both armies and sources from zero.
    for source = 0, 1 do
        SetCommandSource(index - 1, source, index == source + 1)
    end
end

function BeginSession()
    local data = {}
    doscript("/maps/highplain/highplain_data.lua", data)
    local markers = Scenario.MasterChain._MASTERCHAIN_.Markers
    for i, site in ipairs(data.HighPlain.resources) do
        -- The map numbers resource markers from zero in deposit order.
        local marker = markers[string.format("%s %03d", site.type, i - 1)]
        marker.orientation[2] = math.rad(Random(0, 360))
        local position = marker.position
        CreateResourceDeposit(marker.type, position[1], position[2], position[3], marker.size)
    end
    OnPopulate()
    OnStart()
end
