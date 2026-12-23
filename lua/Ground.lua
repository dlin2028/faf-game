-- Surface production. Separate vehicle prices, handling, turret slew and
-- firing cycle so a scout can outrun the units escorting a mortar.
local function add(spec)
    local speed=spec.speed
    local gun=spec.gun
    local shell=spec.splash~=nil
    local movement={
        MotionType='RULEUMT_Land', MaxSpeed=speed, MaxAcceleration=speed,
        MaxBrake=speed,TurnRate=spec.turn,MaxSteerForce=spec.force,
        BackUpDistance=spec.back,MaxSpeedReverse=spec.back and speed or 0,
        RotateOnSpot=spec.pivot or false,RotateOnSpotThreshold=spec.pivot and 0.1 or 0.5,TurnRadius=spec.curve,StandUpright=spec.upright or false,
    }
    local weapon={
        Label='Battery',TurretPitch=spec.zero,RackRecoilDistance=spec.recoil,
        ProjectileLifetimeUsesMultiplier=not shell and 1.15 or nil,
        ProjectileId=shell and '/signals/shell_proj.bp' or (spec.penetrator and '/signals/bolt_proj.bp' or '/signals/light_proj.bp'),
        Turreted=true,TurretYawSpeed=gun[1],TurretPitchSpeed=gun[2],TurretPitchRange=gun[3],
        UseFiringSolutionInsteadOfAimBone=spec.upright or false,
        TargetRestrictOnlyAllow='LAND,NAVAL,STRUCTURE',TargetCheckInterval=spec.check,
        MinRadius=shell and 5 or 0, MaxRadius=spec.range,
        Damage=spec.hit,DamageRadius=spec.splash or 0,
        MuzzleVelocity=spec.velocity or 25,MuzzleVelocityReduceDistance=shell and 28 or 0, RateOfFire=spec.rate,FiringTolerance=2,
        BallisticArc=shell and 'RULEUBA_HighArc' or 'RULEUBA_LowArc',
        FiringRandomness=shell and .5 or 0,
        FireTargetLayerCapsTable={Land='Land|Seabed|Water'},
    }
    local categories={'KILN','TECH1','LAND','MOBILE','GROUNDCOMBAT',spec.role}
    if spec.role=='SCOUT' then table.insert(categories,'DIRECTFIRE') end
    RegisterUnitBlueprint{
        BlueprintId=spec.id,Description=spec.title,Categories=categories,
        ScriptModule='/lua/sim/Vehicle.lua',ScriptClass='Ground',
        Display={IconFadeInZoom=55,UniformScale=spec.scale,MeshBlueprint='/units/'..spec.mesh..'_mesh'},
        StrategicIconName='kiln_'..spec.mesh,
        SizeX=spec.shape[1],SizeY=spec.shape[2],SizeZ=spec.shape[3],CollisionOffsetY=0,
        Footprint={SizeX=1,SizeZ=1},
        Defense={MaxHealth=spec.hp},Intel={VisionRadius=spec.sight,RadarRadius=spec.radar or 0},
        Economy={BuildCostMass=spec.price[1], BuildCostEnergy=spec.price[2],BuildTime=spec.price[3]},
        General={CommandCaps={RULEUCC_Stop=true,RULEUCC_Move=true,RULEUCC_Attack=true,
            RULEUCC_Patrol=true,RULEUCC_Guard=true}},
        Physics=movement,Weapon={weapon},
    }
end

add{id='uel0101',title='Kite',mesh='kite',scale=0.08,zero=10.0,role='SCOUT',
    hp=29,price={12,80,80},shape={.35,.4,.65},sight=24,radar=45,
    speed=4.5,turn=90,force=1000,curve=5,back=2,
    gun={360,85,20},hit=4,rate=.5,range=25,check=1}
add{id='uel0106',title='Rook',mesh='rook',scale=0.0625,zero=0.0,role='DIRECTFIRE',
    hp=75,price={35,140,140},shape={.6,.6,.6},sight=18,
    speed=4,turn=45,force=7,curve=1,upright=true,
    gun={180,180,120},hit=7,rate=3,range=14,check=.66}
add{id='uel0201',title='Anvil',mesh='anvil',scale=0.07,zero=0.0,recoil=-2,role='DIRECTFIRE',penetrator=true,
    hp=300,price={56,266,280},shape={.7,.5,.9},sight=20,
    speed=3.4,turn=90,force=10,curve=0,pivot=true,
    gun={100,60,45},hit=24,rate=1,range=18,check=.5}
add{id='uel0103',title='Cairn',mesh='cairn',scale=0.065,zero=45.0,recoil=-3,role='INDIRECTFIRE',
    hp=200,price={36,180,180},shape={.45,.4,.8},sight=18,
    speed=2.8,turn=90,force=10,curve=2,back=2,
    gun={70,70,90},hit=120,splash=1,rate=.1,range=30,check=1,velocity=14}

RegisterProjectileBlueprint {
    BlueprintId='/signals/shell_proj.bp', ScriptModule='/lua/sim/Vehicle.lua',ScriptClass='Shell',
    Display={UniformScale=1.4,MeshBlueprint='/units/pulse_mesh'},
    Defense={MaxHealth=1},
    Physics={InitialSpeed=14.6,InitialSpeedRange=3,InitialSpeedReduceDistance=30,LeadTarget=false,
             DetonateBelowHeight=3,TurnRate=360,VelocityAlign=true,DestroyOnWater=true},
}

RegisterProjectileBlueprint {
    BlueprintId='/signals/fragment_proj.bp', ScriptModule='/lua/sim/Vehicle.lua',ScriptClass='Fragment',
    Display={UniformScale=0.7,MeshBlueprint='/units/pulse_mesh'},
    Defense={MaxHealth=1},
    Physics={InitialSpeed=34,InitialSpeedReduceDistance=200,LeadTarget=false,VelocityAlign=true,DestroyOnWater=true},
}
