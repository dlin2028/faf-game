# Switchyard package checker

I wrote `tools/check_data.py`, `tests/test_data.py`, `spec/packaging.md`, and the
initial four entries in `spec/sources.json`. The manifest covers only the
files listed below. The integrator reviews and adds the remaining paths.

* `.audit/boundary.md` set the implementation limits.
* `faf-game/spec/arena.md` defined Switchyard 1, the mesh, and the map layout.
* `faf-game/spec/independence.md` described the prior history and review record.
* `faf-game/spec/profiles.md` described the installed and independent data roots.
* `.audit/controls/tools/mesh.py` exports `build()`. I verified the result
  against `.audit/controls/lua/runner.scm`.
* `.audit/terrain/tools/terrain.py` exports `terrain()`. I verified the result
  against `.audit/terrain/maps/switchyard/switchyard.scmap`. I read and hashed
  `.audit/terrain/maps/switchyard/switchyard_save.lua` and
  `.audit/terrain/maps/switchyard/switchyard_scenario.lua`.
* I copied `.audit/controls/SOURCES.md` and `.audit/terrain/SOURCES.md` to
  `spec/sources/mesh.md` and `spec/sources/terrain.md`, respectively.

I tested the checker in temporary Git repositories with the new assets and the
two generators. The negative tests use synthetic data. Run
`python3 -B -m unittest discover -s tests -p test_data.py`.
