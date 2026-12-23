# High Plain

I wrote `tools/highplain.py` and `tests/test_highplain.py`. Run
`python3 tools/highplain.py` with Python 3.9 or later. The generator has no
asset inputs. It writes the map under `.local/maps/highplain/` by default.
Run `python3 tests/test_highplain.py` to generate a separate test copy.

The generated files are `highplain.scmap`, `highplain_scenario.lua`,
`highplain_save.lua`, `highplain_data.lua`, `highplain.json`, `highplain.png`
and eight DDS textures named `flat`, `grain`, `plain`, `scrub`, `shale`, `silt`,
`sky` and `slope`. The Lua data table and JSON share the same coordinates.
A game needs its own `highplain_script.lua`. The optional `--probe` flag
creates an inert load-test script only if that file is missing.

## Interface references

The existing original Switchyard files `faf-game/tools/terrain.py`,
`faf-game/spec/sources/terrain.md`, `faf-game/maps/switchyard/switchyard_save.lua`
and `faf-game/maps/switchyard/switchyard_scenario.lua` establish the headless
container and script interfaces.

The following paths are relative to `scfa-re/src/`.

| File | Interface fact |
| --- | --- |
| `moho/sim/CWldMap.cpp` | Container and preview payload |
| `moho/terrain/CWldTerrainRes.cpp` | Heightfield, stratum ordering, sheet payloads, normal channels, water and lighting fields |
| `moho/terrain/StratumMaterial.cpp`, `moho/terrain/HighFidelityTerrain.cpp`, `moho/terrain/MediumFidelityTerrain.cpp`, `moho/terrain/LowFidelityTerrain.cpp` | Terrain technique and texture slots |
| `editor/tools/EdMarkers.cpp` | Deposit defaults and path graph keys |
| `editor/doc/EdSaveFile.cpp`, `editor/doc/EdDocument.cpp`, `editor/doc/EdNewMap.cpp` | Army groups, marker hierarchy and starts |
| `headless/HeadlessMain.cpp`, `headless/LiveLockstep.cpp` | Local launch arguments and match table |

## Standalone probe

I ran a temporary local probe using `scfa-re/build/local-live/headless`
with two human command sources and 14 additional slots. The test map script
read the generated save and data tables. Both peers loaded all 16 armies and
408 deposits. All five native digests matched through the deliberate stop at
beat four. This test covers loader startup only. The standalone profile has
two player colors and no adaptive AI templates. It does not test the installed
game, client rendering, or AI behavior.

The probe used the following references under `faf-game/` for startup and
launch arguments. These include `spec/profiles.md`, `spec/skirmish.md`, `spec/launch.lua`,
`bin/SupComDataPath.lua`, `lua/simInit.lua`, `lua/SessionInit.lua`,
`lua/gameColors.lua`, `lua/aibrain.lua`, `tools/build.py`, `tools/play.py`,
`tools/lan.py`, and `tools/skirmish.py`. The temporary probe and generated
map files stay outside the source package.
