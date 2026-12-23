version=3
local roster={}
for i=1,16 do roster[i]='ARMY_'..i end
ScenarioInfo={
    name='Caldera', description='Eight fronts on a 4096-square battlefield. Both sides have autonomous command.',
    type='skirmish', starts=true, size={4096,4096}, map_version=1,
    map='/maps/caldera/caldera.scmap',
    save='/maps/cinder/cinder_save.lua',
    script='/maps/cinder/cinder_script.lua',
    norushradius=64,
    Configurations={standard={teams={{name='FFA',armies=roster}},customprops={}}}
}
