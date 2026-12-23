# Controller provenance

I wrote `tools/play.py` and `tests/test_play.py` for Switchyard. These sources supplied interface facts.

- `faf-game/spec/arena.md` defines the game, seats, orders, observations, and proof.
- `.audit/network/launch.lua` assigns the fixed slots and UIDs.
- `scfa-re/docs/SWITCHES.md`, `scfa-re/tools/netcompare/README.md` and `scfa-re/src/headless/HeadlessMain.cpp` describe the command line, timers and capture options.
- `scfa-re/src/headless/LiveLockstep.h` and `scfa-re/src/headless/LiveLockstep.cpp` define local link signaling, scheduled input and CSV formats.
- `scfa-re/src/headless/BotObservation.h`, `scfa-re/src/headless/BotObservation.cpp` and `scfa-re/src/headless/ReplayRunner.cpp` define the focused JSONL stream and live sampling.
- The Switchyard worker contract specifies the inherited datagram descriptor and proof function.

The integration checks used the new `faf-game/spec/launch.lua`, `faf-game/bin/SupComDataPath.lua`, the `.audit/network/.local/yard-headless` and `scfa-re/build/local-live/headless` executables, and `.audit/release/tools/proof.py`. I inspected `faf-game/spec/independence.md` for the provenance requirements and `faf-game/.local/runs/yard-f31a29hi/{run.json,{west,east}/{stdout.txt,view.jsonl,orders.csv,sim.log}}` for native command, score, and timing records.

The tests exercise synchronized observations, CPU decisions, loopback HTTP, binary moves, end-state handling and an idle human against a live bot. Separate local runs exercised two bots, two HTTP clients, and native scheduled input. The scheduled-input run used the standalone Switchyard data on the unmodified headless executable. It does not establish compatibility with installed game data.
