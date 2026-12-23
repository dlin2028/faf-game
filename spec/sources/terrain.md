# Switchyard terrain

I wrote `tools/terrain.py`, `maps/switchyard/switchyard_scenario.lua`, and
`maps/switchyard/switchyard_save.lua` from scratch. The generator produces
`maps/switchyard/switchyard.scmap` without external inputs. Run
`python3 tools/terrain.py --check` to decode the headless map.

`faf-game/spec/arena.md` defines the field, start locations, and paths.
The following engine files establish the binary and Lua interfaces.

| File | Interface |
| --- | --- |
| `scfa-re/src/moho/sim/CWldMap.cpp` | File and preview headers, payload lengths, prop count |
| `scfa-re/src/moho/sim/CWldMap.h` | Floating-point preview size |
| `scfa-re/src/moho/sim/WldTerrainResHeadless.cpp` | Terrain version 55, field order, and layer counts |
| `scfa-re/src/moho/sim/STIMap.cpp` | Sample and tile grid dimensions, terrain type and blocking flags |
| `scfa-re/src/scfa/core/streams/BinaryReader.cpp` | Zero-terminated strings |
| `scfa-re/src/moho/sim/WldScenarioInfo.cpp` | ScenarioInfo global |
| `scfa-re/src/moho/net/LaunchInfoBuilder.cpp` | FFA team, ordered army slots, and map path |
| `scfa-re/src/moho/misc/SessionStartup.cpp` | Scenario map field |
| `scfa-re/src/editor/doc/EdDocument.cpp` | Scenario fields and marker table path |
| `scfa-re/src/editor/doc/EdSaveFile.cpp` | Marker position coordinates |
| `scfa-re/src/editor/doc/EdScenarioInfo.cpp` | Scenario metadata keys |
| `scfa-re/src/editor/doc/EdNewMap.cpp` | Search hits for MasterChain and _MASTERCHAIN_ keys |

The integration pass added an empty `Scenario.Props` table after the installed headless session required that field. Switchyard has no map props.
