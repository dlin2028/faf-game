# Launch and live input

I wrote `launch.lua`, `tools/build.py`, and `tools/seat.cpp` for `faf-game/spec/arena.md`. Each seat accepts one local datagram per move. The payload uses Python `struct` format `=Iff` for the native runner ID, X, and Z.

The following paths are relative to the separate `scfa-re` checkout.

| Files consulted | Interface used |
| --- | --- |
| `src/headless/LiveLockstep.cpp`, `src/headless/LiveLockstep.h` | Match globals, seat ownership, frame callbacks, command ID allocation, order timing, and link lifetime |
| `src/moho/net/LaunchInfoBuilder.cpp` | Slot assignment, string owner IDs, scenario configuration, and command sources |
| `src/moho/sim/ISTIDriver.h`, `src/moho/sim/SimDriver.cpp`, `src/moho/command/SSTICommandIssueData.h` | Move payload, replacement flag, and issue beat |
| `src/headless/HeadlessMain.cpp`, `src/headless/ReplayRunner.cpp`, `src/headless/ReplayRunner.h`, `src/headless/BotObservation.cpp` | Launch flags, callback order, output buffering, observations, and replay diagnostics |
| `docs/NETWORK_COMPARISON.md` | Live peer launch and pacing |
| `build/local-live/CMakeCache.txt`, `build/local-live/compile_commands.json`, `build/local-live/build.ninja`, `build/local-live/CMakeFiles/rules.ninja` | CMake build format, compiler flags, object order, and library arguments |

The build includes the local live driver at compile time. It links the seat adapter in place of that one object. It writes the private executable under `.local` and leaves the engine checkout unchanged.

For local tests I used the new Switchyard data under `.audit/simulation/bin`, `.audit/simulation/lua`, and `.audit/simulation/maps`. The test runs, scratch Python scripts, data copies, and executable stay outside the source distribution.
