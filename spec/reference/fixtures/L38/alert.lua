function Start()
    local path = '/maps/relay_alert.v0001/relay_alert_scenario.lua'
    local scene = import(path).ScenarioInfo
    scene.Options = {
        ScenarioFile = path,
        Share = 'ShareUntilDeath',
        DisconnectShare = 'SameAsShare',
        DisconnectShareCommanders = 'Explode',
        Unranked = 'No',
        AllowObservers = false,
        UnitCap = '1000',
        ShareUnitCap = 'allies',
        FogOfWar = 'explored',
        Victory = 'sandbox',
        Timeouts = '3',
        DisconnectionDelay02 = '90',
        GameSpeed = 'normal',
        CheatsEnabled = 'false',
        CivilianAlliance = 'enemy',
        RevealCivilians = 'Yes',
        PrebuiltUnits = 'Off',
        NoRushOption = 'Off',
        RandomMap = 'Off',
        Score = 'no',
        ManualUnitShare = 'all',
        AIReplacement = 'Off',
        FafInstantAssist = 'Off',
        TeamSpawn = 'fixed',
        TeamLock = 'locked',
        AutoTeams = 'none',
        CommonArmy = 'Off',
        TeamShareOverflow = 'enabled',
        CheatMult = '1.5',
        BuildMult = '1.5',
        TMLRandom = '0',
        LandExpansionsAllowed = '5',
        NavalExpansionsAllowed = '4',
        OmniCheat = 'on',
    }
    local west = {
        ArmyName = 'ARMY_1', PlayerName = 'West',
        Human = true, Civilian = false, Ready = true, AIPersonality = '',
        Faction = 1, Team = 2, StartSpot = 1, PlayerColor = 1, ArmyColor = 1,
    }
    LaunchSinglePlayerSession({
        playerName = 'West', scenarioInfo = scene, scenarioMods = {},
        teamInfo = { west }, createReplay = true, RandomSeed = 173,
    })
end
