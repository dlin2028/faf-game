doscript('/lua/Variant.lua')
local files = DiskFindFiles('/units', '*.bp')
table.sort(files)
for _, path in ipairs(files) do
    doscript(path)
end
doscript('/lua/Salvage.lua')
doscript('/lua/Sites.lua')
RegisterSites()
doscript('/lua/Derelicts.lua')
RegisterDerelicts()

-- Arrival beacon for a deployed workshop. Its rotation and expiry run in
-- the simulation, so every peer needs it even without a renderer.
RegisterProjectileBlueprint {
    BlueprintId='/signals/landing_proj.bp',
    ScriptModule='/lua/sim/Beacon.lua', ScriptClass='Beacon',
    Defense={MaxHealth=1},
    Physics={InitialSpeed=0, RotationalVelocity=50, Lifetime=32, CollideEntity=false, CollideSurface=false,
             VelocityAlign=false, UseGravity=false},
}

for kind,life in pairs({plate=6, lift=60000, torch=60000}) do
    RegisterProjectileBlueprint {
        BlueprintId='/signals/'..kind..'_proj.bp',
        ScriptModule='/lua/sim/Assembly.lua', ScriptClass='Tool',
        Defense={MaxHealth=1},
        Physics={InitialSpeed=0, Lifetime=life, CollideEntity=false, CollideSurface=false,
                 VelocityAlign=false, UseGravity=false},
    }
end

RegisterProjectileBlueprint {
    BlueprintId='/signals/screen_proj.bp',
    ScriptModule='/lua/sim/Beacon.lua', ScriptClass='Bolt',
    Defense={MaxHealth=1},
    Economy={BuildCostEnergy=3600,BuildCostMass=180,BuildTime=30},
    Physics={InitialSpeed=35,Lifetime=1.3,CollideEntity=true,VelocityAlign=true},
}

-- Shallow water stops a light round. The tank's penetrator can cross
-- the same surface and still reach a submerged target.
for _,kind in ipairs({'bolt','light'}) do
    RegisterProjectileBlueprint {
        BlueprintId='/signals/'..kind..'_proj.bp', Display={UniformScale=1,MeshBlueprint='/units/pulse_mesh'},
        ScriptModule='/lua/sim/Beacon.lua', ScriptClass='Bolt',
        Defense={MaxHealth=1},
        Physics={InitialSpeed=35,Lifetime=1.3,CollideEntity=true,CollideSurface=true,
                 VelocityAlign=true,UseGravity=true,DestroyOnWater=kind=='light'},
    }
end

RegisterPropBlueprint {
    BlueprintId='/salvage/hull_prop.bp', Display={UniformScale=1,MeshBlueprint='/units/debris_mesh'}, Categories={'RECLAIMABLE','WRECKAGE'},
    ScriptClass='Prop', SizeX=0.7,SizeY=0.3,SizeZ=0.6,
    Defense={MaxHealth=50}, Economy={ReclaimMassMax=0,ReclaimEnergyMax=0},
}
RegisterProjectileBlueprint {
    BlueprintId='/signals/chip_proj.bp', Display={UniformScale=1,MeshBlueprint='/units/debris_mesh'},
    ScriptModule='/lua/sim/Assembly.lua', ScriptClass='Tool',
    Defense={MaxHealth=1},
    Physics={
        InitialSpeed=5.5, InitialSpeedRange=6, Lifetime=20, DestroyOnWater=true,
        RotationalVelocity=360, RotationalVelocityRange=180,
        MinBounceCount=3, MaxBounceCount=10, BounceVelDamp=0.5,
        CollideEntity=true, CollideSurface=true, VelocityAlign=false, UseGravity=true,
    },
}

-- Ballistic state used by the reactor burst. Speeds are in units per second.
local function body(name,life,speed,align,spin,range)
    RegisterProjectileBlueprint {
        BlueprintId='/signals/'..name..'_proj.bp',
        ScriptModule='/lua/sim/Assembly.lua',ScriptClass='Tool',
        Defense={MaxHealth=1},
        Physics={
            InitialSpeed=speed,Lifetime=life,VelocityAlign=align,
            RotationalVelocity=spin,RotationalVelocityRange=range,
            UseGravity=false, CollideEntity=false, CollideSurface=false,
        },
    }
end
body('core',100,0,false)
body('slug',45,0,false)
body('vent',20,0,false)
body('pulse',30,10,true,0,0.5)
body('front',30,10,true,0,0.5)
body('curl',33,0,true,-60,50)
body('jet',30,2,true)
body('drift',125,0,false)

local function facility(id, factory, mass, energy, x, y, z)
    local size=factory and 5 or 1
    local skirt=factory and 8 or 2
    local offset=(size-skirt)*0.5
    RegisterUnitBlueprint {
        BlueprintId=id, ScriptModule='/lua/sim/Facility.lua',ScriptClass='Facility',
        Categories={'TECH1','STRUCTURE','LAND',factory and 'FACTORY' or 'MASSEXTRACTION'},
        StrategicIconName=factory and 'kiln_works' or 'kiln_mill',
        Display=factory and {IconFadeInZoom=70,UniformScale=1,BuildAttachBone='Deck',
            MeshBlueprint=id=='ueb0101' and '/units/works_mesh' or '/units/hangar_mesh'} or {IconFadeInZoom=60,UniformScale=1,MeshBlueprint='/units/mill_mesh'},
        Defense={MaxHealth=factory and 4800 or 600},
        Economy={BuildCostMass=mass,BuildCostEnergy=energy,BuildTime=factory and 300 or 60,
            InitialRallyZ=factory and 5 or nil,BuildableCategory=id=='ueb0101' and {"TECH1 ENGINEER","KILN RAIDER","GROUNDCOMBAT"}
                or factory and {"TECH1 ENGINEER","KILN RAIDER"} or nil,StorageMass=factory and 80 or 0,BuildRate=factory and 20 or 10,ProductionPerSecondMass=not factory and 2 or 0,
            MaintenanceConsumptionPerSecondEnergy=not factory and 2 or 0},
        SizeX=x,SizeY=y,SizeZ=z,Footprint={SizeX=size,SizeZ=size},
        Physics={MotionType='RULEUMT_None',SkirtSizeX=skirt,SkirtSizeZ=skirt,
            SkirtOffsetX=offset,SkirtOffsetZ=offset,FlattenSkirt=true,
            -- The ground plant has east and west ramps. The hangar
            -- has a west exit and a second one towards increasing Z.
            RaisedPlatforms=id=='ueb0102' and {
                -1.6,-2,0.18,2,-2,0.18,-1.6,1.6,0.18,2,1.6,0.18,
                -2,1.6,0.18,2,1.6,0.18,-2,1.75,0,2,1.75,0,
                -1.75,-2,0,-1.6,-2,0.18,-1.75,1.6,0,-1.6,1.6,0.18,
            } or id=='ueb0101' and {
                -1.1,-1.6,0.5, 1.1,-1.6,0.5, -1.1,1.9,0.5, 1.1,1.9,0.5,
                -2,-1.6,0,-1.1,-1.6,0.5,-2,1.9,0,-1.1,1.9,0.5,
                1.1,-1.6,0.5,2,-1.6,0,1.1,1.9,0.5,2,1.9,0,
            } or nil,
            BuildRestriction=not factory and 'RULEUBR_OnMassDeposit' or nil,
            BuildOnLayerCaps={LAYER_Land=true,LAYER_Seabed=not factory}},
    }
end
facility('ueb1103',false,36,360,0.75,1.4,0.75)
facility('ueb0101',true,240,2100,4.2,0.6,4.4)
facility('ueb0102',true,210,2400,3.5,0.75,3.5)

for _,name in ipairs({'forge','courier','hangar','works','tower','dynamo','mill','cell','silo','ranger','bastion','pulse','debris','kite','rook','anvil','cairn'}) do
    RegisterMeshBlueprint {
        BlueprintId='/units/'..name..'_mesh',
        LODs={{MeshName='/units/'..name..'_lod0.scm', ShaderName='Unit', LODCutoff=600,
            AlbedoName='/units/plating_albedo.dds', SpecularName='/units/plating_specteam.dds',
            NormalsName='/units/plating_normalsts.dds'}},
    }
end

-- Original ground vehicles and a static twin-barrel gun for Cinder Basin.
for _,mobile in ipairs({true,false}) do
    local size=mobile and 1 or 2
    RegisterUnitBlueprint {
        BlueprintId=mobile and 'kiln_lancer' or 'kiln_guard',
        Description=mobile and 'Lancer' or 'Bastion',
        ScriptModule='/lua/sim/Vehicle.lua',ScriptClass='Vehicle',
        StrategicIconName=mobile and 'kiln_ranger' or 'kiln_tower',
        Categories={'KILN','LAND','TECH1','DIRECTFIRE',mobile and 'MOBILE' or 'STRUCTURE',mobile and 'RAIDER' or 'DEFENSE'},
        Defense={MaxHealth=mobile and 420 or 1500},
        Intel={VisionRadius=mobile and 34 or 39},
        Display={IconFadeInZoom=55,UniformScale=1, MeshBlueprint=mobile and '/units/ranger_mesh' or '/units/bastion_mesh'},
        Economy={BuildTime=mobile and 180 or 150,BuildCostMass=mobile and 80 or 120,BuildCostEnergy=mobile and 520 or 900},
        SizeX=size, SizeZ=size, SizeY=mobile and .82 or 1.5, CollisionOffsetY=0,
        Footprint={SizeX=size,SizeZ=size},
        General={CommandCaps={RULEUCC_Move=mobile,RULEUCC_Stop=true,RULEUCC_Attack=true,RULEUCC_Patrol=mobile}},
        Physics=mobile and {MotionType='RULEUMT_Land',MaxSpeed=6.5,MaxAcceleration=5,MaxBrake=8,TurnRate=155,MaxSteerForce=18}
            or {MotionType='RULEUMT_None',SkirtSizeX=2,SkirtSizeZ=2,FlattenSkirt=true,BuildOnLayerCaps={LAYER_Land=true}},
        Weapon={{Label='Lance',Turreted=true,UseFiringSolutionInsteadOfAimBone=true,
            ProjectileId='/signals/bolt_proj.bp',MuzzleVelocity=35,FiringTolerance=4,
            TargetCheckInterval=.3,Damage=mobile and 58 or 116,MaxRadius=mobile and 20 or 29,
            RateOfFire=1.5,TargetRestrictOnlyAllow='LAND,NAVAL,STRUCTURE',
            FireTargetLayerCapsTable={Land='Land|Seabed|Water'}}},
    }
end
doscript('/lua/Ground.lua')
if Nomads then doscript('/lua/NomadUnits.lua') end
