version = 3
ScenarioInfo = {
    name = 'Basin', description = 'A rolling valley between two ridges.',
    type = 'skirmish', size = {128, 128}, starts = true, preview = '',
    save = '/maps/basin/basin_save.lua', script = '/maps/basin/basin_script.lua',
    map = '/maps/basin/basin.scmap',
    Configurations = { standard = { teams = {
        {name='FFA', armies={'ARMY_1', 'ARMY_2', 'ARMY_3', 'ARMY_4'}},
    }, customprops={} } },
}
