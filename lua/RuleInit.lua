SpecFootprints {
    {Name = "wheel", SizeX = 1, SizeZ = 1, Caps = 1, MaxSlope = 0.5},
}

RegisterMeshBlueprint {
    BlueprintId = "/lua/sy_chassis",
    Source = "/lua/RuleInit.lua",
    LODs = {{MeshName = "/lua/runner.scm", LODCutoff = 256}},
    UniformScale = 1,
}

RegisterUnitBlueprint {
    BlueprintId = "sy_runner",
    Source = "/lua/RuleInit.lua",
    ScriptModule = "/lua/runner.lua",
    ScriptClass = "Runner",
    Categories = {"LAND", "MOBILE", "VISIBLETORECON"},
    SizeX = 1,
    SizeY = 0.6,
    SizeZ = 1.4,
    Footprint = {SizeX = 1, SizeZ = 1, MaxSlope = 0.5},
    Display = {MeshBlueprint = "/lua/sy_chassis"},
    General = {
        CommandCaps = {RULEUCC_Move = true, RULEUCC_Stop = true},
    },
    Defense = {Health = 100, MaxHealth = 100},
    Intel = {VisionRadius = 192},
    Physics = {
        MotionType = "RULEUMT_Land",
        MaxSpeed = 7,
        MaxAcceleration = 14,
        MaxBrake = 14,
        TurnRate = 360,
    },
}
