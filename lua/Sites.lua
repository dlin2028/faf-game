-- Structures referenced by third-party scenario groups. Values describe
-- health, reclaim costs and the collision volume measured at zero heading.
Sites = {}
local function site(id, hp, mass, energy, x, y, z, role)
    Sites[id] = {hp=hp, mass=mass, energy=energy, x=x, y=y, z=z, role=role}
end

for _,family in ipairs({'ue','ur','ua'}) do
    site(family..'b5101',4000,2,10,1,0.4,1,'barrier')
end
site('uel0104',200,28,140,0.5,0.4,0.7,'scout')
site('uec0001',264,158,0,0.45,0.4,0.9,'rover')
site('urc0001',264,158,0,0.45,0.4,0.9,'rover')
site('uec1101',1700,200,0,2.5,2.5,2.5)
site('uec1201',1350,5,50,1.5,2.25,2.25)
site('uec1301',1400,5,50,3,2,3)
site('uec1401',2000,100,0,4,1.5,4,'hub')
site('uec1501',1650,5,50,2.25,1.5,2.25)

site('urc1101',1000,5,50,2.3,1.7,2.3)
site('urc1201',1000,125,0,2.9,3.3,1.8)
site('urc1301',1000,5,50,2,3.5,2)
site('urc1401',1000,5,50,3.75,2.75,3.75,'hub')
site('urc1501',1000,250,0,2.5,0.8,2.5)

site('uac1101',1000,5,50,2.6,0.5,2.3)
site('uac1201',1000,5,50,2,0.5,2)
site('uac1301',1000,300,0,3,2,1.75)
site('uac1401',1000,150,0,3.5,1,3.5,'hub')
site('uac1501',1000,5,50,1.75,0.6,2)

site('ueb0303',40000,3150,23400,4,2,10,'dock')
site('uab0303',37500,3150,23400,4,2,10,'dock')
site('urb0303',34000,3150,23400,4,2,10,'dock')
site('ueb1201',2160,1200,12000,2.2,0.9,2.2,'station')
Sites.ueb1201.power=500
Sites.ueb1201.skirt=6
Sites.ueb5101.scrapHP=800

-- Power and storage modules already registered by the unit loader can also
-- be placed in a scenario. They use their normal production scripts.
site('ueb1106',1600,200,1500,0.7,0.95,0.7,'existing')
site('ueb1101',600,75,750,0.6,0.85,0.6,'existing')
site('urb1101',600,75,750,0.6,1.25,0.4,'supply')
site('urb1104',360,100,4000,0.7,0.55,0.7,'supply')
site('urb1105',500,250,1200,0.85,1,0.7,'supply')
site('uab1101',600,75,750,0.75,0.5,0.75,'supply')
Sites.urb1101.power=20
Sites.uab1101.power=20
Sites.uab1101.skirt=2
Sites.urb1104.income=1
Sites.urb1105.reserve=5000
Sites.urb1101.dy=-0.25
Sites.urb1101.dz=0.05
Sites.urb1105.dz=0.1

-- The two sentry types use a common aiming policy here. Their firing
-- kinetics still need independent comparisons against active opposition.
site('ueb2101',1300,250,2000,0.6,0.8,0.6,'sentry')
site('urb2101',1300,250,2000,0.7,0.8,0.7,'sentry')
site('uab2101',1300,250,2000,0.5,0.75,0.5,'sentry')
site('ueb2104',1200,200,2000,0.6,1.35,0.6,'flak')
site('urb2104',1200,200,2000,0.7,1.4,0.7,'flak')
site('uab2104',1200,200,2000,0.5,1.2,0.5,'flak')
Sites.ueb2104.dy=-0.6
Sites.urb2104.dy=-0.55
Sites.uab2104.dy=-0.45

site('ueb2204',3700,560,5600,0.5,1.2,0.5,'heavyFlak')
site('uab2204',3500,560,5600,0.8,1.2,0.8,'heavyFlak')
site('urb2204',3400,560,5600,0.4,1.5,0.6,'heavyFlak')
site('ueb2301',2250,540,3600,0.6,1.1,0.6,'cannon')
site('ueb2303',3600,2520,18000,1,1.7,1,'artillery')
Sites.ueb2204.dy=-0.55
Sites.uab2204.dy=-0.4
Sites.urb2204.dy=-0.55
Sites.urb2204.dz=-0.2
Sites.ueb2301.dy=-0.25
Sites.ueb2303.dy=-0.25

-- Long-range sensors, factories and the power plants at map outposts.
site('uab0304',10000,3000,30000,5,1.5,5,'station')
site('ueb0302',22000,3150,105000,3.5,0.75,3.5,'factory')
site('ueb1301',9720,3240,57600,3,2.5,3,'station')
site('urb1301',9720,3240,57600,4,3,4,'station')
Sites.ueb1301.power=2500
Sites.ueb0302.storage=320
Sites.urb1301.power=2500
Sites.urb1301.dy=-0.25

local function sensor(id,hp,mass,energy,x,y,z,sight,range,load)
    site(id,hp,mass,energy,x,y,z,'radar')
    local cfg=Sites[id]
    cfg.dy,cfg.sight,cfg.radar,cfg.load=-0.25,sight,range,load
end
sensor('uab3101',10,80,720,0.5,1.35,0.5,20,115,20)
sensor('ueb3101',10,80,720,0.6,1.25,0.3,20,115,20)
Sites.uab3101.skirt=2
Sites.ueb3101.skirt=2
sensor('ueb3201',50,180,3600,0.3,2,0.3,25,200,250)
sensor('urb3104',100,2400,30000,0.5,4,0.5,30,600,2000)

site('ueb4202',250,600,6000,1.5,2.5,1.5,'shield')
site('urb4202',500,160,2000,2,5,2,'shield')
Sites.ueb4202.field={hp=9000,radius=13,offset=-1.75,load=200}
Sites.urb4202.field={hp=4000,radius=9,offset=-0.5,load=100}
Sites.ueb4202.dy=-0.25
Sites.urb4202.dy=-0.25

site('ueb2108',1500,800,4000,0.75,0.75,0.75,'interceptor')
site('ueb2205',6400,1080,9000,1.5,2.2,1.5,'heavyFlak')
site('urb2301',2000,480,3400,0.5,1.8,0.7,'cannon')
site('urb2304',10500,800,8000,0.6,2,0.3,'cannon')
Sites.ueb2205.dy=-1
Sites.ueb2205.floating=true
Sites.urb2301.dy=-0.25
Sites.urb2304.dy=-0.75
Sites.urb2301.sight=28
Sites.urb2304.sight=28

local function armament(role)
    if role=='interceptor' then
        return {{Label='Screen',ProjectileId='/signals/screen_proj.bp',
            CountedProjectile=true, MaxProjectileStorage=8,
            TargetRestrictOnlyAllow='PROJECTILE',
            FireTargetLayerCapsTable={Land='Air'}}}
    end
    local ground=role=='sentry' or role=='scout' or role=='cannon' or role=='artillery'
    if not ground and role~='flak' and role~='heavyFlak' then return end
    local layers=ground and 'Land|Seabed|Water' or 'Air'
    local cannon=role=='cannon' or role=='artillery'
    return {{
        Label='Guard', ProjectileId='/signals/bolt_proj.bp', Damage=cannon and 210 or 50,
        MaxRadius=cannon and 42 or ground and 26 or 32, RateOfFire=cannon and 1 or 10/3, MuzzleVelocity=35,
        TargetCheckInterval=0.3, UseFiringSolutionInsteadOfAimBone=true,
        TargetRestrictOnlyAllow=ground and 'LAND,NAVAL' or 'AIR',
        FireTargetLayerCapsTable={Land=layers,Seabed=layers},
    }}
end

for _,cfg in pairs(Sites) do
    local r=cfg.role
    if not cfg.floating and r~='rover' and r~='scout' and r~='barrier' and r~='sentry' and r~='flak' and r~='dock' then
        cfg.pad=(r=='hub' and 4) or ((not r or r=='station') and 3) or 1
    end
end

for id,margin in pairs({uab0304=5,ueb0302=4,ueb1301=4,urb1301=4,ueb4202=3,urb4202=3}) do
    Sites[id].pad=margin
end

function RegisterSites()
    local names = {}
    for name,cfg in pairs(Sites) do
        if cfg.role~='existing' then table.insert(names,name) end
    end
    table.sort(names)
    for _,name in ipairs(names) do
        local cfg = Sites[name]
        local rover=cfg.role=='rover' or cfg.role=='scout'
        local scout=cfg.role=='scout'
        local naval=cfg.role=='dock' or cfg.floating
        RegisterUnitBlueprint {
            Display=name=='urc1401' and {UniformScale=1, MeshBlueprint='/units/tower_mesh'} or nil,
            BlueprintId=name, ScriptModule='/lua/sim/Site.lua', ScriptClass='Site',
            Categories={rover and 'MOBILE' or 'STRUCTURE',naval and 'NAVAL' or 'LAND', 'RECLAIMABLE'},
            Defense={MaxHealth=cfg.hp},
            Footprint=cfg.skirt and {SizeX=cfg.skirt-1,SizeZ=cfg.skirt-1} or nil,
            Economy={BuildCostMass=cfg.mass,BuildCostEnergy=cfg.energy,ProductionPerSecondEnergy=cfg.power or 0,
                     StorageMass=cfg.storage or 0, BuildRate=cfg.role=='interceptor' and 1 or nil,
                     ProductionPerSecondMass=cfg.income or 0,StorageEnergy=cfg.reserve or 0},
            Intel={VisionRadius=cfg.sight or 20,RadarRadius=cfg.radar}, Weapon=armament(cfg.role),
            SizeX=cfg.x,SizeY=cfg.y,SizeZ=cfg.z,CollisionOffsetY=cfg.role=='dock' and -1 or cfg.dy,CollisionOffsetZ=cfg.dz,
            General={CapCost=cfg.role=='barrier' and 0 or 1},
            Physics=rover and {
                MotionType='RULEUMT_Land',MaxSpeed=scout and 2.8 or 2.5,
                MaxAcceleration=scout and 2.8 or 1.2,MaxBrake=2.8,TurnRate=120,
            } or {MotionType='RULEUMT_None',SkirtSizeX=cfg.skirt,SkirtSizeZ=cfg.skirt,SkirtOffsetX=cfg.skirt and -0.5,SkirtOffsetZ=cfg.skirt and -0.5,
                  BuildOnLayerCaps=naval and {LAYER_Water=true} or {LAYER_Land=true}},
        }
    end
end
