# Fresh skirmish scenarios for FAF 3840

The replacement provider supplies a terrain file and three Lua companions. The existing engine and operator-supplied FAF packages handle loading, game rules, and AI. [Relay Plain](scenario-duel.json) gives a new two-player input for testing this boundary. The geometry, names, and roster are synthetic. The file describes inputs and expected results for an independent writer. The engine consumes the four generated files.

This page distinguishes three kinds of evidence.

* **Native** describes what the C++ loader, launch builder, and simulation do.
* **Authoring profile** selects one concrete representation compatible with the native editor's interfaces. Some defaults serve the editor alone. The profile covers fixed-start skirmish play without campaign logic.
* **Session checks** describe expected effects to verify with FAF 3840. No session has run on this fixture. The [map observations](map-index.md) establish structural conventions only.

Source paths below start at `scfa-re/src`. Use the engine and mount order in [the dependency contract](dependencies.md). Keep the replacement root below the retained packages. Supply no replacements for their Lua helpers, hooks, or rules. Use a new map identity for every independently authored layout. A changed map requires agreement on the same revision and bytes at every endpoint. A by-name substitution can change gameplay even with identical dimensions and player counts.

## Package and terrain

For this profile choose an `id` of lowercase ASCII letters, digits, and underscores. Format `release` in 1 through 9999 as four decimal digits. Use the folder `<id>.v<digits>` and the virtual prefix `P = /maps/<folder>/<id>`. Append the indicated suffix without a separator.

| File | Reference | Purpose |
| --- | --- | --- |
| `P_scenario.lua` | `GameOptions.ScenarioFile` | Selection and configuration |
| `P.scmap` | `ScenarioInfo.map` | World geometry, preview, terrain types, and physical props |
| `P_save.lua` | `ScenarioInfo.save` | Initial world descriptions, including named starts and resources |
| `P_script.lua` | `ScenarioInfo.script` | Map callbacks for a new game |

Use forward slashes and the same case throughout. Validate paths and winning providers before executing any file. Reject aliases, traversal, out-of-folder companions, unknown hooks, and stale mixed revisions. Give each release an inventory of all four files with sizes and digests. Versioned folders follow the editor package convention. The native scenario loader also accepts other approved virtual names. See `editor/doc/EdPackage.cpp` under `PlanPackage` and the call to `NewMapScenarioText` in `editor/doc/EdDocument.cpp`.

For Relay Plain write [format 60](map-contract.md) with 256 by 256 cells and a matching preview. Fill all 257 by 257 vertex words with 2048 at scale 1/128. Ground is 16 everywhere. Disable water. Omit physical props by writing a zero count. Choose one land type through the retained `TerrainTypes` table with a defined byte `TypeCode`, no blocking, and zero effective height offset. Record the chosen byte and use it for all cells. Confirm the field and occupancy with [terrain queries](terrain.md). Use independently supplied preview and rendering assets for graphical tests. An empty preview payload covers the headless reader only.

## Scenario declaration

**Native.** `WLD_LoadScenarioInfo` evaluates `/lua/dataInit.lua` and the selected file against the same fresh environment. It fetches the environment field `ScenarioInfo`. An absent path or unset field yields nil. The loader discards the script status, so check script diagnostics and the resulting table. See `moho/sim/WldScenarioInfo.cpp` and `editor/doc/EdDocument.cpp` under `ReadScenario`.

**Authoring profile.** Assign numeric `version` equal to 3 and the table `ScenarioInfo` as two environment fields. A local variable or a returned table alone leaves the requested field unset. Use case-sensitive keys, literal tables, and dense one-based arrays for ordered lists. Escape quoted text. Keep the declarations deterministic and free of imports, world changes, clock reads, or random draws. The engine can evaluate a scenario more than once.

| Field under `ScenarioInfo` | Shape and value |
| --- | --- |
| `name`, `description` | Strings from `title` and `description`. Use original display text that needs no locale substitution. |
| `preview` | Empty string for an embedded terrain preview. |
| `map_version` | Numeric release, 1 for Relay Plain. This is independent of environment format 3. |
| `type`, `starts` | String `skirmish` and boolean true. |
| `size` | Two integers in order, x cell count then z cell count. These must agree with the preview and terrain headers. |
| `map`, `save`, `script` | Three absolute virtual strings as above. |
| `reclaim` | Two numbers in order, recoverable mass then energy from physical props. Use two zeros here. |
| `norushradius` | Positive world distance, 36 here. |
| `Configurations.standard.teams` | Array with one table. Give it string `name` equal to `FFA` and array `armies` of unique army-name strings in start order. |
| `Configurations.standard.customprops` | Empty table for this duel. |

Leave `Options` and `ArmySetup` to the launch builder and simulation. The duel has no `WaterBodies`, additional configs, adaptive tables, or companion options. Omit `Configurations.standard.factions` for unrestricted slots. To test restrictions separately, the editor accepts an array per slot containing allowed keys among `uef`, `aeon`, `cybran`, and `seraphim`. Include all four in unrestricted rows. Verify the actual lobby choices and resolve to numeric faction indices before launch.

For an optional civilian case, put a single string through the retained `STRING` helper in `Configurations.standard.customprops.ExtraArmies`. Separate unique names by one space. Keep them out of `teams[1].armies` and include one save army per name. An extra army needs no playable seat. For an editor-readable entry use the quoted key `['ExtraArmies']` and a single-quoted argument. See `editor/doc/EdScenarioInfo.cpp` under `WithSlotFactions` and `editor/doc/EdSaveFile.cpp` under `ScenarioExtraArmies`.

For no-rush tests the optional numeric fields are `norushoffsetX_<army>` and `norushoffsetY_<army>` at the top of `ScenarioInfo`. Substitute the exact army name. The suffix letter for the second horizontal offset is Y. With `NoRushOption` present, missing either value makes both zero. The native radius fallback is 100. Omit both offsets here. See `moho/sim/CArmyImpl.cpp` under `ApplyNoRushScenarioOptions`.

## Initial world description

**Authoring profile.** In `_save.lua` assign the environment field `Scenario` to one table. This file describes the map before play. A midgame save follows the engine's separate persistence protocol. Use the retained data helpers for the constructors below. The editor runs the data initializer in a fresh environment before evaluating the file and looks up `Scenario` there. Keep the save independent of any earlier scenario evaluation.

| Field under `Scenario` | Shape |
| --- | --- |
| `MasterChain._MASTERCHAIN_.Markers` | String-keyed table with one record per unique marker name. Write this block before any individual chains. |
| `Armies` | String-keyed table indexed by every playable and extra army name, even for unoccupied starts. |
| `Areas` | Empty table for the full map. A named entry has one `rectangle` field formed by `RECTANGLE(x0,z0,x1,z1)`. |
| `Chains` | Empty table here. A route entry is keyed by chain name and contains `Markers`, an ordered array of existing marker names. |
| `Props`, `Orders`, `Platoons` | Three separate empty tables. Keep binary terrain props in the terrain file. |
| `next_area_id`, `next_queue_id`, `next_platoon_id` | Decimal strings, each `"1"` for empty collections. |
| `next_army_id` | Decimal string, `"3"` for this duel. Use a free identifier when adding armies. |
| `next_group_id`, `next_unit_id` | Decimal strings, both `"0"` here. |

Write explicit literal blocks with named entries, such as bracketed single-quoted string keys for marker, area, chain, and army names. Use bare identifiers for collection fields. An editor text pass can miss a dynamically constructed block. Verify every required table after evaluation even when the text parser reports success. See `editor/doc/EdNewMap.cpp` under `NewMapSaveText`, `editor/doc/EdSaveFile.cpp` under `SaveFile::Parse`, and `editor/doc/EdDocument.cpp` under `RunInTable` and `ReadSave`.

### Armies and unit groups

Every `Scenario.Armies[army]` record for the duel has the following fields. Construct a fresh record for each name.

| Field | Initial value |
| --- | --- |
| `personality`, `plans` | Empty strings. The launch supplies the skirmish AI key. |
| `color`, `faction` | Numeric zeros. Player colors and factions come from the occupied seats. |
| `Economy` | Table with numeric `mass` and `energy` both zero. Test actual starting balances under the selected rules. |
| `Alliances` | Empty table. For authored relations the editor represents a peer army name as a key with string value `Ally`, `Enemy`, or `Neutral`. Keep lobby teams authoritative for this duel. |
| `Units` | Result of the `GROUP` helper applied to a root group table. |
| `PlatoonBuilders` | Table with string `next_platoon_builder_id` equal to `"0"` and an empty `Builders` table. |

Both group levels contain empty strings `orders` and `platoon`, plus a table `Units`. The root's `Units` contains the single key `INITIAL`. Its value is another `GROUP` result. The inner group's `Units` is empty. The full path to that empty collection is `Scenario.Armies[army].Units.Units.INITIAL.Units`. Leave commander creation to the retained initialization routine.

An optional placed unit is a named entry inside a group's `Units`. Give each leaf a unique `UNIT_n` name and string fields `type` for a registered blueprint ID, `orders`, and `platoon`. Use plain three-number arrays `Position` for x, y, z and `Orientation` for Euler angles in radians with heading second. Preserve the capital letters on unit fields. Validate the blueprint, placement, and creation in a separate session. See `editor/doc/EdSaveFile.cpp` under `NewArmyEntry` and `ReadArmySettings`, and `editor/doc/EdUnits.h` and `.cpp` under `SaveUnit` and `WriteGroup`.

### Starts and deposits

Interpret each row in `starts`, `mass`, and `hydrocarbon` as marker name followed by x, y, z. Emit the name as a key in the single master marker table. For the duel, the names in `starts` also form the ordered FFA array and the save army keys. Exactly one `Blank Marker` belongs to each playable army. Give other markers distinct names outside the `ARMY_` namespace.

Each record has `type` as `STRING(text)`, `position` as `VECTOR3(x,y,z)`, and `orientation` as `VECTOR3(0,0,0)`. Use world units. Store the terrain elevation in y for these dry sites. The profile uses the following resource fields in addition to those three fields.

| Input | Exact type text | `resource` | `size` | `amount` |
| --- | --- | --- | --- | --- |
| `starts` | `Blank Marker` | Absent | Absent | Absent |
| `mass` | `Mass` | `BOOLEAN(true)` | `FLOAT(1)` | `FLOAT(100)` |
| `hydrocarbon` | `Hydrocarbon` | `BOOLEAN(true)` | `FLOAT(3)` | `FLOAT(100)` |

Editor display fields include `color` as eight alpha-red-green-blue hex digits in a `STRING`, `prop` as a `STRING` virtual marker-model path, and an optional `editorIcon` path in a `STRING`. For a headless trial omit these display fields and test the effect. For an editor trial choose original colors and resolve only approved display assets. The editor looks under `/env/common/props/markers/` for `M_Blank_prop.bp`, `M_Mass_prop.bp`, and `M_Hydrocarbon_prop.bp` respectively. A marker display reference carries no instruction to instantiate a reclaimable world prop. See `editor/tools/EdMarkers.cpp` under `MarkerTypes`, `NewMarker`, and `MarkerFieldUse`. Verify any visual dependency separately.

Place resource centers at `floor(x)+0.5` and `floor(z)+0.5`. Require finite coordinates strictly inside the playable area for this duel. Check the entire commander footprint, building skirt, and approaches on the terrain. The editor flags close resource pairs when both coordinate differences are below two units. Actual building space depends on the blueprint and live grid. See `editor/tools/EdChecks.cpp` under `CheckMarkers` and `CheckMapBasics`.

**Native.** The binding `CreateResourceDeposit(type,x,y,z,size)` passes the same truncated size on both axes. The resource manager rounds each center coordinate minus half the extent and adds that extent to obtain the far edge. The input `amount` has no parameter in this call. An unknown type can still append a record with type zero. Duplicate calls can append duplicate records. Validate the type and count. For the fixture, the lower x and z bounds and then upper x and z bounds are `[38,122,39,123]` for `Mass 00` and `[33,107,36,110]` for `Hydrocarbon 00`. These are the expected rectangles if FAF submits the authored markers unchanged. See `moho/sim/SimLuaFunctions.cpp` under `cfunc_CreateResourceDepositL` and `moho/resource/CSimResources.cpp` under `AddDepositPoint` and `AddDeposit`.

### Optional AI markers

Relay Plain deliberately tests whether the retained skirmish AI can build and travel on open ground with starts and deposits alone. Test explicit path markers in a second revision. The editor describes some skirmish hints as regenerated at startup and some routes as using native navigation. These descriptions do not establish which markers the selected personality reads in 3840.

A path node has the common marker fields, `hint` as `BOOLEAN(true)`, and two `STRING` fields. Set `graph` as below and `adjacentTo` to neighboring node names separated by one space. Give nodes names without whitespace. Use reciprocal links within one graph only. Reject dangling, repeated, self, and cross-graph links. Verify travel along each edge for the intended movement layer.

| Marker type | Graph name |
| --- | --- |
| `Land Path Node` | `DefaultLand` |
| `Water Path Node` | `DefaultWater2` |
| `Amphibious Path Node` | `DefaultAmphibious` |
| `Air Path Node` | `DefaultAir` |

For a small linked test place land nodes `L1`, `L2`, and `L3` at x values 68, 128, and 188, all with y 16 and z 128. Give the end nodes neighbor text `L2` and the middle node `L1 L3`. A separate chain named `Crossing` can list the same names in order. A chain is an ordered route, while `adjacentTo` encodes graph edges. Verify any chain with the scenario helper `ChainToPositions(chainName)`.

Other editor hint types include `Expansion Area`, `Large Expansion Area`, `Rally Point`, `Defensive Point`, `Naval Area`, `Naval Rally Point`, and `Naval Defensive Point`. Add the common fields and `hint` as `BOOLEAN(true)`. Use a water test map for naval behavior. Exclude `Island` on connected dry terrain. See `editor/tools/EdMarkers.cpp` under `MarkerTypeUse`, `MarkerTypes`, and `SetMarkerLink`. A lobby indicator for AI markers says nothing about successful unit travel.

## Map script and session startup

**Authoring profile.** Write a fresh `_script.lua` that exposes these two functions in its script environment. Import the retained module at `/lua/sim/ScenarioUtilities.lua` through `import(path)`. The name `ScenarioUtils` below denotes that module. Keep imported handles local. Loading the script should define the callbacks without creating units or deposits.

| Callback | Behavior |
| --- | --- |
| `OnPopulate()` | Call `ScenarioUtils.InitializeArmies()` once, without arguments. For the full map finish here. For a cropped map, apply the named area next. |
| `OnStart(self)` | Accept the supplied argument and perform no actions for the duel. |

Neither callback needs to return a value. Leave the timing and invocation of both callbacks to the retained rules. Avoid separate calls to `CreateResources`, `InitializeStartLocation`, `CreateInitialArmyGroup`, or `CreateResourceDeposit` in the map. Their presence in the editor's interface catalog does not establish their call order or guarantee that the package invokes each one. Check the resulting world for missing or double creation.

For a cropped variant add `Scenario.Areas.AREA_1.rectangle` with coordinates `[16,16,240,240]`. Set `next_area_id` to `"2"`. Import `/lua/ScenarioFramework.lua` and invoke its `SetPlayableArea` with the literal name `AREA_1` and boolean false after army initialization. Keep the full terrain dimensions in `ScenarioInfo.size`. Use positive extents with edges on multiples of four. The editor rounds nonnegative edges down to those multiples. Verify the in-session half-open bounds independently. The native `SetPlayableRect` call alone uses truncation and clipping.

See `editor/doc/EdNewMap.cpp` under `NewMapScriptText`, `editor/doc/EdSaveFile.h` under `ScriptPlayableArea`, `editor/doc/EdDocument.cpp` under `PlayableArea`, and `editor/doc/EdLuaApiTable.inc` under `ScenarioUtils` and `ScenarioFramework`. These establish authoring conventions and function signatures. The retained package determines dispatch and gameplay effects.

**Native.** A new simulation follows the sequence below. See `moho/sim/SimSyncData.inl` and `moho/sim/SimSetup.inl` under `Sim::Setup`, `CreateArmies`, and `PostInitialize`.

1. The engine loads `/lua/simInit.lua` and `/lua/system/saveload.lua`. It initializes the new game's random stream with the launch seed.
2. It deserializes the scenario and ordered seat records. For each launched army it assigns `ArmyIndex` equal to the one-based launch ordinal. It publishes the record at `ScenarioInfo.ArmySetup[ArmyName]`. Duplicate names can overwrite an entry. A sparse seat key need not equal this ordinal.
3. After installing scenario water bodies when enabled, it calls the retained global `SetupSession()`. The new resource manager and armies come later.
4. It creates the resource manager and armies. For each army it calls the retained `OnCreateArmyBrain` with one-based ordinal, brain, army name, and player name. The engine then instantiates binary map props unless disabled.
5. It calls the retained `BeginSession()`. If `PrebuiltUnits` is exactly `"On"`, post-initialization calls `InitializePrebuiltUnits(armyName)` for each noncivilian army. None of these engine-level functions belongs in the map script.

The army constructor generates an initial position using the simulation random stream. `SetArmyStart(army,x,z)` replaces that position. `CreateInitialArmyUnit(army,blueprintId)` uses the stored horizontal position. The package must produce the right start and commander for each occupied slot. A plausible generated start can conceal a missing marker. Avoid adding random draws or setting a second start. See `moho/sim/CArmyImpl.cpp` under `GenerateArmyStart`, `SimLuaSetters.cpp` under `cfunc_SetArmyStartL`, and `CArmyLuaFunctionRegistrations.cpp` under `cfunc_CreateInitialArmyUnitL`.

## Reproducible launch input

The fixture describes one private local human against one computer. `launch` and `expected` are test inputs and assertions. Keep both out of the map files. A direct builder exercise tests assignment without a network connection. Use the normal native session path for gameplay.

1. Start a fresh local setup with the typed FAF 3840 defaults in [settings](settings.md). Apply `launch.gameOptionOverrides` verbatim to `GameOptions`. Keep `TeamSpawn` at `"fixed"`, `Victory` at `"demoralization"`, and `CheatsEnabled` at `"false"`. Set `ScenarioFile` to the generated scenario path. Use empty `GameMods` and `Observers` tables. Leave carried participants empty.
2. For each row of `launch.seats`, use its integer `slot` as the key in `PlayerOptions`. Copy the other row fields into that record. The human's `OwnerID` is decimal text, even though the roster uid is an integer. Omit `OwnerID` for the computer. Set `Civilian` and `BadMap` to false and `Ready` to true. Set all three of `PlayerColor`, `ArmyColor`, and `StartSpot` to the slot number. Use numeric fields `MEAN=1500`, `DEV=500`, `PL=1000`, `NG=100` and empty strings for `DIV`, `Country`, and `Clan`. These are private test values. Leave `ArmyName` and `ArmyIndex` to the engine.
3. In the direct launch test create `CLaunchRoster` with local uid 421, local name `West`, and no remotes. Pass the config, roster, seed 173, multiplayer flag true, and the launch Lua state to `BuildLaunchInfo`. Use the same native rules and packages for all trials. Computer and civilian armies require no client. See [launch and ownership](peer.md#launch-and-ownership).
4. Expect null `failure`, populated `launchInfo`, `mapName` matching the fixture, `clientCount` 1, `localClientIndex` 0, and `localSourceId` 0. Decode the two `mStrVec` entries. In order expect `ARMY_1` for West, faction 1 on team 2, and `ARMY_2` for East, faction 3 on team 3 with personality `adaptive`. The first army's `mUnitSources` contains only 0. The second set is empty.

**Native.** `moho/net/LaunchInfoBuilder.cpp` takes the first case-insensitive FFA team and stops the search. It uses Lua iteration order for that team's army array. The editor reads the first team. A single FFA entry satisfies both. Each occupied numeric slot selects the corresponding FFA army. The builder then sorts the occupied records by slot. `StartSpot` alone cannot change the selected name. The builder writes the host options into `ScenarioInfo.Options` before serialization. In `moho/sim/CArmyImpl.cpp` the nonhuman army type comes from `AIPersonality`. Preserve the selected package AI and its options.

## Acceptance and faults

### Checks before a full match

| Trial | Required observation or rejection |
| --- | --- |
| Package | Resolve all four paths through the intended mounts. Compile the new Lua files with the engine dialect. Reject a missing file, script diagnostic, unapproved resolution, or a mismatched digest. |
| Metadata | Load `ScenarioInfo` through `WLD_LoadScenarioInfo`. Evaluate the save with `SCR_LuaDoScript` after the data initializer in its own table. Require both calls to the script runner to succeed. Compare fields, types, exact army names, and positions. Reject duplicate keys before evaluation can collapse them. |
| Terrain | Require full `CWldMap::MapLoad` success with `previewOnly` false. Compare dimensions, water flag, heights, and prop count. Reject a blocking start, missing type, or resource off the grid. |
| Missing configuration | An absent scenario can yield a non-null empty failure string. Missing `Configurations.standard.teams` yields `NoConfig` in the builder. Reject either and discard partially changed config and roster objects. |
| Missing start | Delete or rename the second start in a negative input. Reject the army-to-marker mismatch before play, even if launch construction succeeds. |
| Roster overflow | Three occupied slots on this duel produce `StartSpots`. A single out-of-range key 3 can evade the count check. Reject every key outside 1 through 2 independently. Reject empty player lists and a missing local participant. |
| Sparse roster | Remove the computer and move the local human to slot 2 with `StartSpot` 1 for a builder-only test. Expect one army named `ARMY_2`. Its eventual `ArmyIndex` would be 1. |
| Extras | Add `ARMY_17` and `NEUTRAL_CIVILIAN` as a space-separated pair and two army records with empty initial groups. With `CivilianAlliance` equal to `"none"` expect two launched armies in a direct builder test. This token is outside the 3840 lobby choices. With `"neutral"` expect four, with both extras appended in order and no new sources. |
| Invalid resource | Reject a repeated marker name, unknown type, false resource flag on a declared deposit, fractional size, or overlapping proposed buildings. Never rely on the binding to correct bad metadata. |

For an isolated script test use a fresh Lua environment with a test double for `import`. Accept only the module paths listed above. Return tables whose relevant functions record each name and argument list. Evaluate the new map script. Require the two callbacks to be callable and the recorded gameplay call list to be empty. Invoke `OnPopulate` once, followed by `OnStart` with a distinct dummy table. The full-map list must contain only `InitializeArmies` with zero arguments. The cropped variant must add exactly one subsequent `SetPlayableArea` call with arguments `"AREA_1"` and false. Repeat in a second fresh environment. Fail on missing imports, unexpected calls, exceptions, or changed argument types. This test verifies the authored script in isolation. Keep test doubles outside every gameplay mount.

### Session checks with the retained packages

These are proposed tests for the generated package. Run the base duel first, with ordinary startup switches. Exclude `/noinitialunits`, `/nomass`, and `/noprops`. A warning from `SetupSession`, `OnCreateArmyBrain`, `BeginSession`, or prebuilt initialization can survive into a running session. Treat each callback error as failure. Keep observations external to the authored map.

1. At initial population verify that `ListArmies()` gives the ordered pair in the fixture. Check `GetArmyBrain(army)` and its `GetArmyStartPos()` for each. Expect x and z of 48 and 128 for West, 208 and 128 for East. Confirm one commander of the selected faction per side at its start before movement, opposite alliances, and no extra army. Inspect live units independently of the brain's position.
2. At a safe simulation boundary inspect `Sim::GetResources()` and its const `GetDeposits()`. Compare the multiset of `depositType` and `footprintRect` to all 14 authored resources. Expect type 1 for mass and 2 for hydrocarbon. Record any package filtering or movement. A different count needs a diagnosed cause. With one seat vacant, measure the result separately.
3. With a legal builder, complete a mass extractor and hydrocarbon power structure on matching sites. Try each restriction on a vacant ordinary site and the opposite deposit type. Expect those placements to fail. Check the live economy before and after completion with `GetEconomyIncome` for `MASS` and `ENERGY`. Control for other production changes. A placement query alone cannot prove construction or output.
4. Confirm that the AI starts production, uses resources, and can send land units toward the opposing base. Observe movement across the center and a legal attack. Run to a rules-determined result. Record tick, army, first failed action, and diagnostics if play stalls. Repeat with swapped seats to distinguish a bad site from a faction or AI problem.
5. Test the named-area variant, optional graph, civilian modes, prebuilt setting, and a no-rush interval in separate runs. Compare the same revision, agreed settings, seed, and order stream in [replay checks](replay.md). Recheck lobby selection and preview in the intended client. Success in this duel covers this package and launch only.

The native probes are defined in `moho/sim/SimLuaFunctions.cpp`, `moho/sim/SimLuaGetters.cpp`, `moho/ai/CAiBrainLuaGetters.cpp`, `moho/resource/IResources.h`, and `moho/resource/ResourceDeposit.h`. See [occupancy and placement](terrain.md#occupancy-and-placement) for the building tests.
