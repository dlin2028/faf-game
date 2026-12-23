# Native session adapters

I extended `faf-game/tools/build.py`, retained `faf-game/tools/seat.cpp` unchanged and wrote `tools/startup.cpp`, `tools/prefetch.cpp`, `tests/native_session.py` and `spec/native-session.md`. The build replaces three objects only in its own private link. Each translation unit includes the corresponding source file from a local scfa-re checkout at compile time.

The paths below are relative to `scfa-re/src`.

| Interface sources | What they establish |
| --- | --- |
| `headless/HeadlessMain.cpp`, `headless/ReplayRunner.cpp`, `headless/ReplayRunner.h` | Shared startup for live and replay, preference loading after VFS setup, and native session data retention |
| `moho/misc/StartupHelpers.h`, `moho/misc/StartupHelpers.cpp`, `moho/misc/FileWaitHandleSet.h`, `moho/misc/FileWaitHandleSet.cpp` | Argument parsing, directory mounting, existing path checks and locked preference lookup |
| `moho/app/StartupClientHelpers.cpp`, `moho/lua/CScrLuaBinder.h`, `moho/lua/CScrLuaInitForm.h`, `moho/lua/CScrLuaInitForm.cpp`, `moho/lua/CScrLuaObjectFactory.h`, `moho/lua/CScrLuaObjectFactory.cpp`, `lua/LuaObject.h`, `lua/luaplus/include/lua.h` | User bindings, Lua stack access and transfer of preference values between Lua states |
| `moho/sim/CWldSessionLoaderImpl.cpp`, `moho/sim/CWldSessionLoaderImpl.h`, `moho/sim/RRuleGameRules.cpp` | Native export of active mods, blueprints and categories to the session |
| `moho/sim/UserLuaUi.cpp`, `moho/sim/UserLuaSession.cpp`, `moho/sim/SimLuaGetters.cpp`, `moho/sim/Sim.h` | Voice directory lookup, language selection without an audio manager and separate user and simulation bindings |
| `moho/serialization/CPrefetchSet.cpp`, `moho/serialization/CPrefetchSet.h`, `moho/serialization/PrefetchHandleBase.cpp`, `moho/serialization/PrefetchHandleBase.h`, `lua/LuaTableIterator.h`, `scfa/core/reflection/Reflection.h` | Resource group iteration and native loader lookup |
| `moho/render/d3d/CD3DTextureResourceFactory.cpp`, `moho/render/textures/SBatchTextureDataFactory.cpp` | Names of renderer-only texture groups |

Build inputs include `scfa-re/build/local-live/compile_commands.json`, `scfa-re/build/local-live/build.ninja` and the built objects and libraries. The standalone test used `faf-game/spec/launch.lua`, `faf-game/bin/SupComDataPath.lua`, `faf-game/lua` and `faf-game/maps/switchyard`. I consulted `faf-game/spec/peers.md`, `faf-game/spec/verification.md`, `faf-game/tools/installed.py` and `faf-game/adapter/headless.lua` for existing project behavior. I used a separate session fixture for tests. The fixture, logs and executable remain private.

`faf-game/spec/highplain.md` defines the new single-map integration. `faf-game/spec/packaging.md`, `faf-game/tests/test_data.py` and `faf-game/tests/compare_opening.py` describe the package checks and how the project exercises a native launch.
