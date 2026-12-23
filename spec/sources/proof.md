# Switchyard match verification

I wrote `tools/proof.py` and `tests/test_proof.py` from `faf-game/spec/arena.md` and the interfaces below. The verifier uses Python's standard library. It runs the configured headless executable twice and reads the resulting text files. The test executable and its synthetic records are original fixtures.

The following paths are relative to `scfa-re/`.

| Interface source | Contract |
| --- | --- |
| `src/headless/HeadlessMain.cpp`, `src/headless/ReplayRunner.cpp` | Replay arguments, digest output, game-over summary, verdicts, mismatch reporting, and the default recorded period of 50. |
| `src/headless/LiveLockstep.cpp`, `src/netlink/Link.cpp` | Player identity, command source, order and link CSV fields, counters, and connected state. |
| `src/headless/BotObservation.cpp` | Observation header, sampling, owner IDs, move fields, coordinate rounding, and stream terminator. |
| `src/moho/sim/SimTick.cpp`, `src/moho/sim/SimLuaGetters.cpp`, `src/moho/sim/SimLuaFunctions.cpp` | Tick and beat counters, rule end, game-over packet, and checksum cadence. |
| `src/scfa/core/algorithms/MD5.cpp` | Native digest text format only. |
| `docs/SWITCHES.md`, `src/moho/sim/SimSave.cpp`, `src/moho/sim/CWldSessionCommands.cpp` | Console options and Lua error diagnostics. |

I checked the formats against these new Switchyard captures.

- `.audit/simulation/run-9nxwce2l/{0,1}/{output,log.sclog,obs,link,orders}`
- `.audit/network/run-3l1sc_bb/{0,1}/{out,log.sclog,obs,digests,orders}`
- A private copy of `faf-game/.local/runs/yard-f31a29hi` with `faf-game/.local/yard-headless` and `faf-game/bin/SupComDataPath.lua`.
- A private copy of `faf-game/.local/runs/yard-z_74pkkg` with the same engine. The engine used the west and east init paths recorded in `run.json`.

The verifier compares all logged score rows. It checks legal per-tick gains, the first valid finish, and the winner. It uses native replays to confirm the exact scores because the observed coordinates round to tenths.
