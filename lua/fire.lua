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
        TargetCheckInterval=.5, TargetPriorities={'ALLUNITS'}, BallisticArc='RULEUBA_LowArc',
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
        TargetCheckInterval=1, TargetPriorities={'ALLUNITS'}, BallisticArc='RULEUBA_LowArc',
        FiringTolerance=2, ProjectileId=round, AboveWaterTargetsOnly=true,
        Turreted=true, TurretBoneYaw='Turret', TurretBonePitch=land and 'Turret_Barrel' or 'Turret',
        TurretBoneMuzzle='Turret_Muzzle', TurretPitch=land and 10 or 0, TurretYawRange=180,
        TurretYawSpeed=360, TurretPitchRange=land and 20 or 180, TurretPitchSpeed=85,
        FireTargetLayerCapsTable={Land='Land|Water|Seabed',Water='Land|Water|Seabed'},
        ProjectileLifetimeUsesMultiplier=1.15,
    }}
end
