-- Resource behaviour for prop IDs used by external maps. No meshes,
-- textures or map files are needed to register these simulation objects.
-- Quantities are observable through GetReclaimCosts on a worker.
-- Collision boxes from GetCollisionExtents in an unrotated test scene.
-- Width, height, depth and horizontal offset from the prop origin.
local boxes = {}
local function shape(region, stems, bounds)
    local shapes = boxes[region] or {}
    boxes[region] = shapes
    for _,stem in ipairs(stems) do shapes[stem] = bounds end
end

shape('common',{'lavasteam01','lavasteam02','lavasteam03','lavasteam04','marker01','underwaterbubbles01','watersurfacemist01'},{1,1,1})

shape('desert',{'emitters/desertblowingsand01','emitters/desertblowingsand02'},{1,1,1})
shape('desert',{'rocks/des_boulder01'},{3,3,3})
shape('desert',{'rocks/des_boulder02','rocks/des_boulder03'},{0.5,0.25,0.5})
shape('desert',{'rocks/des_boulder04'},{0.6,0.25,0.6})
shape('desert',{'rocks/des_boulder05'},{0.25,0.25,0.25})
shape('desert',{'rocks/des_boulder06'},{0.75,0.75,0.75})
shape('desert',{'trees/cactus01_s1','trees/cactus01_s2','trees/cactus01_s3','trees/manzanita01_s1','trees/manzanita01_s2','trees/manzanita01_s3'},{0.1,0.25,0.1})
shape('desert',{'trees/groups/cactus01_group1'},{0.8,0.25,1.2,0,0.1})
shape('desert',{'trees/groups/cactus01_group2'},{0.7,0.25,1,0.1,0.2})
shape('desert',{'trees/groups/manzanita01_group1'},{1.1,0.25,3.25,0,-0.4})
shape('desert',{'trees/groups/manzanita01_group2'},{1.45,0.25,3.3,0,0.2})

shape('evergreen',{'logs/log01','logs/log02'},{0.5,0.25,0.25})
shape('evergreen',{'rocks/fieldstone01'},{3,0.5,4})
shape('evergreen',{'rocks/fieldstone02'},{3.5,1.25,5})
shape('evergreen',{'rocks/fieldstone03'},{4.5,2,5})
shape('evergreen',{'rocks/fieldstone04'},{3,1.25,3})
shape('evergreen',{'rocks/rock01'},{1,0.25,1})
shape('evergreen',{'rocks/rock02'},{1,0.5,1})
shape('evergreen',{'rocks/rock03'},{0.75,0.25,0.25})
shape('evergreen',{'rocks/rock04','rocks/rock05','rocks/rockpile01'},{0.25,0.25,0.25})
shape('evergreen',{'rocks/rockpile02'},{0.75,0.25,1})
shape('evergreen',{'rocks/searock01'},{2,2.25,3})
shape('evergreen',{'rocks/searock02'},{8,5,12})
shape('evergreen',{'trees/brch01_s1','trees/brch01_s2','trees/dc01_s1','trees/oak01_s2','trees/pine06_s2','trees/pine06_v1_s2'},{0.1,1.25,0.1})
shape('evergreen',{'trees/brch01_s3','trees/dc01_s3','trees/oak01_s1','trees/pine06','trees/pine06_s3','trees/pine06_v1','trees/pine06_v2','trees/pine06_v2_s2','trees/pine07','trees/pine07_s3'},{0.1,1,0.1})
shape('evergreen',{'trees/dc01_s2','trees/pine06_big','trees/pine06_big_s2','trees/pine06_big_s3','trees/pine06_big_v1','trees/pine06_big_v1_s2','trees/pine06_big_v1_s3','trees/pine07_s2'},{0.1,1.5,0.1})
shape('evergreen',{'trees/groups/brch01_group01'},{0.9,1.25,3.5,-0.05,-0.4})
shape('evergreen',{'trees/groups/brch01_group02'},{2,1.25,3,0.1,-0.6})
shape('evergreen',{'trees/groups/dc01_group1'},{7,1.25,7,0.75,-1.25})
shape('evergreen',{'trees/groups/dc01_group2'},{3.7,1.25,6,-0.8,-1})
shape('evergreen',{'trees/groups/oak01_group1'},{7.25,1.25,9.75,-0.1,-1})
shape('evergreen',{'trees/groups/oak01_group2'},{10.5,1.25,11.5,0.1,-0.5})
shape('evergreen',{'trees/groups/pine06_big_groupa'},{5.9,2,10.7,0.35,0.45})
shape('evergreen',{'trees/groups/pine06_big_groupb'},{7.2,2,10.9,0.7,0.5})
shape('evergreen',{'trees/groups/pine06_groupa'},{2.7,1.25,5.5,-0.05})
shape('evergreen',{'trees/groups/pine06_groupb'},{2,1.25,4,0.2})
shape('evergreen',{'trees/groups/pine07_groupa'},{3.5,1.2,6.1,-0.45,1.4})
shape('evergreen',{'trees/groups/pine07_groupb'},{2.8,1.4,3.1,-0.75,0.2})
shape('evergreen',{'trees/oak01_s3','trees/pine06_v1_s3','trees/pine06_v2_s3'},{0.1,0.75,0.1})

shape('geothermal',{'rocks/georock02','rocks/georock03'},{0.5,0.25,0.5})
shape('geothermal',{'rocks/georock07'},{4,0.25,3})
shape('geothermal',{'rocks/georockgroup01'},{3.5,0.5,3})
shape('geothermal',{'rocks/georockgroup02'},{2,0.75,2})
shape('geothermal',{'rocks/georockgroup03'},{5,0.25,5})
shape('geothermal',{'rocks/georockgroup04'},{7,0.25,5})

shape('lava',{'rocks/lav_rock01'},{0.5,0.25,1})
shape('lava',{'rocks/lav_rock02'},{0.75,0.5,1})
shape('lava',{'rocks/lav_rock03','rocks/lav_rock04','rocks/lav_rock05'},{0.25,0.25,0.25})
shape('lava',{'rocks/lavarock02'},{3,1,3.5})
shape('lava',{'rocks/searock01'},{2,2.5,3})
shape('lava',{'rocks/searock02'},{5,2.5,8})
shape('lava',{'trees/dead01_s1','trees/dead01_s2','trees/dead01_s3'},{0.1,1.25,0.1})
shape('lava',{'trees/groups/dead01_group1'},{1.7,1.25,5.25,0.25,-0.35})
shape('lava',{'trees/groups/dead01_group2'},{5,1.25,8,-0.5,0.1})

shape('redrocks',{'boulder01'},{2,0.75,3})
shape('redrocks',{'boulder02','boulder03','pod03','rock_sm01','rock_sm02','rock_sm03','rock_sm04','rock_sm05','rock_sm06','rock_sm07'},{0.25,0.25,0.25})
shape('redrocks',{'boulder04','boulder05'},{0.5,0.25,0.5})
shape('redrocks',{'boulder06','pod01'},{0.5,0.5,0.5})
shape('redrocks',{'pod02'},{0.3,0.25,0.3})
shape('redrocks',{'rock03'},{2,2.5,5})
shape('redrocks',{'searock01'},{2,2.5,3})
shape('redrocks',{'searock02'},{5,2.5,8})
shape('redrocks',{'thetabridge01'},{0,0,0})
shape('redrocks',{'trees/carotenoid01_s1'},{0.1,0.75,0.1})
shape('redrocks',{'trees/carotenoid01_s2'},{0.1,1.75,0.1})
shape('redrocks',{'trees/carotenoid01_s3'},{0.1,0.25,0.1})
shape('redrocks',{'trees/groups/carotenoid01_group1'},{4,1.75,3.5,-0.05,-0.4})
shape('redrocks',{'trees/groups/carotenoid01_group2'},{5,1.75,5,-0.05,-0.4})
shape('redrocks',{'trees/groups/redtree01_group1','trees/groups/redtree01_group2'},{3.5,1.5,3.5,-0.05,-0.4})
shape('redrocks',{'trees/redtree01_s1'},{0.1,1,0.1})
shape('redrocks',{'trees/redtree01_s2'},{0.1,1.5,0.1})
shape('redrocks',{'trees/redtree01_s3'},{0.1,0.5,0.1})

shape('tropical',{'rocks/rock01'},{4,3,3})
shape('tropical',{'rocks/rock03'},{0.5,0.5,1})
shape('tropical',{'rocks/rockpile01'},{0.25,0.25,0.25})
shape('tropical',{'rocks/rockpile02'},{0.3,0.25,0.3})
shape('tropical',{'rocks/searock02'},{5,3,9})
shape('tropical',{'trees/ficus01_s1','trees/ficus01_s2','trees/ficus02_s1','trees/ficus02_s2','trees/palm01_s1','trees/palm01_s2','trees/palm01_s3','trees/palm01_s4','trees/palm01_s5','trees/palm02_s1','trees/palm02_s2','trees/palm02_s3','trees/palm02_s4','trees/palm02_s5'},{0.1,1,0.1})
shape('tropical',{'trees/ficus01_s3','trees/ficus02_s3'},{0.1,0.5,0.1})
shape('tropical',{'trees/groups/ficus01_group1'},{5,1,5.1,0,-0.65})
shape('tropical',{'trees/groups/ficus01_group2'},{2.75,1,9.5,-0.3,-1.1})
shape('tropical',{'trees/groups/ficus01_group3'},{6,1,6,0.4,-1})
shape('tropical',{'trees/groups/ficus02_group1'},{5.2,1,8.1,1.6,-0.35})
shape('tropical',{'trees/groups/ficus02_group2'},{3.5,1,12.75,0,-0.9})
shape('tropical',{'trees/groups/ficus02_group3'},{6,1,5.5,0,-1})
shape('tropical',{'trees/groups/palm01_group1'},{2.9,1,5.5,0.5,0.65})
shape('tropical',{'trees/groups/palm01_group2'},{2.35,1,5,0,0.7})
shape('tropical',{'trees/groups/palm01_group3','trees/groups/palm02_group3'},{2,1,2,0.5})
shape('tropical',{'trees/groups/palm01_group4'},{2.6,1,2.8,-0.1,-0.5})
shape('tropical',{'trees/groups/palm02_group1'},{2.9,1,5.2,0.5,0.75})
shape('tropical',{'trees/groups/palm02_group2'},{2,1,5,0.1,0.7})
shape('tropical',{'trees/groups/palm02_group4'},{2.5,1,2.75,0,-0.5})

shape('tundra',{'iceberg01'},{5,1.5,6})
shape('tundra',{'iceberg02','iceberg03'},{1.5,0.25,1.5})
shape('tundra',{'iceberg04'},{0.75,0.25,0.75})
shape('tundra',{'iceberg05','rocks/ice_crystal_01'},{1,1,1})
shape('tundra',{'iceberg06'},{4,0.5,6})
shape('tundra',{'icerock01'},{3,2.25,3})
shape('tundra',{'icerock02'},{7,2.5,10})
shape('tundra',{'icerocksm01','icerocksm02','icerocksm04','rocks/tund_rock04','rocks/tund_rock05'},{0.25,0.25,0.25})
shape('tundra',{'icerocksm03'},{0.5,0.25,0.5})
shape('tundra',{'rocks/tund_rock02'},{0.5,0.25,0.25})
shape('tundra',{'rocks/tund_rock03'},{0.5,0.25,1})
shape('tundra',{'trees/groups/tund_pine01_group1'},{3.5,1,3,-0.45,1.4})
shape('tundra',{'trees/groups/tund_pine01_group2'},{3,1,3,-0.45,1.4})
shape('tundra',{'trees/tund_pine01_s1','trees/tund_pine01_s2','trees/tund_pine01_s3'},{0.1,1,0.1})

local function region(name)
    local root = '/env/'..name..'/props/'
    local function add(stem, mass, energy, class)
        local box = assert(boxes[name][stem], 'Missing collision bounds for '..stem)
        RegisterPropBlueprint {
            SizeX=box[1], SizeY=box[2], SizeZ=box[3],
            CollisionOffsetX=box[4] or 0, CollisionOffsetZ=box[5] or 0,
            BlueprintId=root..stem..'_prop.bp',
            Categories=(mass+energy>0) and {'RECLAIMABLE'} or {},
            ScriptClass=class or 'Prop',
            Defense={MaxHealth=50},
            Economy={ReclaimMassMax=mass, ReclaimEnergyMax=energy},
        }
    end
    local function series(prefix, values, kind)
        for i,weight in ipairs(values) do
            if weight then
                local path = prefix..i
                if kind=='flora' then
                    add('trees/'..path, weight, weight*10, 'Tree')
                elseif kind=='grove' then
                    add('trees/groups/'..path, weight, weight*10, 'TreeGroup')
                elseif kind=='fuel' then
                    local class
                    if string.find(prefix,'^trees/groups/') then
                        class='TreeGroup'
                    elseif string.find(prefix,'^trees/') then
                        class='Tree'
                    end
                    add(path,0,weight,class)
                else
                    add(path,weight,0)
                end
            end
        end
    end
    return add,series
end

local add,series = region('common')
series('lavasteam0',{0,0,0,0})
for _,key in ipairs({'marker01','underwaterbubbles01','watersurfacemist01'}) do
    add(key,0,0)
end
for _,resource in ipairs({'mass','hydrocarbon'}) do
    RegisterPropBlueprint {
        BlueprintId='/env/common/props/'..resource..'deposit01_prop.bp',
        SizeX=0.1, SizeY=0.1, SizeZ=0.1, Defense={MaxHealth=50},
        Economy={ReclaimMassMax=0, ReclaimEnergyMax=0},
    }
end

add,series = region('evergreen')
series('logs/log0',{5,2.5},'fuel')
series('rocks/rock0',{10,10,5,5,5})
series('rocks/fieldstone0',{112.5,137.5,175,112.5})
series('rocks/rockpile0',{2.5,5})
series('rocks/searock0',{75,300})
series('brch01_s',{0.5,0.5,0.5},'flora')
series('dc01_s',{1.5,1.5,1},'flora')
series('oak01_s',{1.5,1.5,1.5},'flora')
series('brch01_group0',{4,4},'grove')
series('dc01_group',{8,8},'grove')
series('oak01_group',{8,8},'grove')
for name,size in pairs({
    pine06=1, pine06_s2=1, pine06_s3=1,
    pine06_v1=1, pine06_v1_s2=1, pine06_v1_s3=0.5,
    pine06_v2=1, pine06_v2_s2=1, pine06_v2_s3=0.5,
    pine06_big=1.5, pine06_big_s2=1.5, pine06_big_s3=1.5,
    pine06_big_v1=1.5, pine06_big_v1_s2=1.5, pine06_big_v1_s3=1,
    pine07=0.5, pine07_s2=1, pine07_s3=0.5,
}) do
    add('trees/'..name,size,10*size,'Tree')
end
for name,size in pairs({
    pine06_groupa=4, pine06_groupb=4, pine07_groupa=4,
    pine07_groupb=2, pine06_big_groupa=8, pine06_big_groupb=8,
}) do
    add('trees/groups/'..name,size,10*size,'TreeGroup')
end

add,series = region('desert')
series('emitters/desertblowingsand0',{0,0})
series('rocks/des_boulder0',{75,5,2.5,5,5,37.5})
series('trees/cactus01_s',{1,1,1},'fuel')
series('trees/manzanita01_s',{2.5,2.5,2.5},'fuel')
for _,name in ipairs({'cactus01','manzanita01'}) do
    series('trees/groups/'..name..'_group',{7.5,7.5},'fuel')
end

add,series = region('geothermal')
series('rocks/georock0',{false,10,10,false,false,false,10})
series('rocks/georockgroup0',{175,175,175,175})

add,series = region('lava')
series('rocks/lav_rock0',{10,10,2.5,2.5,2.5})
add('rocks/lavarock02',75,0)
series('rocks/searock0',{75,150})
series('dead01_s',{0.5,0.5,0.5},'flora')
series('dead01_group',{4,4},'grove')

add,series = region('redrocks')
series('boulder0',{75,2.5,2.5,10,10,10})
series('searock0',{75,150})
series('rock_sm0',{1,1,1,1,1,1,1})
add('rock03',75,0)
add('thetabridge01',150,0)
add('pod01',1,10)
add('pod02',0.5,5)
add('pod03',0,2.5)
series('carotenoid01_s',{0.5,1.5},'flora')
add('trees/carotenoid01_s3',0,2.5,'Tree')
series('carotenoid01_group',{6,6},'grove')
series('redtree01_s',{1,1.5,0.5},'flora')
series('redtree01_group',{6,2},'grove')

add,series = region('tropical')
series('rocks/rock0',{75,false,10})
series('rocks/rockpile0',{1,2.5})
add('rocks/searock02',150,0)
series('ficus01_s',{1,1,1},'flora')
series('ficus02_s',{0.5,1,0.5},'flora')
for i=1,2 do
    series('palm0'..i..'_s',{0.5,0.5,0.5,0.5,0.5},'flora')
    series('palm0'..i..'_group',{4,4,4,4},'grove')
    series('ficus0'..i..'_group',{8,8,8},'grove')
end

add,series = region('tundra')
series('iceberg0',{75,37.5,37.5,10,10,75})
series('icerock0',{75,150})
series('icerocksm0',{2.5,2.5,2.5,2.5})
add('rocks/ice_crystal_01',5,0)
series('rocks/tund_rock0',{false,2.5,10,2.5,2.5})
series('tund_pine01_s',{1,1,0.5},'flora')
series('tund_pine01_group',{8,8},'grove')
