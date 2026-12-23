# High Plain command integration

I extended the preceding private driver from `.audit/interop/native/tools/build.py`, `seat.cpp` and `startup.cpp`. The prefetch adapter is unchanged. I wrote `tools/highplain.h`, `tools/map_orders.cpp`, `tests/highplain_input.py` and `spec/highplain-input.md`. The private link now compiles a fourth local translation unit to select the map module for the reserved callback. No engine source is bundled.

The following paths are relative to `scfa-re/src`.

| Interfaces consulted | Contract |
| --- | --- |
| `headless/LiveLockstep.cpp`, `headless/LiveLockstep.h`, `headless/ReplayLuaState.h`, `headless/BotObservation.cpp` | Seat setup, live unit lists, Lua argument state and observed order records |
| `moho/command/ICommandSink.h`, `moho/sim/ISTIDriver.h`, `moho/sim/SimDriver.cpp`, `moho/sim/UserLuaUnits.cpp`, `moho/sim/WldSessionInfo.h` | Driver signatures, command marshalling and actual launch map |
| `moho/sim/Sim.cpp`, `moho/sim/Sim.h`, `moho/sim/SimEntities.inl`, `moho/sim/SimSetup.inl`, `moho/sim/SimPrivate.h`, `moho/sim/SimPrivate2.h` | Native callback import, selected-unit conversion, map identity and entity lookup |
| `moho/sim/SimCommands.cpp`, `moho/sim/SimChecksum.inl`, `moho/sim/SimLuaGetters.cpp`, `moho/entity/Entity.h`, `moho/entity/EntityLuaFunctions.cpp`, `moho/sim/CCommandLuaFunctionRegistrations.cpp` | Source permissions, one-based Lua source and army indexes, and test movement API |
| `moho/containers/BVSet.h`, `moho/containers/BVIntSet.h`, `moho/lua/CScrLuaObjectFactory.h`, `moho/lua/CScrLuaObjectFactory.cpp`, `lua/LuaObject.h`, `lua/LuaError.h` | Selection representation, Lua table fields, native module import and error reporting |

The test uses `faf-game/spec/highplain.md`, `faf-game/spec/launch.lua`, `faf-game/lua`, and the original standalone terrain and save description under `faf-game/maps/switchyard`. I checked `faf-game/maps/switchyard/switchyard_scenario.lua`, `switchyard_script.lua`, `faf-game/lua/simInit.lua`, `runner.lua` and `aibrain.lua` for the test scenario's launch contract. I also verified legacy input with `faf-game/bin/SupComDataPath.lua` and the earlier `.audit/interop/native/tests/native_session.py`. Build inputs remain in `scfa-re/build/local-live`.
