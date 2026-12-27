version = 3
ScenarioInfo = {
    name = 'Relay Alert',
    description = 'Two bases face each other across open ground. Spare deposits lie north and south of the crossing.',
    preview = '',
    map_version = 1,
    type = 'skirmish',
    starts = true,
    size = { 256, 256 },
    map = '/maps/relay_alert.v0001/relay_alert.scmap',
    save = '/maps/relay_alert.v0001/relay_alert_save.lua',
    script = '/maps/relay_alert.v0001/relay_alert_script.lua',
    reclaim = { 0, 0 },
    norushradius = 36,
    Configurations = {
        standard = {
            teams = { { name = 'FFA', armies = { 'ARMY_1', 'ARMY_2' } } },
            customprops = {},
        },
    },
}
