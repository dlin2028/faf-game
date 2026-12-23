version = 3
ScenarioInfo = {
    name = 'First Blood', description = 'The first team to lose a completed mobile unit loses. Simultaneous losses draw.',
    type = 'skirmish', size = {128, 128}, starts = true, preview = '',
    save = '/maps/front/front_save.lua', script = '/maps/firstblood/firstblood_script.lua',
    map = '/maps/basin/basin.scmap',
    Configurations = { standard = { teams = {
        {name='FFA', armies={'ARMY_1', 'ARMY_2', 'ARMY_3', 'ARMY_4', 'ARMY_5', 'ARMY_6', 'ARMY_7', 'ARMY_8', 'ARMY_9', 'ARMY_10', 'ARMY_11', 'ARMY_12', 'ARMY_13', 'ARMY_14', 'ARMY_15', 'ARMY_16'}},
    }, customprops={} } },
}
