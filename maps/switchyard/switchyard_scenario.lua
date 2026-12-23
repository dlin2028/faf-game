ScenarioInfo = {
    name = 'Switchyard',
    description = 'Contest the three substations to collect 60 charges.',
    map_version = 1,
    type = 'skirmish',
    size = {128, 128},
    map = '/maps/switchyard/switchyard.scmap',
    save = '/maps/switchyard/switchyard_save.lua',
    script = '/maps/switchyard/switchyard_script.lua',
    Configurations = {
        standard = {
            teams = {
                {name = 'FFA', armies = {'ARMY_1', 'ARMY_2'}},
            },
            customprops = {},
        },
    },
}
