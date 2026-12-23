-- Tier one construction specifications for the two supported factions.
local hulls = {
    {hp=4800, land={4.2,.6,4.4}, air={3.5,.75,3.5}},
    {hp=4400, land={3.6,1,3.6}, air={3,.7,3}},
}

function registerIndustry(faction)
    local hull = hulls[faction]
    if not hull then return end
    RegisterUnitBlueprint {
        BlueprintId=Commanders[faction].extractor, Source='/lua/factories.lua',
        Categories={'ALLUNITS','STRUCTURE','TECH1','SELECTABLE','VISIBLETORECON',
                    'MASSEXTRACTION','MASSPRODUCTION','INDUSTRY'..faction},
        Defense={ArmorType='Building', MaxHealth=600, Health=600},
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
    for _, domain in ipairs({'land','air'}) do
        local air = domain == 'air'
        local size = hull[domain]
        RegisterUnitBlueprint {
            BlueprintId=Commanders[faction][domain], Source='/lua/factories.lua',
            Categories={'ALLUNITS','STRUCTURE','FACTORY','TECH1','SELECTABLE',
                'VISIBLETORECON',air and 'AIR' or 'LAND','INDUSTRY'..faction},
            Defense={ArmorType='Building', MaxHealth=hull.hp,Health=hull.hp},
            Economy={BuildCostEnergy=air and 2400 or 2100, BuildCostMass=air and 210 or 240,
                     BuildTime=300, BuildRate=20, BuildableCategory={air and 'AIR MOBILE TECH1' or 'LAND MOBILE TECH1'}},
            General={UnitName=air and 'Hangar' or 'Foundry',Category='Factory'},
            Intel={VisionRadius=20},
            SizeX=size[1], SizeY=size[2], SizeZ=size[3],
            StrategicIconName=air and 'icon_factory1_air' or 'icon_factory1_land',
            Footprint={SizeX=5,SizeZ=5},
            Physics={MotionType='RULEUMT_None', BuildOnLayerCaps={LAYER_Land=true}, FlattenSkirt=true,
                    SkirtOffsetX=-1.5, SkirtOffsetZ=-1.5, SkirtSizeX=8, SkirtSizeZ=8},
        }
    end
end
