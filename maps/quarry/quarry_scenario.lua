version = 3
ScenarioInfo = {
    name = 'Quarry', description = 'First team to control sixteen operational extractors wins.',
    type = 'skirmish', size = {256, 256}, starts = true, preview = '',
    save = '/maps/delta/delta_save.lua', script = '/maps/quarry/quarry_script.lua',
    map = '/maps/delta/delta.scmap',
    Configurations = { standard = { teams = {
        {name='FFA', armies={'ARMY_1','ARMY_2','ARMY_3','ARMY_4','ARMY_5','ARMY_6','ARMY_7','ARMY_8','ARMY_9','ARMY_10','ARMY_11','ARMY_12','ARMY_13','ARMY_14','ARMY_15','ARMY_16'}},
    }, customprops={} } },
}
