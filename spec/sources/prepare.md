# High Plain offline assembly

I wrote `tools/prepare.py` and `tests/test_prepare.py` for the High Plain
sixteen-army scenario.

* `faf-game/spec/highplain.md`, `faf-game/spec/field.md`, and
  `faf-game/spec/field-feed.md` define the shared map, standalone data,
  roster, and browser outputs.
* `faf-game/tools/highplain.py`, `faf-game/tools/rules.py`, and
  `faf-game/tools/vehicles.py` define the generator calls and mesh paths.
* `faf-game/tests/test_highplain.py`, `faf-game/tests/test_vehicles.py`, and
  `faf-game/tests/registration_fixture.py` document the generated map and
  synthetic registration format.
* `.audit/interop/field/warfare/bin/start.lua` and the same worker's
  `warfare/lua/SessionInit.lua`, `warfare/lua/simInit.lua`, and
  `warfare/lua/dataInit.lua` establish the runtime mount paths and entry points.
  `.audit/interop/battle/warfare/mission/highplain_script.lua` names the
  scenario modules. I checked the directory listings for the new workflow,
  including `faf-game/warfare/`.

I ran `python3 -B -m unittest discover -s tests -p test_prepare.py`.
The tests use temporary directories, synthetic profiles, and a small map
fixture. I also built the full map with synthetic mission and roster
fixtures and verified it with and without the profile. No engine, installed
game, actual registration profile, or Git metadata entered these tests.

Use `python3 tools/prepare.py --profile FILE --profile-sha256 HEX` for
a pinned build. Repeat with `--verify` for a fresh comparison.
Without an explicit profile, verification compares the runtime against the
saved inventory and current Lua scripts. The local inventory requires trust.
Only a profile-backed rebuild checks generated rules and models independently.
Use `--map-only` to omit the standalone runtime. Verification checks the
two output directories on disk. It cannot establish what a running engine
actually opens.
