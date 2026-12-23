# High Plain launcher and controller

I wrote `tools/war.py` and `tests/test_war.py`. The following inputs are relative to the workspace root.

- `faf-game/spec/{highplain.md,field.md,field-feed.md,independence.md}` define the scenario, sixteen-slot configuration, control and observation boundaries, and evidence requirements.
- `faf-game/tools/{play.py,skirmish_lan.py,seat.cpp,startup.cpp,prefetch.cpp}` and `.audit/interop/battlemap/probe4/match.lua` establish the private HTTP, local command, signal directory, extra-map mount, and native launch interfaces.
- `.audit/interop/commands/spec/highplain-input.md`, `.audit/interop/commands/tools/{seat.cpp,highplain.h,startup.cpp}`, and `.audit/interop/commands/tests/highplain_input.py` establish the High Plain datagram, environment variables, source IDs, and command limitations.
- `.audit/interop/verification/tools/fieldlog.py` supplies the per-seat feed, replay evidence checks, and peer comparison. `.audit/interop/screen/web/highplain/field.js` defines browser requests.

I used synthetic files, a private socket pair, loopback HTTP, and a temporary child executable to test both launch phases. On macOS the child read the independent profile and failed to read an unrelated synthetic sibling. I tested ordered commands and verified that the human view omits a hidden enemy and redacts its resources. Run `python3 -B -m unittest discover -s tests -p test_war.py` for these checks. They do not establish a live battle result. The coordinator owns installed and mixed runs.
