# Map loading and terrain queries

This contract covers the Windows x64 headless reader at `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Paths below start at `src/moho` unless stated otherwise. [The map index](maps.json) records the separate observations on installed files. Only the synthetic tests below use point samples.

## Selection and launch

The client supplies a virtual scenario path under `GameOptions.ScenarioFile`. Verify the path against the local package catalog before loading. A scenario can execute code. The engine reads a fresh environment for each scenario. It runs `/lua/dataInit.lua` followed by the selected scenario in that environment. Missing files or a missing `ScenarioInfo` yield nil. A top-level `version` belongs to the environment. `ScenarioInfo.map_version` is a separate optional field.

The following declarations use the `moho` namespace.

```cpp
LuaPlus::LuaObject WLD_LoadScenarioInfo(const fa::string& scenarioFile, LuaPlus::LuaState* state)
SLaunchBuild BuildLaunchInfo(const LuaPlus::LuaObject& gameConfig, ILaunchParticipants& participants,
    std::int32_t seed, bool isMultiplayer, LuaPlus::LuaState* state,
    std::span<const SLaunchCarried> carry = {})
```

Sources cover `sim/CWldSession.h` line 993, `sim/WldScenarioInfo.cpp` lines 14 to 40 and `net/LaunchInfoBuilder.h` and `.cpp` lines 271 to 541.

| Input | Effect |
| --- | --- |
| `ScenarioInfo.map` | Becomes `SLaunchBuild.mapName`. A successful build alone gives no file validation. |
| `ScenarioInfo.save`, `script`, `size` | Companion paths and ordered cell counts for x and z. The engine editor reads them in `src/editor/doc/EdDocument.cpp` lines 129 to 155. |
| `GameMods`, `GameOptions` | The builder serializes the mods separately. It assigns game options to `ScenarioInfo.Options` before serializing the scenario. |
| `Configurations.standard.teams` | A missing value yields `NoConfig`. The first team with a case-insensitive `name` of `FFA` contributes its `armies` in Lua iterator order. Other team lists contribute no slots to this builder. |
| `PlayerOptions[k]` | A valid one-based key selects the army at position `k`. The builder assigns `ArmyName`, then sorts entries by key. `StartSpot` does not select that name. More entries than FFA slots yields `StartSpots`. Validate key ranges independently because a sparse high key can escape the count check. |
| Empty `PlayerOptions` | The builder inserts one default computer army. A local human participant or observer must still exist. |
| `GameOptions.CivilianAlliance` | A string other than case-insensitive `none` enables extra armies under `Configurations.standard.customprops.ExtraArmies`. The builder splits the string on spaces, then appends nonhuman civilian armies after the player list. |
| `Human`, `OwnerID`, `PlayerName`, `Observers` | The builder assigns client and command source indices to human participants and observers. Without a local participant it throws. Limits are 256 clients and 255 command sources. Source 255 means absent. |

A successful launch description gives neither lobby eligibility nor a match result. Test the scenario independently under the intended mod, hooks, options and peer revision. In `sim/CWldSessionLoaderImpl.cpp` lines 156 to 184 and 294 to 340 the engine can load the map concurrently with other initialization. It accepts a loaded map only on success.

## Map file

The stream uses little-endian fields without alignment padding. `u8`, `u16`, `u32` and `i32` carry the indicated bit widths. `f32` is a binary32 float. `S` is a NUL-terminated byte string. `W` is a NUL-terminated sequence of 16-bit units. A blob is a `u32` byte count followed by exactly that many bytes. Counts in the tables refer to records except where a byte count is explicit. Use finite numbers and nonnegative counts.

```cpp
bool CWldMap::MapLoad(scfa::StrArg mapName, LuaPlus::LuaState* state,
    bool previewOnly, CBackgroundTaskControl& loadControl)
bool RWldMapPreviewChunk::Load(scfa::BinaryReader& reader, CBackgroundTaskControl& loadControl)
bool CWldTerrainResHeadless::Load(scfa::BinaryReader& reader, LuaPlus::LuaState* state,
    CBackgroundTaskControl& loadControl)
bool CWldProps::Load(scfa::BinaryReader& reader, CBackgroundTaskControl& loadControl)
```

Use a value-initialized `CWldMap{}` and `CBackgroundTaskControl{}`. The latter disables progress callbacks. `MapLoad` resets the existing resources and resolves the virtual path. It returns false on open failure, a mismatched signature, a failed stage or `BinaryReader::PrematureEOF`. Check its return value. A preview handle alone is insufficient. The headless reader needs no graphics device. A graphical client can require valid texture data even for a preview.

### Header and preview

Read in this order. See `sim/CWldMap.cpp` lines 338 to 425 and 574 to 654, `sim/MapFileLimits.h` and `src/scfa/core/streams/BinaryReader.cpp` lines 27 to 127.

| Record | Fields in order |
| --- | --- |
| File | `u32 0x1A70614D`, `u32 2` |
| Preview header | `u32 0xBEEFFEED`, `u32` preview version. Use version 2 for a bounded preview. |
| Preview fields for version 1 or higher | Two `f32` dimensions, `W` name, `u32` entry count, that many `u32` tag and `u32` value pairs |
| Preview for version 2 or higher | One blob. The headless reader accepts an empty payload. |
| Terrain header | `u32` terrain version `v`, `u32` width `X`, `u32` depth `Z`, `f32` scale |

An absent preview magic rewinds four bytes. With a missing header or a preview version below 2, the preview consumes the remainder. A full map needs a following terrain header. `previewOnly` stops after the preview. The reader rejects terrain versions below 51. Both dimensions must fall within 1 through 16,384. Check the available stream length before allocating any variable record. The engine checks large allocations against remaining bytes and detects truncated small reads during decoding.

### Terrain format 60

The following records complete the observed format after the terrain header. Read left to right and top to bottom. See `sim/WldTerrainResHeadless.cpp` lines 53 to 251 and 634 to 810. This table describes the headless stream. Visual decoding remains the responsibility of the graphics client.

| Record | Fields in order |
| --- | --- |
| Ground | `(X+1) * (Z+1)` unsigned `u16` samples, x varying fastest. The engine loads `/lua/TerrainTypes.lua` and updates bounds and error grids at this point. |
| Environment | One `u8`, then three `S` fields for shader, background and sky. An `i32` count precedes pairs of `S` fields. |
| Lighting | 23 `f32` values |
| Water | One `u8` enabled flag, then three `f32` elevations for surface, deep and abyss |
| Water appearance | 20 `f32`, two `S`, four `f32`, then four records of two `f32` and one `S` |
| Wave generators | `i32` count, then two `S` and 17 `f32` per record |
| Contours and palette | One `i32`, five `u32` and one `f32` |
| Layers | 19 records of `S` followed by `f32` |
| Decals | Two `u32` counters, then a third `u32` for the actual loop count. Each decal has two `i32`, an `i32` name count, names, 11 `f32` and one `i32`. Each name has an `i32` byte length followed by those bytes. |
| Decal groups | `u32` count, then an `i32` index, one `S`, an `i32` member count and that many `i32` members per group |
| Legacy records | Two discarded `u32`, then an `i32` count. Each record starts with an `i32` byte length. Skip exactly that many bytes. |
| Stratum and water sheets | Two blobs, then an `i32` count and that many water blobs |
| Water masks | Three byte arrays of `floor(X/2) * floor(Z/2)` bytes each |
| Terrain types | `X * Z` bytes, one code per cell, x varying fastest |
| Sky | 64 bytes, two `S`, `i32` cloud count, 40 bytes per cloud, three `S`, four `f32`, one `S`, one `i32` and 80 bytes |
| Cartographic batches | `i32` count, then two `S`, an `i32` count and 36 bytes per decal in each batch |
| Props | `u32` count, then `S` blueprint path and 15 `f32` per prop. The fields describe a position, three orientation rows and three ignored values. See `sim/CWldMap.cpp` lines 188 to 238. |

The headless loader branches on earlier formats as follows. These differences follow source inspection. Installed candidates exercised format 60 only.

| Versions | Difference |
| --- | --- |
| 51 | Each wave generator has 13 floats. |
| 51 to 52 | Two more `S` fields follow the terrain type grid. |
| 51 to 53 | Omit the initial environment byte. Layer data is `S`, `u32`, five groups of two `S` and two `f32`, then two `S`, one `f32` and one `u32`. An `i32` count precedes the stratum blobs. |
| 51 to 54 | Replace the count and environment pairs after the three environment strings with one `S`. |
| 51 to 55 | Omit the contour integer and palette. |
| 51 to 56 | Omit the float after the palette. |
| 51 to 57 | Omit the sky record. |
| 51 to 58 | Omit the cartographic batches. |
| 59 | Each cartographic batch starts with one `S`. |

### Synthetic file checks

A version 2 preview with empty name, zero entries and an empty blob places the terrain version at offset 34. Count the first byte as zero. The dimensions start at offsets 38 and 42. Scale starts at 46. Sample bytes start at 50.

| Dimensions | Sample bytes | Type bytes | Bytes per water mask |
| --- | --- | --- | --- |
| 2 by 1 | 12 | 2 | 0 |
| 256 by 256 | 132,098 | 65,536 | 16,384 |

Negative tests include a shortened blob, a side of zero or 16,385, version 50 and a prop count with no following records.

[Terrain query rules and synthetic cases](terrain.md) cover simulation semantics.
