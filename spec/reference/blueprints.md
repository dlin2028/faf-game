# Blueprint registration and type catalog

This reference describes `scfa-re` at `3478e1617c8d20e97d5ec1789c58b70ebf759406`. C++ paths start at `src/moho/` unless stated otherwise. The catalog describes native fields available at this revision. Reachability, input values, package precedence, script-only fields, and intended game behavior need separate evidence for each launch profile.

## Catalog files

* [Field declarations](catalog/blueprint-fields.tsv) contains 446 rows across 35 types. Each row gives the declaring owner, exact reflected key, reflected type, native member, source path, and declaration line. A final line number identifies a later key rename. Use `key` in input tables. The owner and member locate readers in C++. Strip the `moho::` prefix to find a nested owner. `RUnitBlueprintWeapon.IgnoreIfDisabled` appears twice for the same member at `resource/blueprints/RUnitBlueprintNestedTypeInfo.cpp` lines 1572 and 1680. Supply it once.
* [Enum options](catalog/blueprint-options.tsv) contains 71 tokens across nine types. The integer is in decimal. The last two columns locate a separate numeric definition when the registration uses a constant. A token is an available native value. For example, a capability constant alone establishes neither command authorization nor the balance rules for that command.
* Both files are UTF-8 TSV with one header and LF rows. Verify them from this repository with `node tools/blueprint-catalog.mjs ../scfa-re spec/reference/catalog --check`. The tool checks direct field registrations in the listed descriptors, special helpers, renames, type closure, and the known duplicate. It does not interpret game files, evaluate scripts, or discover runtime extensions.

## Scope of the FAF 3840 observation

The [T01 access trace](dependencies.md) reports `/props/defaultwreckage/defaultwreckage_prop.bp` under `/game`, alongside separate mesh and texture accesses. This was the sole blueprint path under that provider. The [T02 registry](fixtures/T02/registry.tsv) has 1,633 non-mesh entries. Omitting the prop archive removed one of them. A file can register several records, modify another table, or contribute no final record. Count effective registrations separately, including generated mesh records.

For a standalone package account for both providers. For the wreckage input, trace its resulting prop ID, registration index, script, reclaim state, collision, and model. Compare a destruction followed by a reclaim against a control that never creates the prop. Record entity IDs, remaining resources and disappearance tick. For every unit, prop, or projectile crossing provider roots, resolve its mesh and first usable model through [Models](models.md). Test the active skeleton even if the entity blueprint came from `/faf`. An access alone leaves simulation relevance open. Repeat the inventory after changing the map, active packages, or launch mode.

## Build the rules table

The rules constructor creates a Lua state with Core bindings, deserializes `__active_mods` or supplies an empty table, and executes `/lua/RuleInit.lua` under a loader context. The constructor then publishes categories and resolves build restrictions. Complete registration before returning. A successful outer call alone is insufficient evidence of successful registration. See `sim/RRuleGameRules.cpp` lines 742 to 794 and 891 to 930 and `sim/SimPrivate.h` lines 959 to 968.

The package owns discovery, inheritance, patch application, dependencies, and ordering. These calls accept **finished tables**. No automatic scan of a particular `.bp` tree, filename-derived unit ID, `Merge` operation, parent-name lookup, or stock class hierarchy follows from this constructor. An independent implementation can build immutable records in memory. Preserve the measured effective order, identity, absent keys, array order, and final values. For a local authored profile, use an explicit ordered manifest. Expand parent references before registration, reject cycles, and materialize separate nested tables per blueprint. Never depend on table iteration or filesystem order.

Call `SpecFootprints` as specified in [Footprints](footprints.md). Then call each required global below with one table. Calls return no Lua result. Use the literal function names. See `sim/SimLuaFunctions.cpp` lines 448 to 813, `sim/SimPrivate.h` lines 1013 to 1297, and `sim/SimFromLua.inl` lines 765 to 812.

| Function | Catalog owner | Inherited fields | Additional category |
| --- | --- | --- | --- |
| `RegisterMeshBlueprint` | `RMeshBlueprint` | `RBlueprint` | None |
| `RegisterUnitBlueprint` | `RUnitBlueprint` | `REntityBlueprint`, `RBlueprint` | `ALLUNITS` |
| `RegisterPropBlueprint` | `RPropBlueprint` | `REntityBlueprint`, `RBlueprint` | None |
| `RegisterProjectileBlueprint` | `RProjectileBlueprint` | `REntityBlueprint`, `RBlueprint` | `ALLPROJECTILES` |
| `RegisterEmitterBlueprint` | `REmitterBlueprint` | `REffectBlueprint` | None |
| `RegisterTrailEmitterBlueprint` | `RTrailBlueprint` | `REffectBlueprint` | None |
| `RegisterBeamBlueprint` | `RBeamBlueprint` | `REffectBlueprint` | None |

For inheritance see the corresponding `*TypeInfo.cpp` files in the field catalog and `src/scfa/core/reflection/ReflectionTypes.cpp` lines 733 to 812. Flatten the base fields before the owner's fields. Some effect descriptors repeat `BlueprintId`. Use a single identical key. `SNamedFootprint` inherits `SFootprint` in the reflection model. `SRuleFootprintsBlueprint` describes the rules container. The direct `SpecFootprints` input has its own keys.

### Identity, order, and export

1. Use a nonempty canonical lowercase `BlueprintId` with forward slashes. For an ordinary blueprint supply `Source` as the absolute VFS path of its source context. Reserve `BlueprintOrdinal` for the engine. Registration lowercases the map key before applying reflected input. Input can also set the ordinary string ID or integer ordinal inside the object. Mixed case and caller-supplied ordinals can therefore separate the map key, exported key, and ordinal slot.
2. Each ordinary kind has its own ID map. The first insertion assigns the current length of a **shared zero-based array** and appends the new object. This includes meshes, even if purely visual. Reusing a map key initializes its existing object again. Absent fields can retain earlier state. Earlier category bits remain. The shared Lua ID table can collide across kinds. Reject duplicate and ambiguous IDs in the finished manifest.
3. The ordinary path applies reflection, calls `OnInitBlueprint`, and merges the result into the input table. It publishes that table in `__blueprints` by both object ID and integer ordinal. `GetLuaBlueprint` reads the numeric entry. An ID lookup on an empty resource fails. A native lookup tries the exact key then a normalized lowercase forward-slash spelling where applicable. Generic entity lookup tries unit, projectile, then prop. `GetUnitBlueprintByName(name)` returns the unit's table or nil.
4. Effects use separate maps. The effect initializer builds fields directly without this ordinary ordinal assignment, merge, or publication. A beam effect is distinct from an entity delivering impact callbacks. Keep an effect in scope if code depends on its resolution, timing, handles, or downstream behavior. Establish this with a trace.
5. Export copies `__active_mods` and `__blueprints` into the receiving root state and builds fresh category userdata. Hold script state separately. A later edit to a Lua table does not reinitialize the native object. The rules-side copy can be released. Native rule checking consumes footprint data, the ordered blueprint list, identifiers, and counts. Preserve native checks unchanged. A matching registration count alone establishes no compatibility.

See `resource/blueprints/RBlueprint.cpp` lines 44 to 76 and 179 to 211, `sim/SimPrivate.h` lines 979 to 1185, `sim/RRuleGameRules.cpp` lines 181 to 229, 330 to 379, 907 to 945, 1242 to 1258, 1325 to 1421, and 1465 to 1507, and `sim/SimLuaGetters.cpp` lines 1171 to 1206.

## Convert fields

Use exact case. The reader uses a sorted name lookup. `Weapon` and `Economy.BuildableCategory` are singular keys containing arrays. The native member names `Weapons` and `BuildableCategories` are unsafe substitutes. The emitter keys `Texture` and `RampTexture` also have different internal names. See the catalog's rename lines and `src/scfa/core/reflection/ReflectionTypes.cpp` lines 733 to 749 and 848 to 883.

| Reflected type | Package representation |
| --- | --- |
| `fa::string` | String. Preserve case unless a specific consumer normalizes it. |
| `moho::RResId` | String. The lexical setter normalizes lowercase and slashes. Completion against `Source` is a separate action on selected fields. |
| `float` | Lua number rounded to binary32 in the native object. Author finite numbers. A native constructor can have a nonfinite sentinel such as an omitted weapon `MaxHeightDiff`. |
| `int`, `std::int32_t` | Signed 32-bit integer in range |
| `unsigned int`, `std::uint32_t`, `unsigned char` | Nonnegative integer in range for 32, 32, or 8 bits respectively |
| `bool` | Lua boolean |
| `fa::vector<T>` | Dense Lua indices 1 through N. Element i maps to native i minus 1. Use a fresh table for each vector. |
| Named record | Table keyed by the rows of the corresponding owner and its bases. `JamRadius` and `SpoofRadius` use `Min` and `Max`. `Vector4f` uses lowercase `x`, `y`, `z`, `w`. |
| Enum | Use a catalog token for a choice. For a mask, use a map of tokens to booleans or one string joining tokens with the vertical bar and no spaces. |

An enum table contributes every **truthy key**, including a key whose value is numeric zero. An empty selection produces lexical zero. The enum parser splits on vertical bars, accepts configured prefixes and named or numeric values, and ORs the terms. Use single choices for motion, shape, range, arc, restriction, and target type. Use masks for layers and command and toggle capabilities. After merge an enum can be a lexical name or decimal string. Preserve a separate canonical input record.

`SCR_LuaBuildObject` uses lexical conversion for scalars with a direct float path. It ignores unknown field names on these calls. A misspelled field can survive in Lua while a native default controls play. Indexed inputs resize the native sequence. Merge walks the resulting fields and indices, trimming surplus numeric entries. Invalid values can warn, leave a partial object, or raise a fatal error on the enum table path. Validate the input before use. Keep a separate allowlist and reader for each intentional script-only key.

See `lua/CScrLuaObjectFactory.cpp` lines 165 to 230, 622 to 666, 1077 to 1169, and 1449 to 1571, `resource/RResId.cpp` lines 73 to 96, and `src/scfa/core/reflection/ReflectionTypes.cpp` lines 937 to 952 and 982 to 1085.

## Initial values and derived state

Constructor values below are useful controls for an omitted-field test. Require explicit evidence for every active value. The linked source locations give the remaining defaults at the pin.

| Type | Selected defaults and derived behavior | Source under `resource/blueprints/` unless indicated |
| --- | --- | --- |
| Entity | Box, XYZ extents 1, collision offsets 0, shooter cap 3. A zero inertia product replaces all components with the sums of the two other squared extents times `0.083333336f`. A nonempty relative strategic icon name triggers lookup of four UI variants. | `src/moho/entity/REntityBlueprint.cpp` lines 32 to 77 and 128 to 169 |
| Unit | Empty capability masks, cap cost 1, selection priority 1, motion None, build layers Land, build rate 1, build distance 5, health and maximum 1, regeneration 0, armor `Default`, vision and water vision 10, display scale 1. Mesh and footprint derivation precede weapon indexing. | `RUnitBlueprint.cpp` lines 122 to 133, 150 to 264, 297 to 390, and 487 to 519 |
| Weapon | Damage and radius 0, rate 1, target type unit, recheck interval 3, lead enabled, target tracking radius 1, effective radius -1. Each element receives its owner and zero-based array index. | `RUnitBlueprint.cpp` lines 692 to 758 and 774 to 781 |
| Projectile | Collision shape None. Surface and entity collision tests enabled, gravity enabled, tracking disabled, velocity alignment enabled, initial speed 1, lifetime 15. | `RProjectileBlueprint.cpp` lines 59 to 124 |
| Prop | Display scale 1, health and maximum 1, reclaim mass and energy maxima 0. | `RPropBlueprint.cpp` lines 33 to 47 |
| Mesh | Each LOD initializes its paths in order. Record the first successful model and its skeleton as described in [Models](models.md). | `RMeshBlueprint.cpp` lines 203 to 226 and 250 to 281 |

## Categories and selection

The loader adds the ordinal to each nonempty string in `Categories`, the kind's additional category, and the object ID category. Each category is an ordinal set. Names are case-sensitive. `ParseEntityCategory` splits clauses on commas and terms on literal spaces. Intersect the **known** terms within a clause and union the clauses. Unknown terms are skipped. A clause with no known term contributes an empty set. Validate references, since one misspelling can broaden eligibility. This grammar also applies to each `Economy.BuildableCategory` entry. The post-registration pass unions those sets into the builder cache.

`EntityCategoryContains(category, value)` accepts an ID or entity. `EntityCategoryFilterDown(category, list)` preserves order and repeated matches in a dense result. `EntityCategoryCount` counts matching list entries. `EntityCategoryCountAroundPosition(category, list, center, radius)` uses live entities and strict squared distance in XZ, excluding the boundary. See `sim/SimLuaFunctions.cpp` lines 247 to 264, 393 to 445, 546 to 612, and 1165 to 1464, `entity/EntityCategoryLookupResolver.cpp` lines 63 to 99 and 200 to 245, and `resource/blueprints/RUnitBlueprint.cpp` lines 526 to 539.

For the native drag selection path, `SelectionMeshScaleX`, `Y`, and `Z` multiply box extents 1, 2, and 0 respectively. Intersecting units enter buckets by `General.SelectionPriority` with a minimum of 1. A unit under construction in `LOWSELECTPRIO` uses 6. The first nonempty bucket wins. A separate avatar path tracks positive `QuickSelectPriority`. Compare the ordered command subjects independently of visual brackets. See `ui/SelectionDragger.cpp` lines 441 to 476, `unit/core/UserUnitCore.cpp` lines 202 to 204 and 673 to 702, and `render/SelectionBracketRenderer.cpp` lines 304 to 319.

## Independent test vectors

* In a fresh rules object register mesh `m`, unit `u`, emitter `e`, projectile `p`, then prop `q`. Expect ordinary ordinals 0, 1, 2, 3 in that order excluding `e`. Check both keys for each ordinary table in the rules state. Verify numeric lookup after export.
* Give `u` categories `A` and `B`, `p` category `A`, and `q` category `B`. Expect `A B` to match only `u`, `A UNKNOWN` to match `u` and `p`, and `UNKNOWN` to match nothing. `A B,q` matches `u` and `q`. Filtering [`q`, `p`, `q`, `u`] by `B` yields [`q`, `q`, `u`].
* Enable `RULEUCC_Move` and `RULEUCC_Attack` with true values. Disable `RULEUCC_Stop` with false. Expect mask 5. Substituting numeric zero for false yields 7. Reject the substitution at the package boundary.
* A unit with `Weapons` and no `Weapon` has no native weapon entries on first registration. A script can still see the extraneous key. Fail this package before loading. See [Entity behavior](entities.md) for the live instance contract.
