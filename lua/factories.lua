RegisterMeshBlueprint {
    BlueprintId='/lua/sky_mesh',Source='/lua/sky_mesh.bp',
    LODs={{MeshName='/lua/sky.scm',LODCutoff=200}},
}
-- Represent the collision deck as horizontal strips between height samples.
local function deck(uef,air)
    local faces={}
    local function strip(x0,x1,z0,z1,h0,h1)
        for _,z in ipairs({z0,z1}) do
            for _,point in ipairs({x0,z,h0,x1,z,h1}) do table.insert(faces,point) end
        end
    end
    if air then
        if not uef then
            strip(-1.4,1.4,-1.2,1.5,.65,.65)
            strip(-2,-1.4,-1.2,1.5,0,.65)
            strip(1.4,2,-1.2,1.5,.65,0)
            return faces
        end
        strip(-1.6,2,-2,1.6,.18,.18)
        strip(-1.75,-1.6,-2,1.6,0,.18)
        for _,edge in ipairs({{1.6,.18},{1.75,0}}) do
            for _,x in ipairs({-2,2}) do
                table.insert(faces,x)
                table.insert(faces,edge[1])
                table.insert(faces,edge[2])
            end
        end
    elseif uef then
        strip(-1.1,1.1,-1.6,1.9,.5,.5)
        strip(-2,-1.1,-1.6,1.9,0,.5)
        strip(1.1,2,-1.6,1.9,.5,0)
    else
        strip(-.8,.8,-.5,1.1,.15,.15)
        strip(-2.25,2.25,-2.25,2.25,.05,.05)
    end
    return faces
end

-- Tier one construction specifications for the two supported factions.
local hulls = {
    {hp=4800, land={4.2,.6,4.4}, air={3.5,.75,3.5}},
    {hp=4400, land={3.6,1,3.6}, air={3,.7,3}},
}

RegisterMeshBlueprint {
    BlueprintId='/lua/pump_mesh', Source='/lua/pump_mesh.bp',
    LODs={{MeshName='/lua/pump.scm',LODCutoff=200}},
}

RegisterMeshBlueprint {
    BlueprintId='/lua/hangar_mesh',Source='/lua/hangar_mesh.bp',
    LODs={{MeshName='/lua/hangar.scm',LODCutoff=200}},
}

RegisterMeshBlueprint {
    BlueprintId='/lua/sentry_mesh',Source='/lua/sentry_mesh.bp',
    LODs={{MeshName='/lua/sentry.scm',LODCutoff=200}},
}

RegisterMeshBlueprint {
    BlueprintId='/lua/bastion_mesh',Source='/lua/bastion_mesh.bp',
    LODs={{MeshName='/lua/bastion.scm',LODCutoff=200}},
}

function registerIndustry(faction)
    local hull = hulls[faction]
    if not hull then return end
    RegisterUnitBlueprint {
        Display={MeshBlueprint='/lua/pump_mesh',UniformScale=1},
        AI={TargetBones=faction==2 and {'Intake','Piston','Outlet'} or {}},
        BlueprintId=Commanders[faction].extractor, Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','TECH1','SELECTABLE','VISIBLETORECON',
                    'MASSEXTRACTION','MASSPRODUCTION','INDUSTRY'..faction},
        Defense={ArmorType='Building', EconomyThreatLevel=1000, MaxHealth=600, Health=600},
        Economy={BuildCostEnergy=360, BuildCostMass=36, BuildTime=60, BuildRate=10,
                 ProductionPerSecondMass=2, MaintenanceConsumptionPerSecondEnergy=2},
        General={UnitName='Pump', Category='Economy'},
        SizeX=.75, SizeY=1.4, SizeZ=.75,
        StrategicIconName='icon_structure1_mass',
        Footprint={SizeX=1, SizeZ=1},
        Physics={MotionType='RULEUMT_None', BuildOnLayerCaps={LAYER_Land=true,LAYER_Seabed=true},
                 BuildRestriction='RULEUBR_OnMassDeposit', FlattenSkirt=true,
                 SkirtOffsetX=-.5, SkirtOffsetZ=-.5, SkirtSizeX=2, SkirtSizeZ=2},
    }
    local uef = faction==1
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].radar,Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','LAND','RADAR','INTELLIGENCE',
                    'TECH1','SELECTABLE','VISIBLETORECON','INDUSTRY'..faction},
        Defense={ArmorType='Building',MaxHealth=10,Health=10,EconomyThreatLevel=1},
        Economy={BuildCostEnergy=720,BuildCostMass=80,BuildTime=80,MaintenanceConsumptionPerSecondEnergy=20},
        General={UnitName='Beacon',Category='Intel'},
        Intel={VisionRadius=20,RadarRadius=115},
        StrategicIconName='icon_structure1_intel',
        SizeX=uef and .6 or .5,SizeY=uef and 1.25 or 1.35,SizeZ=uef and .3 or .5,CollisionOffsetY=-.25,
        Footprint={SizeX=1,SizeZ=1},
        Physics={MotionType='RULEUMT_None',BuildOnLayerCaps={LAYER_Land=true},FlattenSkirt=true,
                 SkirtOffsetX=-.5,SkirtOffsetZ=-.5,SkirtSizeX=2,SkirtSizeZ=2},
    }
    local width=uef and .6 or .5
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].guard,Source='/lua/factories.lua',
        AI={TargetBones=uef and {} or {'mount','center'}},
        Display={MeshBlueprint=uef and '/lua/bastion_mesh' or '/lua/sentry_mesh',UniformScale=uef and .155 or .06},
        Weapon=towerBattery(uef),
        Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','LAND','DEFENSE','TECH1','SELECTABLE',
                    'VISIBLETORECON','INDUSTRY'..faction},
        Defense={ArmorType='Building',MaxHealth=1300,Health=1300,SurfaceThreatLevel=6,EconomyThreatLevel=3},
        Economy={BuildCostEnergy=2000,BuildCostMass=250,BuildTime=250},
        StrategicIconName='icon_structure1_directfire',
        General={UnitName='Sentry',Category='Defense'},
        Intel={VisionRadius=24},
        SizeX=width,SizeY=uef and .8 or .75,SizeZ=width,
        Footprint={SizeX=1,SizeZ=1},
        Physics={MotionType='RULEUMT_None',BuildOnLayerCaps={LAYER_Land=true},
                 FlattenSkirt=false,SkirtOffsetX=0,SkirtOffsetZ=0,SkirtSizeX=1,SkirtSizeZ=1},
    }

    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].flak,Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','LAND','DEFENSE','ANTIAIR',
                    'TECH1','SELECTABLE','VISIBLETORECON','INDUSTRY'..faction},
        Defense={ArmorType='Building',MaxHealth=1200,Health=1200,AirThreatLevel=3,EconomyThreatLevel=3},
        Economy={BuildCostEnergy=2000,BuildCostMass=200,BuildTime=250},
        StrategicIconName='icon_structure1_antiair',
        General={UnitName='Watchtower',Category='Defense'},
        Intel={VisionRadius=24},
        CollisionOffsetY=uef and -.6 or -.45,
        SizeX=width,SizeY=uef and 1.35 or 1.2,SizeZ=width,
        Footprint={SizeX=1,SizeZ=1},
        Physics={MotionType='RULEUMT_None',BuildOnLayerCaps={LAYER_Land=true},
                 FlattenSkirt=false,SkirtOffsetX=0,SkirtOffsetZ=0,SkirtSizeX=1,SkirtSizeZ=1},
    }
    local scout='/lua/scout'..faction..'_mesh'
    RegisterMeshBlueprint {
        BlueprintId=scout,Source=scout..'.bp',
        LODs={{MeshName='/lua/kite'..faction..'.scm',LODCutoff=200}},
    }
    local speed=uef and 4.5 or 5
    local life=uef and 29 or 20
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].scout,Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','LAND','MOBILE','SCOUT','TECH1','SELECTABLE','VISIBLETORECON'},
        Display={MeshBlueprint=scout,UniformScale=.08,SpawnRandomRotation=true},
        Weapon=scoutBattery(faction),
        Defense={MaxHealth=life,Health=life,SurfaceThreatLevel=.1,ArmorType='Normal'},
        Economy={BuildCostEnergy=uef and 80 or 40,BuildCostMass=uef and 12 or 8,BuildTime=80},
        General={UnitName='Kite',Category='Recon',CommandCaps={RULEUCC_Attack=true,RULEUCC_Move=true,RULEUCC_Stop=true}},
        Intel={VisionRadius=24,RadarRadius=uef and 45 or 50},
        Physics={MotionType=uef and 'RULEUMT_Land' or 'RULEUMT_Hover',BackUpDistance=2,
                 BankingSlope=uef and 0 or .5,Elevation=uef and 0 or .25,DragCoefficient=.2,
                 MaxSteerForce=1000,MaxSpeed=speed,MaxAcceleration=speed,MaxBrake=speed,
                 MinSpeedPercent=0,MaxSpeedReverse=uef and speed or 3,RotateBodyWhileMoving=not uef,
                 TurnFacingRate=uef and 0 or 90,TurnRadius=5,TurnRate=90},
        Footprint={SizeX=1,SizeZ=1},
        SizeX=uef and .35 or .5,SizeY=uef and .4 or .3,SizeZ=uef and .65 or .6,
        CollisionOffsetY=uef and 0 or -.1,CollisionOffsetZ=uef and 0 or .05,
        StrategicIconName='icon_land1_intel',
    }
    local turret='/lua/lance'..faction..'_mesh'
    RegisterMeshBlueprint {
        BlueprintId=turret,Source=turret..'.bp',
        LODs={{MeshName='/lua/lance'..faction..'.scm',LODCutoff=200}},
    }
    local armor=uef and 300 or 140
    local drives=uef and 3.4 or 3.1
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].tank,Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','LAND','MOBILE','DIRECTFIRE','TECH1','SELECTABLE','VISIBLETORECON'},
        Weapon=tankBattery(faction),
        Display={MeshBlueprint=turret,UniformScale=uef and .07 or .1,SpawnRandomRotation=not uef},
        Defense={MaxHealth=armor,Health=armor,SurfaceThreatLevel=1,ArmorType='Normal'},
        Economy={BuildCostEnergy=uef and 266 or 260,BuildCostMass=uef and 56 or 52,BuildTime=uef and 280 or 260},
        General={UnitName='Lance',Category='Direct Fire',CommandCaps={RULEUCC_Attack=true,RULEUCC_Move=true,RULEUCC_Stop=true}},
        Intel={VisionRadius=20},
        Physics={MotionType=uef and 'RULEUMT_Land' or 'RULEUMT_Hover',
                 BankingSlope=0,Elevation=uef and 0 or .25,DragCoefficient=.2,
                 RotateOnSpot=uef,RotateOnSpotThreshold=.1,
                 MaxSteerForce=uef and 10 or 1000,MaxSpeed=drives,MaxAcceleration=drives,MaxBrake=drives,
                 MinSpeedPercent=0,MaxSpeedReverse=0,RotateBodyWhileMoving=not uef,
                 TurnFacingRate=uef and 0 or 120,TurnRadius=0,TurnRate=90},
        Footprint={SizeX=1,SizeZ=1},
        SizeX=.7,SizeY=.5,SizeZ=.9,CollisionOffsetY=0,CollisionOffsetZ=0,
        StrategicIconName='icon_land1_directfire',
    }
    local hp = uef and 150 or 120
    local frame='/lua/fitter'..faction..'_mesh'
    RegisterMeshBlueprint {
        BlueprintId=frame, Source=frame..'.bp',
        LODs={{MeshName='/lua/fitter'..faction..'.scm', LODCutoff=200}},
    }
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].engineer, Source='/lua/factories.lua',
        AI={TargetBones=uef and {"Turret"} or {"Panel_01","Panel_02","Panel_03","Panel_04"}},
        Display={MeshBlueprint=frame,UniformScale=uef and .075 or .08,SpawnRandomRotation=not uef},
        Categories={'ALLUNITS','RECLAIMABLE','LAND','MOBILE','ENGINEER','PATROLHELPER','CAPTURE','RECLAIM','REPAIR','CONSTRUCTION','TECH1','SELECTABLE','VISIBLETORECON'},
        Defense={ArmorType='Normal',MaxHealth=hp,Health=hp},
        Economy={BuildRate=5,StorageMass=10,BuildTime=260,BuildCostEnergy=260,BuildCostMass=52,MaxBuildDistance=5,
                 BuildableCategory={'GENERATOR'..faction,'INDUSTRY'..faction}},
        General={UnitName='Fitter',Category='Construction',CommandCaps={RULEUCC_Capture=true,RULEUCC_Reclaim=true,RULEUCC_Patrol=true,RULEUCC_Repair=true,RULEUCC_Move=true,RULEUCC_Stop=true}},
        Physics={MotionType=uef and 'RULEUMT_AmphibiousFloating' or 'RULEUMT_Hover',
                 BackUpDistance=4,TurnRadius=0,MinSpeedPercent=0,
                 BankingSlope=uef and 0 or .5,RotateOnSpot=not uef,RotateBodyWhileMoving=not uef,
                 RotateOnSpotThreshold=.1,TurnFacingRate=uef and 0 or 120,
                 MaxSteerForce=uef and 15 or 1000,Elevation=uef and 0 or .5,DragCoefficient=.2,MaxBrake=1.9,
                 MaxSpeed=1.9,MaxAcceleration=1.9,MaxSpeedReverse=uef and 1.5 or 0,TurnRate=120},
        Footprint={SizeX=1,SizeZ=1},
        CollisionOffsetY=-.25,CollisionOffsetZ=uef and -.1 or 0,SelectionSizeX=.4,SelectionSizeZ=.4,
        SizeX=uef and .7 or .8,SizeY=uef and .8 or .7,SizeZ=uef and .6 or .8, Intel={VisionRadius=18},
        StrategicIconName='icon_land1_engineer',
    }
    local mesh='/lua/yard'..faction..'_mesh'
    RegisterMeshBlueprint {
        BlueprintId=mesh, Source=mesh..'.bp',
        LODs={{MeshName='/lua/yard'..faction..'.scm', LODCutoff=200}},
    }
    for _, domain in ipairs({'land','air'}) do
        local air = domain == 'air'
        local size = hull[domain]
        RegisterUnitBlueprint {
            AI={TargetBones=uef and (air and {'East','West','Aft','Core'} or
                {'Mill','EastDrive','WestDrive','EastFoot','WestFoot'}) or {}},
            Display={MeshBlueprint=air and (uef and '/lua/hangar_mesh' or '/lua/sky_mesh') or mesh,UniformScale=1},
            BlueprintId=Commanders[faction][domain], Source='/lua/factories.lua',
            Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','FACTORY','RALLYPOINT','TECH1','SELECTABLE',
                'VISIBLETORECON',air and 'AIR' or 'LAND','INDUSTRY'..faction},
            Defense={ArmorType='Building', EconomyThreatLevel=3, MaxHealth=hull.hp,Health=hull.hp},
            Economy={BuildCostEnergy=air and 2400 or 2100, BuildCostMass=air and 210 or 240,
                     BuildTime=300, BuildRate=20, StorageMass=80,
                     BuildableCategory={air and 'ENGINEER TECH1' or 'LAND MOBILE TECH1'}},
            General={UnitName=air and 'Hangar' or 'Foundry',Category='Factory',CommandCaps={RULEUCC_Move=true,RULEUCC_Stop=true}},
            Intel={VisionRadius=20},
            SizeX=size[1], SizeY=size[2], SizeZ=size[3],
            StrategicIconName=air and 'icon_factory1_air' or 'icon_factory1_land',
            Footprint={SizeX=5,SizeZ=5},
            Physics={MotionType='RULEUMT_None', RaisedPlatforms=deck(uef,air),
                     BuildOnLayerCaps={LAYER_Land=true}, FlattenSkirt=true,
                    SkirtOffsetX=-1.5, SkirtOffsetZ=-1.5, SkirtSizeX=8, SkirtSizeZ=8},
        }
    end
end

-- Skippers use the same production line and different firing mounts.
local pulse='/projectiles/adfsonicpulsar01/adfsonicpulsar01_proj.bp'
RegisterProjectileBlueprint {
    Display={MeshBlueprint='/lua/marker_mesh'},Source=pulse,BlueprintId=pulse,
    Physics={InitialSpeed=14,DestroyOnWater=true,UseGravity=true},
}
RegisterMeshBlueprint {
    BlueprintId='/lua/skipper_mesh', Source='/lua/skipper_mesh.bp',
    LODs={{MeshName='/lua/skipper.scm', LODCutoff=200}},
}
local function assault(uef)
    local hp=uef and 75 or 70
    local round=uef and '/projectiles/tdfmachinegun01/tdfmachinegun01_proj.bp' or pulse
    RegisterUnitBlueprint {
        BlueprintId=uef and 'uel0106' or 'ual0106',Source='/lua/factories.lua',
        Categories={'ALLUNITS','RECLAIMABLE','LAND','MOBILE','DIRECTFIRE','BOT','TECH1','SELECTABLE','VISIBLETORECON'},
        Defense={MaxHealth=hp,Health=hp,ArmorType='Normal',SurfaceThreatLevel=.33},
        Display={MeshBlueprint=uef and '/lua/skipper_mesh' or '/lua/scout2_mesh',UniformScale=uef and .0625 or .08,SpawnRandomRotation=not uef},
        General={UnitName='Skipper',Category='Direct Fire',CommandCaps={RULEUCC_Attack=true,RULEUCC_Move=true,RULEUCC_Stop=true}},
        Economy={BuildCostEnergy=140,BuildCostMass=35,BuildTime=140},
        Intel={VisionRadius=18},Footprint={SizeX=1,SizeZ=1},SizeX=.6,SizeY=.6,SizeZ=.6,
        Physics={MotionType='RULEUMT_Land',MaxAcceleration=4,MaxSpeed=4,MaxBrake=4,MaxSteerForce=7,StandUpright=true,
                 MaxSpeedReverse=0,MinSpeedPercent=0,TurnFacingRate=uef and 0 or 180,TurnRadius=1,TurnRate=45,
                 RotateBodyWhileMoving=not uef,DragCoefficient=.2,BankingSlope=0,Elevation=uef and 0 or 2},
        Weapon={{
            Label='Pulse',Damage=7,DamageType='Normal',MaxRadius=14,TrackingRadius=1.15,MuzzleVelocity=25,
            ProjectileId=round,ProjectileLifetimeUsesMultiplier=1.15,RateOfFire=uef and 3 or 1,FiringTolerance=2,
            UseFiringSolutionInsteadOfAimBone=true,TurretDualManipulators=uef,
            BallisticArc='RULEUBA_LowArc',TargetCheckInterval=uef and .66 or .5,AboveWaterTargetsOnly=true,
            TargetPriorities={'MOBILE','STRUCTURE DEFENSE','ALLUNITS'},
            Turreted=true,TurretBoneYaw=uef and 'Torso' or 'Turret',TurretBonePitch=uef and 'Pitch' or 'Turret',TurretBoneMuzzle=uef and 'Nozzle' or 'Turret',
            TurretYawRange=180,TurretPitchRange=uef and 120 or 60,TurretPitchSpeed=180,TurretYawSpeed=180,
            FireTargetLayerCapsTable={Land='Land|Water|Seabed'},
        }},
        StrategicIconName='icon_bot1_directfire',
    }
end
assault(false)
assault(true)

local shell='/projectiles/aifmortar01/aifmortar01_proj.bp'
RegisterProjectileBlueprint {
    Display={MeshBlueprint='/lua/marker_mesh'},Source=shell,BlueprintId=shell,
    Physics={InitialSpeed=14.6, InitialSpeedRange=3, InitialSpeedReduceDistance=30,
             LeadTarget=false, VelocityAlign=true, DestroyOnWater=true, UseGravity=true},
}
RegisterMeshBlueprint {
    BlueprintId='/lua/mortar_mesh', Source='/lua/mortar_mesh.bp',
    LODs={{MeshName='/lua/mortar.scm', LODCutoff=200}},
}
RegisterUnitBlueprint {
    BlueprintId='ual0103',Source='/lua/factories.lua',
    Categories={'ALLUNITS','RECLAIMABLE','LAND','MOBILE','INDIRECTFIRE','TECH1','SELECTABLE','VISIBLETORECON'},
    Defense={MaxHealth=150,Health=150,ArmorType='Normal',SurfaceThreatLevel=1.5},
    Display={MeshBlueprint='/lua/mortar_mesh',UniformScale=.07,SpawnRandomRotation=true},
    General={UnitName='Volley',Category='Indirect Fire',CommandCaps={RULEUCC_Attack=true,RULEUCC_Move=true,RULEUCC_Stop=true}},
    Economy={BuildCostEnergy=180,BuildCostMass=36,BuildTime=180},
    Intel={VisionRadius=18},Footprint={SizeX=1,SizeZ=1},SizeX=.55,SizeY=.25,SizeZ=.6,
    Physics={MotionType='RULEUMT_Land',MaxAcceleration=2.7,MaxSpeed=2.7,MaxBrake=2.7,MaxSteerForce=10,
             MaxSpeedReverse=0,MinSpeedPercent=0,TurnRadius=2,TurnRate=90,RotateOnSpot=true,
             RotateOnSpotThreshold=.1,DragCoefficient=.2,BankingSlope=0},
    Weapon={{
        Label='Pulse',Damage=200,DamageRadius=.5,DamageType='Normal',DamageFriendly=false,CollideFriendly=false,
        MaxRadius=30,MinRadius=5,TrackingRadius=1.15,MuzzleVelocity=14,
        SlavedToBody=true,SlavedToBodyArcRange=40,MuzzleVelocityReduceDistance=28,FiringRandomness=.35,
        ProjectileId=shell,RateOfFire=.5,FiringTolerance=3,ArtilleryShieldBlocks=true,
        BallisticArc='RULEUBA_HighArc',TargetCheckInterval=1,AboveWaterTargetsOnly=true,
        TargetPriorities={'STRUCTURE DEFENSE','STRUCTURE','MOBILE','ALLUNITS'},
        Turreted=true,TurretBoneYaw='Tube',TurretBonePitch='Tube',TurretBoneMuzzle='Exit',
        TurretPitch=45,TurretYawRange=45,TurretPitchRange=90,TurretPitchSpeed=70,TurretYawSpeed=70,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed'},
    }},
    StrategicIconName='icon_land1_artillery',
}
