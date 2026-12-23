version = 3
ScenarioInfo = {
    name = 'Rally Front', description = 'Each team deploys eight commanders with a 20-second hold fire order.',
    type = 'skirmish', size = {128, 128}, starts = true, preview = '',
    save = '/maps/front/front_save.lua', script = '/maps/rally/rally_script.lua',
    map = '/maps/basin/basin.scmap',
    Configurations = { standard = { teams = {
        {name='FFA', armies={'ARMY_1', 'ARMY_2', 'ARMY_3', 'ARMY_4', 'ARMY_5', 'ARMY_6', 'ARMY_7', 'ARMY_8', 'ARMY_9', 'ARMY_10', 'ARMY_11', 'ARMY_12', 'ARMY_13', 'ARMY_14', 'ARMY_15', 'ARMY_16'}},
    }, customprops={} } },
}
