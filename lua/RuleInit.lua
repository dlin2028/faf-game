doscript('/lua/commanders.lua')
SpecFootprints {
    { Name='Shore', SizeX=1, SizeZ=1, Caps=3, MaxSlope=0.75, MaxWaterDepth=25, Flags=0 }
}
for _, c in Commanders do
    RegisterUnitBlueprint {
        BlueprintId=c.id, Source='/lua/commanders.lua',
        Categories={'ALLUNITS','LAND','MOBILE','COMMAND','SELECTABLE','ENGINEER','VISIBLETORECON'},
        Defense={MaxHealth=c.hull, Health=c.hull, RegenRate=c.regen},
        Economy={StorageMass=650, StorageEnergy=4000, BuildRate=10,
                 ProductionPerSecondMass=1, ProductionPerSecondEnergy=20},
        Intel={VisionRadius=26, OmniRadius=26, WaterVisionRadius=26},
        StrategicIconName='icon_commander_generic',
        General={UnitName='Marshal', Category='Command',
            CommandCaps={RULEUCC_Move=true, RULEUCC_Stop=true}},
        Footprint={SizeX=1, SizeZ=1},
        SizeX=1, SizeY=c.height, SizeZ=0.7,
        Physics={MotionType='RULEUMT_Amphibious', MaxSpeedReverse=0, MaxSpeed=1.7, MaxAcceleration=1.7,
                 MaxSteerForce=12, TurnRate=90, TurnRadius=10, StandUpright=true,
                 LayerChangeOffsetHeight=-0.95, DragCoefficient=0.2},
    }
end

-- The arrival beacon is a physical entity, including in a headless match.
RegisterProjectileBlueprint {
    BlueprintId=Arrival, Source=Arrival, Display={MeshBlueprint="/lua/arrival_mesh"},
    Physics={RotationalVelocity=50, Lifetime=32, MaxSpeed=1, StayUpright=true,
             VelocityAlign=false, CollideEntity=false, CollideSurface=false,
             UseGravity=false, DestroyOnWater=false, InitialSpeed=0, PositionY=3,
             DirectionX=0, DirectionY=0, DirectionZ=0,
             DirectionXRange=0, DirectionYRange=0, DirectionZRange=0,
             InitialSpeedRange=0, RotationalVelocityRange=0, Acceleration=0, AccelerationRange=0, TurnRate=0},
}
