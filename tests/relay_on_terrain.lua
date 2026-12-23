-- Test adapter. The supplied map sets up its own terrain and resource sites.
-- Spawn the two couriers and run the same rules used on Copper Basin.
local race = import('/maps/copper_relay/copper_relay_script.lua')
race.OnPopulate()
race.OnStart()
