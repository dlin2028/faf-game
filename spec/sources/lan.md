# Separate players

I wrote `tools/lan.py` and `tests/test_lan.py`. I extracted the shared engine and browser lifecycle in `tools/play.py` from the new Switchyard launcher.

- `.audit/boundary.md`, `.audit/lan/brief.md`, `faf-game/spec/peers.md` and `faf-game/spec/arena.md` define the scope, LAN behavior and match rules.
- `faf-game/tools/play.py`, `faf-game/tools/proof.py`, `faf-game/tests/test_play.py` and `faf-game/web/yard.js` define the local player view, order validation, replay checks and test conventions.
- `faf-game/tools/build.py`, `faf-game/tools/seat.cpp`, `faf-game/spec/launch.lua` and `faf-game/bin/SupComDataPath.lua` define the local engine, input socket, seats and mounts.
- `faf-game/tools/installed.py` and `faf-game/tools/matrix.py` identify the shared rule files, custom profile layout and disk traces. I used no installed game files.
- `scfa-re/src/headless/LiveLockstep.h`, `scfa-re/src/headless/LiveLockstep.cpp`, `scfa-re/src/headless/HeadlessMain.cpp` and `scfa-re/src/headless/HeadlessEntry.cpp` were searched for launch flags and signaling filenames.

I ran a private copy of `faf-game/.local/yard-headless` in `.audit/lan/local`. The initial run at `.local/runs/yard-zyb7tn0b` supplied the candidate and observation formats in `signal/sig-101-102-0.json`, `signal/sig-102-101-0.json`, `west/view.jsonl` and `east/view.jsonl`. The two first LAN logs in `.local/runs/yard-iz22_rsj/sim.log` and `.local/runs/yard-u_tjxjk4/sim.log` showed that West offers first.

Run `python3 -B -m unittest discover -s tests -p 'test*.py' -v` in `.audit/lan/local` to repeat the launcher and LAN tests. They run two independent processes on loopback. They do not exercise a physical LAN.
