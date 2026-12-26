# Footprints, motion, and placement

Paths start at `src/moho/` in `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Native comparisons here use binary32 and the engine's floating point mode. These are rules of the reader. The set, order, dimensions, and thresholds of another game's footprints remain separate evidence requirements.

## Register named path footprints

Before registering mobile units, call the Core global `SpecFootprints` with one dense array indexed from 1. Each row is a table. Calls append to the loader's rules object. The function returns no values. Use positive integral cell counts and finite numeric limits. The following table gives the input consumed by `sim/SimLuaFunctions.cpp` lines 285 to 365 and 695 to 702 and `path/SNamedFootprint.h`.

| Key | Source value | Native result |
| --- | --- | --- |
| `Name` | String | Case-sensitive identity. A missing string can become empty. Reject empty or repeated names in the package. |
| `SizeX`, `SizeZ` | Integers 1 through 255 | Unsigned byte per axis |
| `Caps` | Integer bit mask | Unsigned byte |
| `MinWaterDepth`, `MaxWaterDepth`, `MaxSlope` | Optional numbers | Float per key, initially zero |
| `Flags` | Optional integer | Signed byte, initially zero. Bit 1 with mask 0x01 ignores structures in the terrain occupancy filter. |

The index is the list length before insertion. A duplicate name warns and leaves the earlier row intact. The next unique row consumes the next contiguous zero-based index. The path constructor expects this exact order and creates one cluster map per entry. See `path/PathTables.cpp` lines 3633 to 3656.

The occupancy mask is a sum of distinct bits. Land is 1, seabed 2, submerged 4, water surface 8, air 16, and orbit 32. `OC_ANY` is 255. It requests a terrain calculation at specific callers. The `ELayer` enum's `LAYER_All` is 127. See `sim/SFootprint.h` lines 16 to 45 and `entity/ELayerTypeInfo.cpp` lines 57 to 65.

**Entity input uses a different layout.** `Footprint` and `AltFootprint` are nested tables with `SizeX`, `SizeZ`, `MaxSlope`, `MinWaterDepth`, `OccupancyCaps`, and `Flags`. The reflected key is `OccupancyCaps`. No field for `Name`, `Index`, `Caps`, or `MaxWaterDepth` exists in this nested reader. The C++ object does contain a maximum depth. Its member archive reader and writer also omit that member. Verify restoration of effective thresholds independently. See `sim/SFootprintTypeInfo.cpp` lines 66 to 117, `sim/SFootprint.h` lines 35 to 45, and [the field catalog](catalog/blueprint-fields.tsv).

## Resolve a unit

The following sequence follows `entity/REntityBlueprint.cpp` lines 90 to 95 and 128 to 152 and `resource/blueprints/RUnitBlueprint.cpp` lines 41 to 104, 196 to 238, 396 to 519, and 610 to 612.

1. For each zero X or Z size in either footprint, take the ceiling of the corresponding entity extent and narrow to an unsigned byte. Keep computed sizes within 1 through 255.
2. `Physics.MaxSpeed` equal to zero forces `RULEUMT_None`. Otherwise a negative `MaxSpeedReverse` becomes `MaxSpeed`. Zero `AttackElevation` takes `Elevation`.
3. For a non-None primary motion, overwrite the primary caps from the table and set flags to zero. Resolve a named footprint only when any of the low four bits is set.
4. Filter named rows by **equal** caps. Minimize `max(abs(dx), abs(dz))` where the differences are in cell counts. The first row at the best distance wins. Name, slope, depth, and flags never break a tie. Success replaces the entire footprint with the chosen record's base values. A miss leaves a null resolved pointer. Validate that every required lookup succeeds. See `sim/RRuleGameRules.cpp` lines 1273 to 1299.
5. With no alternate motion, copy the primary footprint and resolved pointer to the alternate. Otherwise set alternate caps and flags from its motion. **The primary mask** controls whether to search for an alternate. A failed alternate search copies the primary values and pointer. Without a search the alternate retains its own data after the mask update.
6. For primary None, use the low byte of `Physics.BuildOnLayerCaps` on the primary footprint. A seabed bit and zero maximum depth together set that depth to the largest finite float. This branch skips both named searches.
7. Clamp each positive skirt offset to zero. Raise each skirt size to at least the resolved primary cell count. Zero `CatchUpAcc` takes the greater of `MaxAcceleration` and `MaxBrake`. Negative `BackUpDistance` becomes three times entity `SizeZ`.
8. Air motion sets `Air.CanFly`. A zero `MaxAirspeed` on a flier takes `MaxSpeed`. Zero `MinAirspeed` takes `MaxAirspeed`. Zero `StartTurnDistance` takes three times `SizeZ`.

| Motion suffix after `RULEUMT_` | Code | Initial mobile caps |
| --- | --- | --- |
| `None` | 0 | Static branch |
| `Land` | 1 | 1 |
| `Air` | 2 | 16 |
| `Water` | 3 | 8 |
| `Biped` | 4 | 1 |
| `SurfacingSub` | 5 | 12 |
| `Amphibious` | 6 | 3 |
| `Hover` | 7 | 9 |
| `AmphibiousFloating` | 8 | 9 |
| `Special` | 9 | 0 |

`IsMobile` tests for any motion other than None. The unit constructor attaches motion, a navigator, and steering for codes 1 through 8 only. Air uses its own navigator. Other codes take the occupation branch unless categories include `FERRYBEACON` or `UPGRADE`. Either alternate-footprint flag selects the alternate at `Entity::GetFootprint`. See `unit/core/UnitGuard.inl` lines 524 to 537 and `entity/Entity.cpp` lines 2829 to 2838.

## Test terrain and occupation

At `SFootprint::ToCellPos` subtract half the size on each horizontal axis, run `lrintf`, then narrow to a signed 16-bit cell coordinate. Validate representability before narrowing. The footprint spans that many cells beginning at the resulting origin. Height sampling includes the far vertex. `GetSkirtRect` uses the rounded lower corner of the primary footprint plus the skirt offset, then adds the skirt size. A zero skirt size uses the footprint span on that axis. See `sim/STIMap.cpp` lines 3265 to 3288 and `resource/blueprints/RUnitBlueprint.cpp` lines 655 to 685.

The following tests apply at `OCCUPY_FootprintFits`. See `sim/STIMap.cpp` lines 437 to 515, 2568 to 2625, and 3167 to 3377.

* With `OC_ANY` and maximum dimension 1, test the origin for bounds, terrain blocking, and waterfall. Sample the four corners. Larger footprints call `OCCUPY_MobileCheck`. Require a nonnegative origin and far vertex at most the last vertex on each axis. That path tests blocking terrain in the inclusive vertex loop and rejects a footprint touching a fall.
* Start with the footprint caps. At each sampled vertex depth is water elevation minus the unsigned height word divided by 128. Use the water body elevation at each vertex when present. The single plane path uses -10000 when water is disabled.
* If the shallowest depth falls below `MinWaterDepth`, remove bits 2, 4, and 8. If the deepest exceeds `MaxWaterDepth`, remove bits 1 and 2. If `MaxSlope` is nonzero and any horizontally or vertically adjacent height difference divided by 128 exceeds it, remove bits 1 and 2. Equality passes each threshold.
* Supplying a concrete mask skips this terrain calculation in `OCCUPY_FootprintFits`. The occupancy filter still applies. Unless flag 0x01 is set, occupied or out-of-bounds terrain removes bits 1 and 2. Occupied or out-of-bounds water removes bit 8 regardless of that flag. Single cells use a bit test and larger spans use a rectangle query. `OCCUPY_HoverFootprintFits` first computes mobile caps and, for input `OC_WATER`, removes the submerged bit before filtering.

## Test construction

Use `func_LocationIsFree` for its placement contract. Distinguish that result from a successful path query. `sim/STIMap.cpp` lines 3516 to 3725 and 3946 to 4026 give the branches.

1. A mobile blueprint runs `OCCUPY_MobileCheck`, snaps with `COORDS_GridSnap`, and needs a nonzero layer. Test the final footprint against terrain and water occupation with `GetRectOr`. That path has no ignore-structures flag test.
2. Static placement uses `COORDS_ToWorldPos` with the primary footprint. Reject an out-of-bounds skirt using floors of the lower edges and ceilings of the upper edges. For flatness sampling convert coordinates to integers by truncation and use clamped elevations.
3. Without `FlattenSkirt`, compare the inclusive skirt's maximum minus minimum against `MaxGroundVariation`. With it, sample the perimeter one cell outside. Use the greater of `max - ceil(min)` and `ceil(min) - min`. Excess variation removes land and seabed from `BuildOnLayerCaps`.
4. Water above the sampled minimum removes land. A sampled maximum above water elevation minus the primary minimum depth removes seabed, submerged, and water. Reject an empty layer set or a waterfall intersection.
5. `RULEUBR_OnMassDeposit` and `RULEUBR_OnHydrocarbonDeposit` test for their resource in the footprint grid rectangle. The mass branch has a `/nomass` exception. Record the actual launch flags. The default branch, including `RULEUBR_Bridge` at this switch, rejects either deposit in the skirt.
6. Static placement rejects a blocking unit in the snapped skirt and tests `GetRectNeg` for the footprint on terrain and water. Require at least one layer remaining. Commands and scripts can impose additional restrictions.

### Explicit rectangles and platforms

Reflection handles `Physics.OccupyRects` and `Physics.RaisedPlatforms` as flat float vectors. The consuming declarations group the same storage into records. Require complete groups and check the loaded native records. A table of named records has the wrong shape. See `resource/blueprints/RUnitBlueprintNestedTypeInfo.cpp` lines 530 to 548 and 730 to 741 and `resource/blueprints/RUnitBlueprint.h` lines 134 to 159 and 217 to 218.

* Each rectangle has four floats in order, center offsets X and Z followed by half sizes X and Z. Each edge rounds with `floor(value + 0.5)`. The low edge uses offset plus position then subtraction. The high edge adds half size to position before adding offset. Without rectangles occupation uses the current footprint. Release uses the blueprint's primary footprint. Compare the occupied cells again after destruction. See `unit/core/Unit.cpp` lines 619 to 624 and `unit/core/UnitFormationOccupy.inl` lines 467 to 524.
* Each platform has four triples in **X, Z, Y** order, low-low, high-low, low-high, high-high in X and Z. Keep both spans positive. The first inclusive match returns a bilinear y value, interpolating along z first. The lookup adds unit x and z to the bounds. No match returns zero. See `unit/core/UnitInterface.inl` lines 169 to 192.

## Independent test vectors

| Input | Predicted result |
| --- | --- |
| Named land rows `a` 1 by 3 then `b` 3 by 1, each caps 1. Request 2 by 2 with caps 1 and name `b`. | `a` wins at distance 1. Reversing registration selects `b`. |
| Duplicate `a` followed by a unique `c` after the original two rows | The duplicate is skipped. `c` gets index 2. |
| Land motion with speed 0 and build layers seabed | Motion becomes None. Caps become 2. A zero maximum depth becomes the largest finite float. |
| Unit at X 3, Z 4 with footprint 1 by 1 and nearest-even rounding | Origin is (2,4). Both inputs are halfway between adjacent cell origins. |
| One unblocked cell, caps 9, flat height word 128, water 1, minimum and maximum depth zero | Both bits survive. Water 1.125 leaves 8. Water 0.875 leaves 1. |
| Same depth-zero cell with terrain occupied and water free | Mask becomes 8. Flag 0x01 restores 9. Occupying water too leaves 1 with the flag. |
| Dry land, maximum edge change 16 height units, slope limit 0.125 | Land survives equality. At 17 units land fails. A limit of zero disables this slope comparison. |
