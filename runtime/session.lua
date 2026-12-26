local function readNumber(data, start, width)
    return tonumber(string.sub(data, start, start + width - 1))
end

local function readPlayers(data, armies)
    local player = false
    local seats = {}
    for i = 1, table.getn(armies) do
        local offset = 13 + (i - 1) * 4
        local role = readNumber(data, offset, 2)
        local faction = readNumber(data, offset + 2, 1)
        local team = readNumber(data, offset + 3, 1)
        if role == 0 then
            assert(faction == 0 and team == 0, 'Closed seat has player settings')
        else
            local human = role == 1
            local ai = personalities[role - 1]
            assert(human or ai, 'Unknown opponent')
            assert(faction >= 1 and faction <= 4 and team >= 1, 'Invalid faction or team')
            local seat = {
                ArmyName = armies[i], Human = human, Civilian = false, Ready = true,
                PlayerName = human and 'West' or 'CPU' .. i, AIPersonality = ai or '',
                Faction = faction, Team = team, PlayerColor = i, ArmyColor = i, StartSpot = i,
            }
            if human then
                assert(not player, 'Only one local player can join')
                player = seat
            else
                table.insert(seats, seat)
            end
        end
    end
    assert(player, 'A local player is required')
    local opponent = false
    for i = 1, table.getn(seats) do
        if player.Team == 1 or seats[i].Team ~= player.Team then
            opponent = true
        end
    end
    assert(opponent, 'Select an opposing computer player')
    table.insert(seats, 1, player)
    return seats
end

local function readOptions(data, offset, path)
    local options = { ScenarioFile = path }
    for i = 1, table.getn(choices) do
        local choice = choices[i]
        local index = readNumber(data, offset + (i - 1) * 2, 2)
        assert(not choice[3] or choice[3] == index, 'Option is fixed in local games')
        local value = choice[2][index]
        assert(value ~= nil, 'Unknown option value')
        options[choice[1]] = value
    end
    return options
end

function Start()
    local args = GetCommandLineArg('/fieldsetup', 1)
    local data = args and args[1]
    assert(type(data) == 'string' and string.find(data, '^s1[0-9]+$'), 'Invalid skirmish data')
    local field = fields[readNumber(data, 3, 2)]
    assert(field, 'Unknown skirmish map')
    local count = table.getn(field[3])
    local endSeats = 12 + 4 * count
    assert(string.len(data) == endSeats + 2 * table.getn(choices), 'Invalid skirmish length')
    local seed = readNumber(data, 5, 8)
    assert(seed <= 16777215, 'Seed exceeds the local limit')
    local seats = readPlayers(data, field[3])
    local options = readOptions(data, endSeats + 1, field[1])
    local scene = import(field[1]).ScenarioInfo
    assert(scene.map == field[2], 'Unexpected skirmish terrain')
    local armies = scene.Configurations.standard.teams[1].armies
    assert(table.getn(armies) == count, 'Skirmish capacity changed')
    for i = 1, count do
        assert(armies[i] == field[3][i], 'Skirmish start order changed')
    end
    scene.Options = options
    local session = {
        playerName = 'West', scenarioInfo = scene, scenarioMods = {},
        teamInfo = seats, createReplay = true,
    }
    if seed > 0 then
        session.RandomSeed = seed
    end
    LaunchSinglePlayerSession(session)
end
