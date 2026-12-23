version = 3
ScenarioInfo = {
    name = 'Copper Relay', description = 'Send your courier closer to the relay at (128,128) to score each second.',
    type = 'skirmish', starts = true, size = {256, 256}, map_version = 1,
    map = '/maps/copper_basin/copper_basin.scmap',
    save = '/maps/copper_basin/copper_basin_save.lua',
    script = '/maps/copper_relay/copper_relay_script.lua',
    norushradius = 32,
    Configurations = {standard = {
        teams = {{name = 'FFA', armies = {'ARMY_1','ARMY_2'}}},
        customprops = {}
    }}
}
