# Separate players

I wrote `tools/lan.py` and `tests/test_lan.py`. I extracted the shared engine and browser lifecycle in `tools/play.py` from the new Switchyard launcher. I added the private seat logging test in `tests/test_play.py`.

- `.audit/boundary.md`, `.audit/lan/brief.md`, `faf-game/spec/peers.md` and `faf-game/spec/arena.md` define the scope, LAN behavior and match rules.
- `faf-game/tools/play.py`, `faf-game/tools/proof.py`, `faf-game/tests/test_play.py` and `faf-game/web/yard.js` define the local player view, order validation, replay checks and test conventions.
- `.audit/review-live/comments.yHfO8K/faf-game/tools/play.py` supplied five comment deletions and the baseline for comparing bot orders.
- `faf-game/tools/build.py`, `faf-game/tools/seat.cpp`, `faf-game/spec/launch.lua` and `faf-game/bin/SupComDataPath.lua` define the local engine, input socket, seats and mounts.
- `faf-game/tools/installed.py` and `faf-game/tools/matrix.py` identify the shared rule files, custom profile layout and disk traces. The original Switchyard LAN tests used standalone files.
- `scfa-re/src/headless/LiveLockstep.h`, `scfa-re/src/headless/LiveLockstep.cpp`, `scfa-re/src/headless/HeadlessMain.cpp` and `scfa-re/src/headless/HeadlessEntry.cpp` were searched for launch flags and signaling filenames.

I ran a private copy of `faf-game/.local/yard-headless` in `.audit/lan/local`. The initial run at `.local/runs/yard-zyb7tn0b` supplied the candidate and observation formats in `signal/sig-101-102-0.json`, `signal/sig-102-101-0.json`, `west/view.jsonl` and `east/view.jsonl`. The two first LAN logs in `.local/runs/yard-iz22_rsj/sim.log` and `.local/runs/yard-u_tjxjk4/sim.log` showed that West offers first.

Run `python3 -B -m unittest discover -s tests -p 'test*.py' -v` in `.audit/lan/local` to repeat the launcher and LAN tests. They run two independent processes on loopback. They do not exercise a physical LAN.

## Installed commander matches

I wrote `tools/skirmish_lan.py` and `tests/test_skirmish_lan.py`. I coordinated the bind override, local portal and AI activity check with the owner of `tools/skirmish.py`. The shared launcher in `.audit/skirmish/tools/skirmish.py` already contains those changes. The reference diff `skirmish-integrated.patch` compares it with the earlier `base/skirmish.py`.

- `faf-game/spec/peers.md` and `faf-game/spec/skirmish.md` define the installed commander settings and required checks.
- `faf-game/tools/lan.py`, `faf-game/tools/play.py`, `faf-game/tools/skirmish.py` and `faf-game/tools/seat.cpp` define the invitation, launcher, observation and order interfaces.
- `faf-game/adapter/populate.lua` supplies the East startup. The native engine alone uses the installation supplied to `--install`. Each peer keeps its launch profile, native logs and recording in its own private directory.
- `faf-game/web/skirmish.js`, `.audit/skirmish/tools/skirmish.py`, `.audit/skirmish/web/skirmish.js` and `.audit/skirmish/tests/test_skirmish.py` define the local board lifecycle and updated replay checks. `faf-game/tests/compare_opening.py` shows the generated profile interface.

In `.audit/lan/skirmish`, run `SWITCHYARD_INSTALL=/path/to/installation python3 -B -m unittest discover -s tests -p 'test_skirmish*.py' -v`. The two installed tests require the current `.local/yard-headless` executable. The co-op test replays both recordings from the AI perspective. The duel test orders East through its private local HTTP board.
