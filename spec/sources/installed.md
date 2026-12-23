# Installed custom profile

The profile worker wrote `tools/installed.py`, `adapter/headless.lua`, and `adapter/categories.lua` for Switchyard 1.
The generator stages the original map, game rules, runner, and language-only session setup.
The installed archives supply the simulation, global initialization, and standard hooks.
The shared `adapter/headless.lua` forwards prefetch requests except the unsupported Direct3D texture group.
Only Switchyard adds `adapter/categories.lua` to the generated `globalInit.lua` hook.
That adapter gives absent categories in installed AI templates an empty set of runners.
The installed commander skirmish uses the texture fix alone and keeps its own categories.
This profile tests custom rules. It makes no claim about the installed unit catalog or AI.

## Interface sources

* `faf-game/spec/arena.md`, `profiles.md`, `independence.md`, `launch.lua`, and `packaging.md` define the game, launch, scope, and packaging.
* `scfa-re/src/moho/misc/StartupHelpers.cpp` defines data path and hook registration.
* `scfa-re/src/moho/serialization/CPrefetchSet.cpp` defines the Lua prefetch methods and unknown resource error.
* `scfa-re/src/moho/sim/CWldSessionLoaderImpl.cpp`, `scfa-re/src/moho/app/StartupClientHelpers.cpp`, and `scfa-re/src/headless/SessionLoad.cpp` distinguish UI preferences, session language, and simulation startup.
* `scfa-re/docs/SWITCHES.md`, `scfa-re/src/headless/HeadlessMain.cpp`, `scfa-re/src/headless/LiveLockstep.cpp`, `scfa-re/src/headless/LiveLockstep.h`, and `scfa-re/src/headless/ReplayRunner.cpp` describe live launch, schedule, tracing, and replay options.
* The Switchyard files in `lua/`, `maps/switchyard/`, and `bin/SupComDataPath.lua` establish the staging paths. The generator lists the exact shared files in `OVERLAY`.

## Checks

I tested the local installation only through headless with `/notelemetry`.
The first probes exposed missing UI preferences and unsupported texture prefetch.
With the installed simulation, the map also needs an empty `Scenario.Props` table.
Two connected peers each issued two native scheduled orders and reached a draw at tick 1500.
All 1,502 native digests matched. Each replay reproduced its live digests and per-seat state.
The headless disk trace showed the installed simulation and the standalone simulation on their respective peers.
Neither standalone run accessed a game archive. Both peers read the original runner mesh.
Changing only the installed peer's starting X coordinate produced a native mismatch at tick 1.
After splitting the hook, I compared the generated file with the one used in the mixed game. The bytes matched.

## Installed skirmish startup

The profile worker wrote `adapter/populate.lua` for the installed skirmish in `faf-game/spec/skirmish.md`.
The coordinator supplied the scenario utility import path and callback contract.
I checked only the API names in `scfa-re/src/editor/doc/EdNewMap.cpp`.
`OnPopulate` calls `InitializeArmies` once. `OnStart` does no additional setup.
The installed simulation supplies the army setup and starting positions.
The coordinator runs the live and replay checks for this separate profile.
