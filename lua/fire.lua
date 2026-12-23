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
