# Terrain and resource queries

This reference uses the engine revision and file units in [Map loading and terrain queries](map-contract.md). All source paths in this page start at `src/moho` unless specified. Engine functions below are in `moho`. Type definitions live in `sim/STIMap.h`, `sim/SFootprint.h` and `sim/Sim.h`.

## Lua interface

The native declarations use `int cfunc_NameL(LuaPlus::LuaState* state)`. Replace `Name` with the symbol in the table. The bindings check the argument counts shown. Use finite coordinates in world units. Positive x advances through one row. Positive z selects the next row.

| Call | Native name | Result | Definition |
| --- | --- | --- | --- |
| `GetMapSize()` | `GetMapSize` | Two numbers, x cell count and z cell count | `sim/SimLuaGetters.cpp` 884 |
| `GetTerrainHeight(x,z)` | `GetTerrainHeight` | Ground at floating coordinates | `sim/SimLuaGetters.cpp` 924 |
| `GetSurfaceHeight(x,z)` | `GetSurfaceHeight` | Greater of ground and local water | `sim/SimLuaGetters.cpp` 980 |
| `GetTerrainType(x,z)` | `GetTerrainType` | Descriptor for one cell or nil if undefined | `sim/SimLuaGetters.cpp` 1103 |
| `GetTerrainTypeOffset(x,z)` | `GetTerrainTypeOffset` | Numeric `HeightOffset` or zero | `sim/SimLuaGetters.cpp` 1048 |
| `SetTerrainType(x,z,descriptor)` | `SetTerrainType` | Writes `descriptor.TypeCode` within the grid | `sim/SimLuaSetters.cpp` 118 |
| `SetTerrainTypeRect(rect,descriptor)` | `SetTerrainTypeRect` | Fills the clipped integer rectangle, excluding the upper endpoints | `sim/SimLuaSetters.cpp` 250 |
| `SetPlayableRect(x0,z0,x1,z1)` | `SetPlayableRect` | Truncates to integers and clips to map bounds. Raises an error for an empty result. | `sim/SimLuaSetters.cpp` 296 |
| `CreateResourceDeposit(type,x,y,z,size)` | `CreateResourceDeposit` | Adds a square deposit. No income parameter. | `sim/SimLuaFunctions.cpp` 3222 |
| `GetGameTick()` | `GetGameTick` | Current simulation tick as a float | `sim/SimLuaGetters.cpp` 465 |
| `GetGameTimeSeconds()` | `GetGameTimeSecondsSim` | Current simulation tick as a float times `0.1f` | `sim/SimLuaGetters.cpp` 429 |
| `GetSimTicksPerSecond()` | `GetSimTicksPerSecond` | 10 in the user VM | `sim/UserLuaSession.cpp` 822 |

## Ground and water

```cpp
std::uint16_t CHeightField::GetHeightAt(std::int32_t x, std::int32_t z) const
float CHeightField::GetElevation(float x, float z) const
moho::math::Vector3f CHeightField::GetNormal(float x, float z) const
moho::math::AxisAlignedBox3f CHeightField::GetBounds3D() const
float STIMap::GetElevation(std::int32_t x, std::int32_t z) const
float STIMap::GetSurface(float x, float z) const
bool STIMap::AboveWater(const moho::math::Vector3f& position) const
```

`sim/STIMap.cpp` lines 1275 to 1410, 1513 to 1577, 1881 to 1901, 2788 to 2808, 3061 to 3108 and 3400 to 3420 define the following rules.

* A field stores `X+1` by `Z+1` vertices. `GetHeightAt` clamps each integer coordinate to its nearest valid vertex and returns the raw word. Divide by 128 for world height.
* When the header scale differs from `1/128`, multiply each raw sample by `128 * scale`. Clamp the result into 0 through 65,535 and truncate before storage.
* For finite floating coordinates, take the floor of each axis. Clamp both the floor and its successor to the vertex limits. Interpolate the four scaled samples bilinearly with the original fractional parts. Call the native query to preserve simulation precision and rounding. The implementation uses `fa::BilinearHeight` in `src/legacy/math/X87Math.cpp` line 471.
* The normal uses heights half a cell away on each axis. Its direction before normalization is left minus right, 1, then top minus bottom. A flat field gives `(0,1,0)`.
* The height field's bounding box uses the top tier's ground range. The map's box can extend upward to include water. Neither box establishes a playable region after game scripts run.
* `STIMap::GetElevation` clamps integer vertices and applies water at the vertex. `GetSurface` samples fractions. `AboveWater` compares ground height strictly against local water height. Equal heights return false, independently of the input position's y.
* The engine uses -10,000 as the level at a point with no water. A disabled ocean can retain stored levels. `GetWaterElevation()` returns a stored value. `GetWaterElevationAt(x,z)` accounts for the enabled flag and any local water body. `STIMap::InstallWaterBodies` in `sim/STIMapWaterBodies.cpp` requires both scenario data and the `WaterBodies` simulation fix.

## Bounds and cell types

```cpp
bool STIMap::SetPlayableMapRect(const scfa::Rect2i& rect)
bool STIMap::IsPlayable(const moho::math::Vector3f& position) const
bool STIMap::IsWithin(const moho::math::Vector3f& position, float border, bool wholeMap) const
LuaPlus::LuaObject STIMap::GetTerrainType(std::uint32_t x, std::uint32_t z) const
bool STIMap::IsBlockingTerrain(std::uint32_t z, std::uint32_t x) const
```

The initial playable rectangle is `[0,X)` by `[0,Z)`. A new rectangle clips both ends of both axes. A failed update leaves the old rectangle intact. `IsPlayable` truncates x and z toward zero before applying the half-open test, so -0.75 can select cell zero. `IsWithin` uses floating bounds expanded by the border. The whole-map test rejects contact with the upper limit. The playable-rectangle test permits contact. See `sim/STIMap.cpp` lines 2325 to 2359, 2426 to 2517 and 3075 to 3082.

A type file must expose `TerrainTypes` as a table of descriptors with `TypeCode`. Give each code a distinct value in 0 through 255. The loader converts codes to bytes and remembers true `Blocking` values. A later descriptor for the same code can leave the earlier blocking flag set. `HeightOffset` is an independent query. Ground sampling does not add it.

`GetTerrainType` truncates coordinates before unsigned conversion. Out-of-bounds cells use type 1. `IsBlockingTerrain` takes **z first** and treats out-of-bounds cells as blocked. Waterfall cells can report the first blocking type. See `sim/STIMap.cpp` lines 2524 to 2563 and 2632 to 2772.

## Occupancy and placement

```cpp
EOccupancyCaps STIMap::OccupancyCapsOfFootprintAt(const SOCellPos& pos, const SFootprint& footprint) const
EOccupancyCaps OCCUPY_MobileCheck(const SFootprint& footprint, const STIMap& map, const SOCellPos& pos)
bool OCCUPY_Check(STIMap& map, const RUnitBlueprint& blueprint, const SCoordsVec2& worldPos,
    ISimResources& resources, SOccupationResult& dest)
bool func_LocationIsFree(const RUnitBlueprint& blueprint, COGrid& grid,
    const SCoordsVec2& pos, SOccupationResult& dest)
```

`sim/SFootprint.h` lines 24 to 44 define the occupancy bits. Land uses 1, seabed 2, submerged 4, water 8, air 16 and orbit 32. `OC_ANY` is 255. `sim/STIMap.cpp` lines 2568 to 2626 and 3167 to 3288 define the terrain tests.

1. Convert a center to a footprint origin by subtracting half the corresponding extent, then applying `lrintf` to each coordinate.
2. The single-cell query checks the origin for bounds, blocking and falls. It uses the four corner heights. The full mobile check tests blocking at each vertex index through both far endpoints. An endpoint on the outer limit can therefore fail the full test.
3. For each covered vertex, depth is water minus ground. If the shallowest depth is below `mMinWaterDepth`, clear water, submerged and seabed. If the deepest exceeds `mMaxWaterDepth`, clear land and seabed. Equality passes the respective test.
4. When `mMaxSlope` is nonzero, compare the greatest height difference on horizontal or vertical adjacent edges with that limit. Greater differences clear land and seabed.
5. Occupied cells can further remove layers. The terrain test has no knowledge of all current units. Use the live grid query to decide placement.

For structures, `sim/STIMap.cpp` lines 3516 to 3725 and 3946 to 4026 apply these rules.

* Check the skirt against the map after rounding the lower bounds down and upper bounds up. For area flatness sample the inclusive integer rectangle and compare the height range with `Physics.MaxGroundVariation`.
* With `Physics.FlattenSkirt`, sample the perimeter one cell outside the rectangle. Let `p = ceil(minimum)`. Test `max(maximum - p, p - minimum) <= MaxGroundVariation`. A flatness failure removes land and seabed.
* Begin with `Physics.BuildOnLayerCapsMask`. Water above the sampled minimum removes land. A maximum above `water - mMinWaterDepth` removes seabed, submerged and water. A footprint touching a fall fails.
* `RULEUBR_OnMassDeposit` and `RULEUBR_OnHydrocarbonDeposit` require a matching deposit and building footprint with one rectangle enclosing the other. The engine's `/nomass` switch disables the mass requirement. With ordinary restrictions a positive-area overlap with the expanded deposit blocks placement.
* A blocking unit under the snapped skirt rejects the structure. The grid also filters terrain and water layers. An empty layer mask fails.

## Deposits and income

`CreateResourceDeposit` takes `Mass` or `Hydrocarbon` and a numeric size truncated to an integer on both axes. `CSimResources::AddDepositPoint` rounds the center minus half the size with `fa::RoundToInt` on each axis. The other corner adds the size. `AreaHasDeposit` adds a margin of 0.5 for mass or 1.5 for hydrocarbon. Edge contact alone is insufficient. See `resource/CSimResources.cpp` lines 23 to 108, 310 to 318, 385 to 412 and 475 to 504.

The map editor records `resource`, `size` and `amount` metadata in `src/editor/tools/EdMarkers.cpp` lines 76 to 86 and 216 to 218. The deposit binding consumes size. No observed production rate follows from a marker's amount. A session can also filter markers before depositing them. Test income per tick with the active blueprint and rules.

## Synthetic regression cases

Use an independent grid of 4 by 2 cells. For every vertex let the raw word be `128 * (x + 2*z)`. Enable water at 2. These cases use the native API directly and need no authored map data.

| Probe | Expected result |
| --- | --- |
| Field dimensions | 5 columns and 3 rows |
| `GetHeightAt(-1,7)` | 512 raw |
| Field elevation at `(0.25,0.5)`, `(-0.25,0.5)`, `(5,3)` | 1.25, 1, 8 |
| Surface at `(0.25,0.5)` | 2 |
| `AboveWater` at `(2,100,0)` and `(3,0,0)` | False, true |
| Initial playable test at `(-0.75,0,0)`, `(4,0,0)`, `(0,0,2)` | True, false, false |
| Set rectangle `(1,-2,7,2)`, then `(2,0,2,1)` | First passes, second fails. Cell `(0,1)` stays outside and `(3,1)` stays inside. |
| Single-cell land footprint at `(0,0)` with minimum depth 0 and maximum depth 2 | At slope limits 2, 1.5 and 0 the masks are 1, 0 and 1. With slope 0 and maximum depth 1.5 the mask is 0. |
