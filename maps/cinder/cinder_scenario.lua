version = 3
ScenarioInfo = {
    name = 'Cinder Basin', description = 'Eliminate the opposing Forge. After 12 minutes the side with more surviving Forges, then more armor, wins.',
    type = 'skirmish', starts = true, size = {256, 256}, map_version = 1,
    map = '/maps/copper_basin/copper_basin.scmap',
    save = '/maps/cinder/cinder_save.lua',
    script = '/maps/cinder/cinder_script.lua',
    norushradius = 32,
    Configurations = {standard = {
        teams = {{name = 'FFA', armies = {'ARMY_1','ARMY_2'}}},
        customprops = {}
    }}
}
