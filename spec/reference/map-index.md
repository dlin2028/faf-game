# Installed multiplayer map observations

[The machine-readable index](maps.json) has 54 rows. The engine loaded all 54 map files and matched all 277 declared FFA slots to blank marker records. `X1MP_011` lists its eight armies in descending order. An isolated launch query with slot 8 occupied assigned `ARMY_1` on that map. Preserve the recorded order when checking slot assignments.

These measurements cover standalone map selection and headless file loading. The observer created no session. `lobby_eligible`, `lobby_player_counts`, `active_mod` and `live_mount_order` remain unknown for this probe. A separate live observation must identify the client, mod, game options and map files it actually used.

## Coverage

Each interior cell counts scenarios. The column gives the number of slots in the first FFA team. The row gives the cell count on each side.

| Side | 2 slots | 3 slots | 4 slots | 5 slots | 6 slots | 7 slots | 8 slots | Maps | Slots |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 256 | 5 | 2 | 3 | 0 | 0 | 0 | 0 | 10 | 28 |
| 512 | 2 | 1 | 11 | 0 | 4 | 0 | 0 | 18 | 75 |
| 1,024 | 0 | 0 | 5 | 1 | 5 | 0 | 6 | 17 | 103 |
| 2,048 | 0 | 0 | 0 | 0 | 0 | 1 | 5 | 6 | 47 |
| 4,096 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 3 | 24 |
| Total | 7 | 3 | 19 | 1 | 9 | 1 | 14 | 54 | 277 |

All scenarios returned `type` equal to `skirmish`, `starts` true, one configuration named `standard` and one FFA team. The environment reported format 3. Every scenario omitted `map_version`. The index identifies file revisions by SHA-256 for each companion. Never substitute the format number for a map release number.

Every map had format 2, preview version 2, terrain version 60 and height scale `1/128`. Width and depth agreed across the preview, header, scenario and loaded field. The water flag was enabled on 37 maps. Stored no-rush radii ranged from 35 through 300. The observer identified no dedicated `_options.lua` companion and no `ScenarioInfo.Options`, `ScenarioInfo.options` or `ScenarioInfo.WaterBodies` field.

The loader counted 405,065 prop records in total. `SCMP_037` had zero. The save metadata contained 15,298 markers of all types. All 54 maps had mass markers, totaling 3,204. There were 175 hydrocarbon markers across 39 maps. All observed mass groups had size 1. All hydrocarbon groups had size 3. Both types had `resource` true and `amount` 100. The [deposit interface](terrain.md) takes a size. Actual deposit activation, resource income and reclaim require session evidence.

## Observation method

These results used `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. The private Windows x64 observer had SHA-256 `ef045698d6d216d374ca4da7f5ebc140c676bc19ba34a0f20557ee2cf53399aa`. The index had SHA-256 `cd22341b8f91ed452cfe79313dd4c35f3433a1aa6bf1b09a30711903ef079c43`. Two complete runs produced identical bytes for the inventory, scenario observations and index.

1. Enumerate `SCMP_001` through `SCMP_040`, `X1MP_001` through `X1MP_012`, `X1MP_014` and `X1MP_017` under `game/maps`. Require all four companions. Record sizes and digests. Read only the header fields described in [Map loading](map-contract.md) and skip preview data by its length.
2. Check central directory names in the 17 SCD, 11 NX2 and one FAF archives under the supplied `gamedata` directories. Convert separators to forward slashes, remove leading slashes and fold case. All 36,682 file entries lacked a `maps` component and a candidate stem. The supplied `faf` tree had no top-level `maps` directory. Both the SCD and NX2 inventories contained a `lua/dataInit.lua` path. Archive names alone cannot identify the active data helper or hooks.
3. Mount only the installed map directory at `/maps` and independent measurement helpers at `/lua`. Use no hooked directories. Use a base Lua state, scalar identity helpers, discarded transforms and an empty terrain-type table. The helper environment restricts these results to structural metadata. It cannot establish the reference terrain-type rules.
4. Resolve scenarios with `WLD_LoadScenarioInfo`. In a fresh environment, query the standalone version field using `SCR_LuaDoScript`. Check the map, save and script virtual paths with `FILE_GetFileInfo`. The observer never executes the gameplay script companion.
5. Call `BuildLaunchInfo` with a synthetic roster, seed 17, multiplayer flag true, faction 1, one local human and computer entries for remaining slots. Leave game mods, carried participants and observers empty. Validate that each assigned `ArmyName` matches the FFA iterator. Use the exact tests below.
6. Call `CWldMap::MapLoad` with `previewOnly` false. Query the field bounds, cell counts, water fields and prop count. Read save metadata through the engine's fresh-table method in `src/editor/doc/EdDocument.cpp` lines 115 to 127, 156 to 170 and 456 to 458. Count keys and resource groups under `Scenario.MasterChain._MASTERCHAIN_.Markers`. Retain no names of unrecognized markers, coordinates, images, terrain samples or source text.
7. Run [the synthetic terrain cases](terrain.md) in the same native process. A missing scenario must return nil. Check a separate single-map run against the corresponding bulk result. The standalone header test rejected eight malformed inputs. The index checks detected 17 controlled metadata mismatches.

## Launch builder results

Let `N` be the length of `scenario.standard.ffa_armies`. The following 439 builder calls exclude the separate single-map repeat. A successful call required one client, local index 0, source 0, an exact map path and the expected army assignments.

| Occupied keys | CivilianAlliance | Calls | Observed result |
| --- | --- | --- | --- |
| `1` through `k` for each `k` in 1 through `N` | `none` | 277 | Exactly `k` armies |
| `1` through `N+1` | `none` | 54 | `StartSpots` |
| `1` through `N` | `neutral` | 54 | The 39 scenarios declaring `ARMY_9` and `NEUTRAL_CIVILIAN` gained two armies each. The other 15 added no army. |
| Only `N`, with `StartSpot` set to 1 | `none` | 54 | One army named by the last FFA entry |

The 53 other FFA lists run upward from `ARMY_1`. These calls do not test all seat subsets, team assignments, spawn permutations, human clients, no-rush behavior or public matchmaking rules.

## Index fields

`maps` is ordered by directory identifier. Select a single row by `id`. A null field records an absent value or an unobserved result as described below.

| Field | Meaning |
| --- | --- |
| `files` | Map and companion suffixes. Prepend the installed identifier. Each value gives bytes and SHA-256. |
| `scenario_file` | Virtual path used for the scenario query |
| `header` | File and preview formats, preview dimensions, terrain format, x and z cell counts, height multiplier |
| `scenario` | Selected fields returned by the scenario, plus its environment format. Null map version, option counts and water body count mean absent fields in this run. |
| `scenario.standard` | Team count, number of slots, army tokens in engine order, optional extra armies and number of custom properties |
| `builder` | Successful consecutive counts, assignment check, single-slot result, first tested overflow and full-roster army count with civilians |
| `headless_load` | Loaded dimensions, prop count, terrain bounding box y limits and stored water levels in surface, deep, abyss order. Heights use world units before gameplay. |
| `save_metadata` | Count of marker keys, matching slot counts and resource counts grouped by type, flag, size and amount |
| `overlay_inventory` | Archive counts and the supplied FAF archive digest. `maps_component` and `candidate_component` count matching entries. `data_init_suffix` counts helper paths. |
| `lobby_eligible`, `lobby_player_counts` | Unknown until the pinned lobby itself answers these questions |
