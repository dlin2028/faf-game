# Commander skirmish

The following paths are relative to the workspace root.

- `.audit/boundary.md` and `.audit/skirmish/brief.md` define the scope. `faf-game/spec/skirmish.md`, `faf-game/spec/arena.md`, and `faf-game/spec/launch.lua` define the fixtures, control limits, command ownership, and evidence.
- `faf-game/tools/{play.py,lan.py,proof.py,installed.py,build.py,seat.cpp}` and `faf-game/tests/test_proof.py` show the new project's loopback portal, native launch, socket, recording, mount, and build interfaces.
- `faf-game/lua/SessionInit.lua` and `faf-game/adapter/{headless.lua,populate.lua}` supply the new language preference, texture adapter, and optional East startup.
- `scfa-re/src/headless/{LiveLockstep.h,LiveLockstep.cpp,HeadlessMain.cpp,ReplayRunner.cpp}` and `scfa-re/src/moho/net/LaunchInfoBuilder.cpp` establish live options, source ownership, seat callbacks, and command arguments. The private build uses `scfa-re/build/local-live/{compile_commands.json,build.ninja}`.
- `.audit/march/try-08aedbnd/{0,1}/{engine.log,obs}`, `.audit/march/try-08aedbnd/0/{out,orders,ticks,replay/out}`, and `.audit/march/try-z8sf0ans/{0,1}/{out,orders}` establish observation, order, and terminal packet formats. Only the native engine loaded the installation.

I wrote `tools/skirmish.py`, `tests/test_skirmish.py`, and `web/skirmish.{html,css,js}`. I adapted the new Switchyard `tools/seat.cpp` to accept wider coordinates only for an explicit skirmish launch. The private scratch checkout, local builds, profiles, traces, and recordings stay outside the project.
