# P01 · Explicit local skirmish roster

The [desktop contract](../../direct.md) documents two paths. The
ordinary map command lets the supplied companion fill the open seats.
An explicit desktop roster requires a separate call to the native
single-player launcher. Confirm the route before wiring it to a picker.
Keep the map command as a separate choice.

## Launch feasibility

Use the private sim-9 installation with no installed game, account,
peer, public service or additional game archive mounted. Mount only a
new local test module and the independent scenario data. From the user
state start a single new game using the public
`LaunchSinglePlayerSession` contract in
`src/moho/misc/SessionStartup.cpp`. Use the `LUA` user console command
at startup, without the map or host option. Try an ordinary, deferred
user event if front-end setup interferes. Do not modify the engine,
a scenario script, external package, admission or security setting.
The module supplies only the launcher payload. The native simulation
receives standard options and remains responsible for the game.

First test Relay Plain with West in ARMY_1 as human, faction 2 and
team 2, and a single easy AI in ARMY_2, faction 4 and team 3.
Request seed 173 and the T01 option defaults. Require a real controllable
game, visible desktop, requested seed, map, both armies and team data in
the intact recording, and a successful bounded stop. Check the log,
gear needed by that route and that only one game launched. Follow with
a roster different from direct launch, including a closed or omitted
seat where there is capacity and an alternative setting. Retain failures
and prove actual AI activity before offering the feature.

## Limits

This is local skirmish only. No mods, cheats, network, or lobby hooks.
Never send arbitrary user text to the console or evaluate external
scripts. Map identifiers must belong to the installed set. Validate
all typed choices against the same catalog used in headless trials.
The launch command is fixed and all caller choices are data. Record
what the engine actually accepted. Do not infer gameplay behavior for
an untested option from its appearance in a header.
