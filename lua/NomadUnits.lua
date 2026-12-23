-- Native definitions for the local Nomads v115 integration test.
-- They use the faction's supplied models and original bone names.
RegisterMeshBlueprint{BlueprintId='/units/dart_mesh',LODs={{
    MeshName='/units/dart_lod0.scm',ShaderName='Unit',LODCutoff=500,
    AlbedoName='/units/plating_albedo.dds',SpecularName='/units/plating_specteam.dds',
    NormalsName='/units/plating_normalsts.dds'}}}
local orbital='/signals/strike_proj.bp'
local round='/signals/kinetic_proj.bp'
local charge='/signals/charge_proj.bp'
local script='/lua/sim/Ordnance.lua'
local function projectile(id,class,size,physics,cost)
    RegisterProjectileBlueprint{
        BlueprintId=id,ScriptModule=script,ScriptClass=class,
        Categories={'NOMADS','PROJECTILE',cost and 'TACTICAL' or 'DIRECTFIRE'},
        Display={UniformScale=size,MeshBlueprint=cost and '/units/dart_mesh' or '/units/pulse_mesh'},
        Physics=physics,Economy=cost,
    }
end
projectile(round,'Round',1,{Lifetime=20,LeadTarget=false,TurnRate=360,UseGravity=true,
    VelocityAlign=true,CollideEntity=true,CollideSurface=true})
projectile(charge,'Charge',2.1,{Lifetime=20,UseGravity=true,TrackTarget=true,TurnRate=360,
    VelocityAlign=true,CollideEntity=true,CollideSurface=true})
local flight={Acceleration=5,MaxSpeed=65,MaxZigZag=3,ZigZagFrequency=1,DestroyOnWater=true,
    UseGravity=false,TrackTarget=true,TrackTargetGround=true,TurnRate=300,
    VelocityAlign=true,CollideEntity=true,CollideSurface=true}
projectile('/signals/heavy_proj.bp','Missile',1,flight,
    {BuildCostEnergy=100000,BuildCostMass=2000,BuildTime=2000})
projectile(orbital,'Missile',1,flight,
    {BuildCostEnergy=3600,BuildCostMass=250,BuildTime=450})
local function overcharge(auto)
    return {Label=auto and 'AutoOverCharge' or 'OverCharge',Damage=15000,DamageRadius=2.5,
        EnergyRequired=7500,MinRadius=1,MaxRadius=22,MuzzleVelocity=50,ProjectileId=charge,
        OverChargeWeapon=not auto,ProjectileLifetimeUsesMultiplier=1.15,Turreted=true,TargetCheckInterval=.1,
        FiringTolerance=2,UseFiringSolutionInsteadOfAimBone=true,RateOfFire=10/(auto and 50 or 33),
        TargetRestrictDisallow='UNTARGETABLE',TargetRestrictOnlyAllow='LAND,NAVAL,STRUCTURE'}
end
local function launcher(heavy)
    return {Label=heavy and 'OrbitalMissileLauncherHeavy' or 'OrbitalMissileLauncher',
        Damage=2000,DamageRadius=6,MaxRadius=99999,RateOfFire=10/25,ManualFire=true,
        MuzzleVelocity=22,ProjectileId=orbital,MuzzleSalvoSize=heavy and 8 or 2,
        TargetRestrictDisallow='UNTARGETABLE',ProjectileLifetimeUsesMultiplier=1.75,
        Turreted=false,SlavedToBody=true,AboveWaterTargetsOnly=true,LeadTarget=true,
        AlwaysRecheckTarget=true,TargetCheckInterval=2,FiringTolerance=360}
end
local function register(id,role,scale,health,mass,energy,time,width,height,depth,sight,rate)
    local mesh='/units/'..id..'/'..id..'_mesh'
    RegisterMeshBlueprint{BlueprintId=mesh,LODs={{ShaderName='Unit',LODCutoff=620}}}
    local factory=role=='FACTORY'
    local cmd=role=='COMMAND'
    local engineer=role=='ENGINEER'
    local raider=role=='RAIDER'
    local defense=role=='DEFENSE'
    local pump=role=='MASSEXTRACTION'
    local power=role=='ENERGYPRODUCTION'
    local storage=role=='ENERGYSTORAGE'
    local mobile=cmd or engineer or raider
    local categories={'NOMADS','LAND','TECH1',role,mobile and 'MOBILE' or 'STRUCTURE'}
    if cmd then table.insert(categories,'ENGINEER') end
    if cmd or engineer then table.insert(categories,'CONSTRUCTION') end
    local eco={NaturalProducer=cmd,BuildCostMass=mass,BuildCostEnergy=energy,BuildTime=time,BuildRate=rate,
        ProductionPerSecondMass=cmd and 1 or pump and 2 or 0,
        ProductionPerSecondEnergy=(cmd or power) and 20 or 0,
        MaintenanceConsumptionPerSecondEnergy=pump and 2 or nil,
        StorageMass=cmd and 650 or factory and 80 or engineer and 10 or 0,
        StorageEnergy=cmd and 3900 or storage and 10000 or nil}
    if factory then eco.BuildableCategory={'NOMADS ENGINEER TECH1','NOMADS RAIDER TECH1'}
    elseif cmd or engineer then
        eco.BuildableCategory={'NOMADS STRUCTURE TECH1'}
        eco.MaxBuildDistance=cmd and 10 or 5
    end
    local footprint=factory and 5 or 1
    local skirt=factory and 8 or defense and 1 or 2
    local motion
    if cmd then
        motion={MotionType='RULEUMT_Amphibious',MaxSpeed=1.7,MaxAcceleration=1.7,
            MaxSteerForce=12,TurnRate=90,TurnRadius=10,StandUpright=true}
    elseif engineer then
        motion={MotionType='RULEUMT_Hover',MaxSpeed=1.9,MaxAcceleration=3.8,MaxBrake=3.8,
            MaxSteerForce=15,TurnRate=120,TurnFacingRate=50,TurnRadius=0,BackUpDistance=4,MaxSpeedReverse=1.5,
            Elevation=.2,RotateOnSpot=true}
    elseif raider then
        motion={MotionType='RULEUMT_Land',MaxSpeed=3.6,MaxAcceleration=3.6,MaxBrake=3.6,
            MaxSteerForce=10,TurnRate=85,TurnRadius=0,Elevation=.2}
    end
    local arms
    if cmd or defense or raider then
        table.insert(categories,'DIRECTFIRE')
        arms={{Label='MainGun',Turreted=true,UseFiringSolutionInsteadOfAimBone=true,FiringTolerance=2,
            TargetRestrictDisallow='UNTARGETABLE',MinRadius=cmd and 1 or 0,
            ProjectileId=cmd and round or '/signals/bolt_proj.bp',
            ProjectileLifetime=cmd and 20 or nil,BallisticArc=cmd and 'RULEUBA_LowArc' or nil,
            MuzzleVelocity=raider and 28 or 35,TargetCheckInterval=cmd and .5 or defense and .2 or 1,
            Damage=cmd and 100 or defense and 33 or 40,MaxRadius=cmd and 22 or defense and 26 or 18,
            RateOfFire=cmd and 1 or defense and 5 or 10/15,TargetRestrictOnlyAllow='LAND,NAVAL,STRUCTURE',
            FireTargetLayerCapsTable={Land='Land|Seabed|Water'}}}
        if cmd then
            arms[2]=overcharge(false)
            arms[3]=overcharge(true)
            arms[4]={Label='DeathWeapon',Damage=0,MaxRadius=1,RateOfFire=1,FireOnDeath=true,
                ManualFire=true,NukeInnerRingDamage=2000,NukeInnerRingRadius=30,
                NukeOuterRingDamage=500,NukeOuterRingRadius=40}
            arms[5]={Label='TargetFinder',Damage=450,DamageRadius=3,MaxRadius=200,RateOfFire=.5,
                MuzzleVelocity=22,ProjectileId=orbital,ManualFire=true,CountedProjectile=true,
                MaxProjectileStorage=1,TargetRestrictDisallow='UNTARGETABLE',
                Turreted=false,AboveWaterTargetsOnly=true,FiringTolerance=360,FiringRandomness=.7}
        end
    end
    local icon=cmd and 'forge' or factory and 'works' or power and 'dynamo' or pump and 'mill' or
        defense and 'tower' or storage and 'cell' or engineer and 'courier' or 'ranger'
    RegisterUnitBlueprint{
        BlueprintId=id, ScriptModule='/lua/sim/Nomad.lua',ScriptClass=factory and 'Plant' or 'Unit',
        Categories=categories,StrategicIconName='kiln_'..icon,
        Defense={MaxHealth=health,RegenRate=cmd and 10 or 0,
            RapidRepairBonus=factory and 27 or power and 5 or pump and 4 or nil,
            RapidRepairCooldown=60},Economy=eco,
        Intel={VisionRadius=sight},
        AI={TargetBones=factory and {'INB0101'} or engineer and {'halter'}
            or cmd and {'head','torso','left_hip','right_hip'} or nil},
        Display={UniformScale=scale,MeshBlueprint=mesh,BuildAttachBone=factory and 'Attachpoint' or nil,IconFadeInZoom=65},
        SizeX=width,SizeY=height,SizeZ=depth,CollisionOffsetY=engineer and -.05 or 0,
        CollisionOffsetZ=factory and .2 or 0,Footprint={SizeX=footprint,SizeZ=footprint},
        General={CommandCaps={RULEUCC_Move=mobile,RULEUCC_Attack=arms~=nil,RULEUCC_Stop=true,
            RULEUCC_Patrol=mobile,RULEUCC_Overcharge=cmd,RULEUCC_Script=cmd}},
        Enhancements=cmd and {
            OrbitalBombardment={BuildCostMass=1500,BuildCostEnergy=50000,BuildTime=1400},
            OrbitalBombardmentHeavy={BuildCostMass=3200,BuildCostEnergy=150000,BuildTime=3000},
        } or nil,
        Physics=motion
            or {MotionType='RULEUMT_None',FlattenSkirt=true,SkirtSizeX=skirt,SkirtSizeZ=skirt,
                SkirtOffsetX=(footprint-skirt)/2,SkirtOffsetZ=(footprint-skirt)/2,BuildOnLayerCaps={LAYER_Land=true},
                BuildRestriction=pump and 'RULEUBR_OnMassDeposit' or nil},
        Weapon=arms,
    }
end
register('xnl0001','COMMAND',.16,10500,2000,5000000,6000000,1.2,2.3,.8,26,10)
register('xnl0105','ENGINEER',.25,130,52,260,260,.7,.5,.55,18,5)
register('xnl0201','RAIDER',.512,260,54,270,270,.65,.5,1.2,20)
register('xnb0101','FACTORY',1,2750,240,2100,300,5.25,1.75,6,20,20)
register('xnb1101','ENERGYPRODUCTION',1.5,500,75,750,125,.6,1.2,.6,10)
register('xnb1103','MASSEXTRACTION',.17,360,36,360,60,.9,1.4,.9,10,10)
register('xnb1105','ENERGYSTORAGE',.35,500,250,1200,200,1,1,1,0)
register('xnb2101','DEFENSE',.512,1300,250,2000,250,.6,1,.6,24)

local frigate='/units/xno0001/xno0001_mesh'
RegisterMeshBlueprint{BlueprintId=frigate,LODs={{ShaderName='Unit',LODCutoff=620}}}
RegisterUnitBlueprint{
    BlueprintId='xno0001',ScriptModule='/lua/sim/Nomad.lua',ScriptClass='Orbiter',
    Categories={'NOMADS','INSIGNIFICANTUNIT','UNTARGETABLE','NOFORMATION','EXCLUDEINDOMINATION','VISIBLETORECON'},
    Defense={MaxHealth=80000},Economy={},Intel={VisionRadius=0,RadarStealth=true},
    Weapon={launcher(false),launcher(true)},
    Display={UniformScale=.512,MeshBlueprint=frigate},SizeX=3,SizeY=3,SizeZ=3,
    Air={CanFly=true,BankFactor=0,BankForward=false,HoverOverAttack=false,
        KLift=1,KLiftDamping=10,KMove=.15,KMoveDamping=2,KTurn=1,KTurnDamping=2,
        LiftFactor=100,MaxAirspeed=30,MinAirspeed=5,StartTurnDistance=5},
    General={CommandCaps={RULEUCC_Move=true,RULEUCC_Stop=true,RULEUCC_Patrol=true}},
    Physics={MotionType='RULEUMT_Air',Elevation=100,MaxAcceleration=10,MaxSpeed=10,
        TurnRadius=100,BankingSlope=0,MinSpeedPercent=.85,RotateOnSpot=false,
        MaxSteerForce=10,TurnRate=20,BuildOnLayerCaps={LAYER_Orbit=true}},
}
