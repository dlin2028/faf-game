doscript('/lua/fire.lua')
doscript('/lua/commanders.lua')
-- Mobile blueprints need their pathing profile at registration time.
SpecFootprints {
    { Name='Tread', SizeX=1, SizeZ=1, Caps=1, MaxSlope=0.75, Flags=0 },
    { Name='Shore', SizeX=1, SizeZ=1, Caps=3, MaxSlope=0.75, MaxWaterDepth=25, Flags=0 },
    { Name='Skim', SizeX=1, SizeZ=1, Caps=9, MaxSlope=0.75, Flags=0 },
}
doscript('/lua/factories.lua')
RegisterMeshBlueprint {
    BlueprintId='/lua/marshal_mesh', Source='/lua/marshal_mesh.bp',
    LODs={{MeshName='/lua/marshal.scm', LODCutoff=200}},
}
local generators = {
    {0.6,0.85,0.6}, {0.75,0.5,0.75}, {0.6,1.25,0.4}, {0.75,0.5,0.75},
}
for i, c in ipairs(Commanders) do
    registerIndustry(i)
    local size = generators[i]
    local mesh, scale = '/lua/marshal_mesh', 1
    if i < 3 then
        mesh = '/lua/duel'..i..'_mesh'
        scale = i==1 and .105 or .018
        RegisterMeshBlueprint {
            BlueprintId=mesh, Source=mesh..'.bp',
            LODs={{MeshName='/units/'..c.id..'/'..c.id..'_lod0.scm', LODCutoff=200}},
        }
    end
    RegisterUnitBlueprint {
        BlueprintId=c.generator, Source='/lua/commanders.lua',
        CollisionOffsetY=i==1 and -.25 or 0,
        Categories={'ALLUNITS','RECLAIMABLE','STRUCTURE','LAND','SELECTABLE','VISIBLETORECON',
                    'TECH1','ENERGYPRODUCTION', 'GENERATOR'..i},
        Defense={ArmorType='Building', EconomyThreatLevel=1, MaxHealth=600, Health=600},
        Economy={BuildCostEnergy=750, BuildCostMass=75, BuildTime=125, ProductionPerSecondEnergy=20},
        General={UnitName='Dynamo', Category='Economy'},
        SizeX=size[1], SizeY=size[2], SizeZ=size[3],
        StrategicIconName='icon_structure1_energy',
        Footprint={SizeX=1, SizeZ=1},
        Physics={MotionType='RULEUMT_None', BuildOnLayerCaps={LAYER_Land=true}, FlattenSkirt=true,
                 SkirtOffsetX=-0.5, SkirtOffsetZ=-0.5, SkirtSizeX=2, SkirtSizeZ=2},
    }
    -- The UEF commander hosts engineering pods. The engine also uses
    -- this capability when finding an exit through moving allies.
    local roles={'ALLUNITS','RECLAIM','PATROLHELPER','LAND','MOBILE','COMMAND','REPAIR',
                 'SELECTABLE','ENGINEER','CONSTRUCTION','VISIBLETORECON'}
    if i==1 then table.insert(roles,'PODSTAGINGPLATFORM') end
    RegisterUnitBlueprint {
        BlueprintId=c.id, Weapon=battery(i), Display={MeshBlueprint=mesh, UniformScale=scale},
        AI={TargetBones=i<3 and {'Head','Right_Arm_B01','Left_Arm_B01','Torso','Left_Leg_B01','Right_Leg_B01'} or {}},
        Source='/lua/commanders.lua',
        Categories=roles,
        Defense={ArmorType="Pilot", SurfaceThreatLevel=75, EconomyThreatLevel=5, MaxHealth=c.hull, Health=c.hull, RegenRate=c.regen},
        Economy={StorageMass=650, StorageEnergy=4000, BuildRate=10, MaxBuildDistance=10, NaturalProducer=true,
                 BuildableCategory={'GENERATOR'..i, 'INDUSTRY'..i},
                 ProductionPerSecondMass=1, ProductionPerSecondEnergy=20},
        Intel={VisionRadius=26, OmniRadius=26, WaterVisionRadius=26},
        StrategicIconName='icon_commander_generic',
        General={UnitName='Marshal', Category='Command',
            CommandCaps={RULEUCC_Reclaim=true,RULEUCC_Patrol=true,RULEUCC_Repair=true, RULEUCC_Attack=true, RULEUCC_Move=true, RULEUCC_Stop=true}},
        Footprint={SizeX=1, SizeZ=1},
        SizeX=1, SizeY=c.height, SizeZ=0.7,
        Physics={MotionType='RULEUMT_Amphibious', MaxSpeedReverse=0, MaxSpeed=1.7, MaxAcceleration=1.7,
                 MaxSteerForce=12, TurnRate=90, TurnRadius=10, StandUpright=true,
                 LayerChangeOffsetHeight=-0.95, DragCoefficient=0.2},
    }
end

-- Construction and arrival markers have physical lifetimes in headless play.
local function marker(id, lifetime, spin)
    RegisterProjectileBlueprint {
        BlueprintId=id, Source=id, Display={MeshBlueprint='/lua/marker_mesh'},
        Physics={RotationalVelocity=spin, Lifetime=lifetime, MaxSpeed=spin > 0 and 1 or 0,
                 StayUpright=spin > 0, VelocityAlign=false, CollideEntity=false, CollideSurface=false,
                 UseGravity=false, DestroyOnWater=false, InitialSpeed=0, PositionY=spin > 0 and 3 or 0,
                 DirectionX=0, DirectionY=0, DirectionZ=0,
                 DirectionXRange=0, DirectionYRange=0, DirectionZRange=0,
                 InitialSpeedRange=0, RotationalVelocityRange=0, Acceleration=0, AccelerationRange=0, TurnRate=0},
    }
end
marker(Arrival, 32, 50)
marker(Foundation, 100000, 0)
marker(Seam, 60000, 0)
marker(Plane, 6, 0)
marker(Frame, 60000, 0)

local function blast(id, physics)
    physics.UseGravity=false
    physics.DestroyOnWater=false
    physics.CollideSurface=false
    physics.CollideEntity=false
    physics.RotationalVelocity=0
    physics.RotationalVelocityRange=0
    RegisterProjectileBlueprint {
        BlueprintId=id, Source=id, Display={MeshBlueprint='/lua/marker_mesh'}, Physics=physics,
    }
end
blast(Shock, {Lifetime=100, InitialSpeed=.1, VelocityAlign=true, DirectionX=0, DirectionY=1, DirectionZ=0, DirectionXRange=0, DirectionYRange=0, DirectionZRange=0})
blast(Halo, {Lifetime=25, InitialSpeed=0, PositionY=3, MaxSpeed=1, VelocityAlign=false, DirectionX=0, DirectionY=0, DirectionZ=0, DirectionXRange=0, DirectionYRange=0, DirectionZRange=0})
blast(Core, {Lifetime=100, InitialSpeed=0, VelocityAlign=false})

-- Salvage and fragments remain collidable after their builder is lost.
RegisterPropBlueprint {
    BlueprintId=Hulk, Source=Hulk, Display={MeshBlueprint='/lua/marker_mesh'},
    Categories={'RECLAIMABLE'},Economy={ReclaimMassMax=1,ReclaimTime=5},
    Defense={MaxHealth=50,Health=50},
}
RegisterProjectileBlueprint {
    BlueprintId=Shard, Source=Shard, Display={MeshBlueprint='/lua/marker_mesh'},
    Physics={
        InitialSpeed=5.5,InitialSpeedRange=6,MaxSpeed=24,Lifetime=20,UseGravity=true,
        DirectionX=0,DirectionY=.75,DirectionZ=0,DirectionXRange=1,DirectionYRange=.5,DirectionZRange=1,
        VelocityAlign=false,RotationalVelocity=360,RotationalVelocityRange=180,
        CollideSurface=true,CollideEntity=true,DestroyOnWater=true,
        MinBounceCount=3,MaxBounceCount=10,BounceVelDamp=.5,
    },
}

RegisterPropBlueprint {
    BlueprintId='/lua/seam_prop.bp', Source='/lua/seam_prop.bp',
    Display={MeshBlueprint='/lua/marker_mesh'},
}
