local front=import('/lua/sim/Front.lua')
function OnPopulate() front.Prepare() end
function OnStart() front.Start() end
