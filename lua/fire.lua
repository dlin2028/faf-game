local beam = {
    '/projectiles/laserbotterran01/laserbotterran01_proj.bp',
    '/projectiles/adfquantumdisruptor01/adfquantumdisruptor01_proj.bp',
}
function battery(i)
    if not beam[i] then return {} end
    RegisterProjectileBlueprint {
        Display={MeshBlueprint='/lua/marker_mesh'}, Source=beam[i], BlueprintId=beam[i],
        Physics={InitialSpeed=i==1 and 17 or 28, DestroyOnWater=true, UseGravity=true, VelocityAlign=true, Lifetime=2.5},
    }
    return {{
        Label='Pulse', Damage=100, DamageType='Normal', MaxRadius=22, MuzzleVelocity=35,
        TargetCheckInterval=.5, TargetPriorities={'MOBILE','STRUCTURE DEFENSE','ALLUNITS'}, BallisticArc='RULEUBA_LowArc',
        RateOfFire=1, FiringTolerance=2, ProjectileId=beam[i], AboveWaterTargetsOnly=true,
        UseFiringSolutionInsteadOfAimBone=true, Turreted=true, TurretBoneYaw='Torso', TurretBonePitch=i==1 and 'Right_Arm_Barrel' or 'Right_Turret',
        TurretBoneMuzzle=i==1 and 'Right_Arm_Muzzle' or 'Right_Turret_Muzzle',
        TurretYawRange=180, TurretYawSpeed=90, TurretPitchRange=90, TurretPitchSpeed=90,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed'}, ProjectileLifetimeUsesMultiplier=2,
    }}
end

-- Fast recon hulls have a light gun and a wider search envelope than
-- the commander. The hover chassis can point the emitter directly.
function scoutBattery(faction)
    local land=faction==1
    local round=land and '/projectiles/tdfmachinegun01/tdfmachinegun01_proj.bp'
                     or '/projectiles/adflaserlight02/adflaserlight02_proj.bp'
    RegisterProjectileBlueprint {
        Display={MeshBlueprint='/lua/marker_mesh'}, Source=round, BlueprintId=round,
        Physics={InitialSpeed=land and 22 or 14, DestroyOnWater=true, UseGravity=true,
                 VelocityAlign=land, Lifetime=land and 0 or 1.5},
    }
    return {{
        Label='Pulse', Damage=land and 4 or 2, DamageType='Normal',
        MaxRadius=25, TrackingRadius=1.15, MuzzleVelocity=25, RateOfFire=.5,
        TargetCheckInterval=1, TargetPriorities={'MOBILE','STRUCTURE DEFENSE','ALLUNITS'}, BallisticArc='RULEUBA_LowArc',
        FiringTolerance=2, ProjectileId=round, AboveWaterTargetsOnly=true,
        Turreted=true, TurretBoneYaw='Turret', TurretBonePitch=land and 'Turret_Barrel' or 'Turret',
        TurretBoneMuzzle='Turret_Muzzle', TurretPitch=land and 10 or 0, TurretYawRange=180,
        TurretYawSpeed=360, TurretPitchRange=land and 20 or 180, TurretPitchSpeed=85,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed',Water='Land|Water|Seabed'},
        ProjectileLifetimeUsesMultiplier=1.15,
    }}
end

function tankBattery(faction)
    local land=faction==1
    local round=land and '/projectiles/tdfgauss01/tdfgauss01_proj.bp'
                     or '/projectiles/adfdisruptor01/adfdisruptor01_proj.bp'
    RegisterProjectileBlueprint {
        Display={MeshBlueprint='/lua/marker_mesh'}, Source=round, BlueprintId=round,
        Physics={InitialSpeed=land and 12 or 22, DestroyOnWater=not land, UseGravity=true,
                 VelocityAlign=true, TurnRate=land and 360 or 0, Lifetime=land and 15 or 1.5},
    }
    return {{
        Label='Pulse', Damage=land and 24 or 40, DamageType='Normal',
        MaxRadius=land and 18 or 26, TrackingRadius=1.15, MuzzleVelocity=land and 25 or 30,
        RateOfFire=land and 1 or .66, TargetCheckInterval=land and .5 or .75,
        TargetPriorities={'TECH1 MOBILE','STRUCTURE DEFENSE','ALLUNITS'}, BallisticArc='RULEUBA_LowArc',
        FiringTolerance=2, ProjectileId=round, AboveWaterTargetsOnly=true,
        Turreted=true, TurretBoneYaw='Turret', TurretBonePitch='Turret_Barrel',
        TurretBoneMuzzle=land and 'Turret_Muzzle' or 'Turret_Barrel', TurretYawRange=land and 180 or 10,
        RackRecoilDistance=land and -2 or 0, MuzzleChargeDelay=land and 0 or .5,
        SlavedToBody=not land, SlavedToBodyArcRange=5,
        TurretYawSpeed=land and 100 or 60, TurretPitchRange=land and 45 or 20, TurretPitchSpeed=60,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed',Water='Land|Water|Seabed'},
        ProjectileLifetimeUsesMultiplier=1.15,
    }}
end

function towerBattery(uef)
    local round=uef and '/projectiles/tdfplasma01/tdfplasma01_proj.bp'
                    or '/projectiles/adfgraviton01/adfgraviton01_proj.bp'
    RegisterProjectileBlueprint {
        Display={MeshBlueprint='/lua/marker_mesh'}, Source=round, BlueprintId=round,
        Physics={InitialSpeed=22, DestroyOnWater=true, UseGravity=true,
                 VelocityAlign=not uef, Lifetime=uef and 0 or 1.5},
    }
    return {{
        Label='Pulse', Damage=50, DamageType='Normal',
        MaxRadius=26, ReTargetOnMiss=true, TrackingRadius=1.15, MuzzleVelocity=35, RateOfFire=3,
        TargetCheckInterval=uef and .25 or .3, TargetPriorities={'MOBILE','STRUCTURE DEFENSE','ALLUNITS'},
        BallisticArc='RULEUBA_LowArc', FiringTolerance=2, ProjectileId=round,
        AboveWaterTargetsOnly=true, Turreted=true, TurretBoneYaw=uef and 'Swivel' or 'mount',
        TurretBonePitch='Gun', TurretBoneMuzzle='Port', TurretYawRange=180,
        TurretYawSpeed=90, TurretPitchRange=60, TurretPitchSpeed=uef and 60 or 90,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed',Water='Land|Water|Seabed'},
        ProjectileLifetimeUsesMultiplier=1.15,
    }}
end
