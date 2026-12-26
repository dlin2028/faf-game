# Model queries in the simulation

The supplied engine prepares a unit's model before it calls `OnCreate`. Keep the mounted FAF packages and their scripts unchanged. Author each replacement model independently. Give it the callable names, usable numeric slots and physical behavior that the simulation observes. A matching filename alone cannot satisfy these calls.

[The T01 query table](fixtures/T01/model-queries.tsv) records the selectors exercised by [this partial recording](dependencies.md). It gives lower bounds on coverage. It contains no coordinates, parent relationships, movement curves, media or names obtained by walking an asset. The rules below come from the pinned engine's C++ interfaces. Source paths are relative to `src/moho` unless stated otherwise.

## Observed calls in T01

T01 queried these combinations in the order shown within each call. Each number is a zero-based model index. The full table gives the case-sensitive input strings, including alternate spellings across models.

| Unit ID | Count returned | Aim arguments 3, 4, 5 | Builder arguments 2, 3, 4 | Numeric emitter indices observed |
| --- | ---: | --- | --- | --- |
| `ual0001` | 24 | 1, 15, 23 | 1, 14, 22 | 1 through 23 |
| `uel0001` | 29 | 1, 16, 26 | 1, 15, 25 | 1 through 28 |
| `url0001` | 24 | 2, 15, 22 and 7, 7, 7 | 2, 14, 0 | 1 through 23 |

For example, `uel0001` resolves `Torso`, `Right_Arm_Barrel` and `Right_Arm_Muzzle` to 1, 16 and 26. Its builder shares 1 and uses `Left_Arm_Barrel` and `Left_Arm_Muzzle` at 15 and 25. The beam source also resolves to 25. The last builder argument for `url0001` is the number 0. Its second aim combination supplies the same name, `Center_Turret`, three times. Requiring distinct indices breaks that case.

The validity check for `Floatation` returned false on `ueb5101`, `uec1101`, `uec1201`, `uec1301`, `uec1401` and `uec1501`. These calls completed successfully. Adding a matching name changes the result. The parent argument of `AttachBoneTo` on `uec1401` resolved the exact token `UEC1401` to zero. No general rule requires a unit ID as the name at index zero.

Four grouped prop models reported counts 28, 27, 25 and 8. For each model, T01 asked `CreatePropAtBone` for every index from 1 through count minus one. It also queried names by index. Only the presence of a returned string was recorded. The mapping to a child asset, spawn results and reclaim behavior need separate evidence. Grouped props can affect the simulation even when nothing draws them.

## Additional commander coverage

`xsl0001` in [the creation trial](fixtures/T06/model-queries.tsv) used `/units/xsl0001/xsl0001_lod0.scm` from `units.scd` with 25 slots. Aim arguments 3, 4 and 5 resolved to 3, 12 and 21. Builder arguments 2, 3 and 4 resolved to 3, 11 and 20. Left foot, lower link and upper link resolved to 22, 5 and 2. Their right counterparts resolved to 24, 9 and 4. The read of `xsl0001_awalk.sca` associates a 57-frame header and 1.86666667461395263671875 seconds with that path. These are selector and clip observations. Their combination does not specify a gait or bind pose.

### Reading a query row

| Column | Meaning |
| --- | --- |
| `model` | Virtual path matched by unique lowercase model basename in the T01 installation inventory. Preserve selector case separately. |
| `api` | C++ binding or callback. Search for the symbol in the engine source. |
| `arg` | One-based Lua stack slot at resolution, including the receiver. Zero denotes a query without a selector argument. A nested table field can occupy a temporary slot. For instance, slot 6 in `cfunc_CollisionBeamEntity__initL` represents `OtherBone`. |
| `rule` | The validation policy or operation below. |
| `kind` | Input type. `none` has no selector. `omitted` suppresses reverse lookup data. |
| `selector` | Exact requested token or number. Two dots indicate an inclusive integer range. A comma separates disjoint runs. A dash alone means no disclosed input. |
| `index` | Resolver result. `same` preserves each numeric input. For a count query the field holds the returned count. A dash alone means no disclosed result. |
| `status` | `hit` resolved an ordinary index. `special` accepted a sentinel. `miss` records a negative test. `count` records a length. `present` records a successful reverse query. |

Each row groups equal observations. The table omits multiplicity, call sequence and timing. It does not imply that all combinations across rows occurred. An observed name-to-index result is a reproducible target. The table does not prove that changing each individual result would affect the outcome of the match.

## Model selection and lifetime

1. After `OnPreCreate`, a unit without a mesh requests `Display.MeshBlueprint`. A nonempty `Display.PlaceholderMeshName` also produces a candidate `/units/<id>/<id>_mesh` with a lowercase ID. The engine tries nonempty model names in LOD order and uses the first loadable resource. An unregistered mesh ID returns before placeholder selection. An empty ID clears the mesh.
2. The unit creates its actor from that model at the unit's uniform scale. The engine sets the world transform and prepares its transport interface where applicable before `OnCreate`. A partially built unit takes the `OnStartBeingBuilt` branch. A completed unit takes the `OnStopBeingBuilt` branch. Exercise both.
3. `SetMesh(mesh, keepActor)` can replace the entity mesh while preserving the actor. When `keepActor` is false the unit rebuilds the actor. Test both variants. A selector against the current entity mesh and one against the active actor can see different resources.
4. Without a mesh, ordinary entity queries give count 0, no name and no matching index. A pose initialized without a skeleton uses the engine's single default `Root` at 0. This fallback can leave a live actor while the entity rejects index 0.

See `unit/core/UnitGuard.inl`, `unit/core/UnitBuildQueries.inl`, `entity/Entity.cpp`, `entity/EntityLuaFunctions.cpp`, `resource/blueprints/RMeshBlueprint.cpp`, `animation/CAniPose.cpp` and `animation/CAniDefaultSkel.cpp`.

## Selector rules

For ordinary model indices, use integers in `0 <= i < count`. The engine converts number arguments to integers before range checks. A string follows the name path even when it looks numeric. `CAniSkel::FindBoneIndex` compares bytes with case sensitivity. Give each callable name one unambiguous index.

| Rule | Numeric input | Unknown name | Explicit nil |
| --- | --- | --- | --- |
| `strict`, entity | Ordinary indices | Lua error | Lua error |
| `extended`, entity | Ordinary indices, -2 and -1 | Lua error | Resolves to -1 |
| `actor`, current actor | Ordinary indices, -2 and -1 | Lua error | Resolves to -1 |
| `test`, `IsValidBone(x)` | True only for ordinary indices | False | Lua error |
| `test-plus`, `IsValidBone(x, true)` | Also accepts -1. Rejects -2. | False | False |

The first three rules report an error for out-of-range numbers. The receiving API can narrow an accepted value further. For instance, `CCollisionManipulator:WatchBone` rejects either negative index. `GetBoneName(i)` returns nil for an ordinary entity's absent or out-of-range slot. `GetBoneCount()` returns a length, so indexing stops one below it.

`EnableManipulators` and `KillManipulators` also accept numeric watch indices or case-sensitive wildcard strings. Enabling changes the first matching watched name per manipulator. Killing removes a manipulator if any watch matches. New internal names can therefore alter behavior even when direct name tests agree.

See `ENTSCR_ResolveBoneIndex` in `entity/Entity.cpp`, the bindings in `entity/EntityLuaFunctions.cpp`, `animation/CAniActor.cpp`, `animation/CAniSkel.cpp` and `src/scfa/core/containers/String.cpp`.

## Physical behavior

Model authors supply independent geometry in the [model format](models.md). The engine computes the transforms and bounds. Keep both the identity of the point and its behavior under motion in the tests.

| Operation | Behavior the model must support | Engine source |
| --- | --- | --- |
| `GetPosition()`, `GetPositionXYZ()` | Without an argument, both use the current entity position. With a selector, both use the strict rule and the bone world position. The first returns a table. The second returns three numbers. | `sim/SimLuaFunctions.cpp` |
| `GetBoneDirection` | The strict rule selects a world orientation. The forward direction is local positive Z rotated by that orientation. | `entity/EntityLuaFunctions.cpp` |
| Unit world and local queries | An ordinary valid index uses the actor's current composite transform. The local query removes the pose's world transform. The unit's -1 world query uses its pending transform with half `SizeY` on local Y. The -2 query uses the pending origin. Neither sentinel denotes slot 0. | `unit/core/UnitMotionTick.cpp` |
| Ordinary non-unit entity | A valid index uses the inverted bone transform with translation scaled on each axis. The -1 query adds the rotated collision offsets and half height to the current transform. The -2 query uses the current origin. | `entity/Entity.cpp` |
| Collision beam | Count is 3. World index 0 is the origin. Other world indices use the beam endpoint along positive Z. Only local index 1 adds beam length. | `entity/CollisionBeamEntity.cpp` |
| `AttachTo`, `AttachBoneTo` | The first fixes the child index at 0. The second resolves both selectors. The engine aligns the child's local point to the parent's world point with the relative transform. Detachment by parent index uses strict selection. | `sim/SimLuaFunctions.cpp`, `entity/EntityLuaFunctions.cpp`, `Entity::CalculateAttachedTransform` |
| `CreateAimController` | The turret, barrel and muzzle use actor resolution. An omitted muzzle falls back to the barrel, then the turret. An unknown string raises an error before this fallback. The effective index becomes the weapon's active bone. | `sim/ManipulatorLuaFunctionThunks.cpp` |
| Projectiles and immediate hits | `UnitWeapon:CreateProjectile` uses the extended rule. `DoInstaHit` and `Entity:CreateProjectileAtBone` use strict selection. Launch depends on the selected world point. Weapon settings may replace the direction or add random spread. | `unit/core/UnitWeapon.cpp`, `entity/EntityLuaFunctions.cpp` |
| Builder, walking and visibility | A builder accepts three actor selectors. The foot controller resolves foot, knee and hip in order. Strict `ShowBone` and `HideBone` can recurse into descendants. Emitter calls also resolve inputs during headless play. | `sim/ManipulatorLuaFunctionThunks.cpp`, `unit/core/UnitLuaSetters.cpp`, `effects/rendering/EffectLuaStartupRegistrations.cpp` |
| Collision watches | When enabled, terrain checks fire `OnAnimTerrainCollision` on entry strictly below the surface and `OnNotAnimTerrainCollision` on exit. They pass the watched name and world coordinates. The other mode fires `OnAnimCollision` below local Y of 0.1 and rearms at or above that height. It passes local coordinates. | `collision/CCollisionManipulator.cpp` |
| Target points | A nonnegative target slot selects a name in `AI.TargetBones`, clamped at the last slot. Empty lists and unresolvable names fall back to the unit's -1 query. An initially negative slot uses the base entity's collision center when `TargetPointCollisionCentre` is enabled. Above-water and below-water choices use strict height tests. | `unit/core/UnitBuildQueries.inl`, `sim/FafGameVersion.cpp` |
| Prop creation | `CreatePropAtBone` aligns the new prop's local 0 to the selected source point. Separately, `SplitPropIntoBoneChildren` creates one child per source bone. Each child scale depends on source bone extent, source scale and child model extent. Zero child extent risks division by zero. | `sim/SimLuaFunctions.cpp`, `entity/Prop.cpp` |

Headless loading can discard the vertex and index buffers after computing bounds. The engine retains the bounds. A bone's box starts at the origin and expands to include mapped vertices. `CBoneEntityManipulator` can use its midpoint as a pivot. A model with only names may pass a selector check and fail physical tests. See `resource/RScmResource.cpp`, `animation/CAniSkel.cpp` and `animation/IAniManipulator.cpp`.

### Transport selection

The carrier scans its own points in ascending index order. The first matching case-sensitive substring in the following table determines the role.

| Substring | Role |
| --- | --- |
| `Launchpoint` | Launch |
| `Attachpoint_Spr` | Class 4 |
| `Attachpoint_Lrg` | Class 3 |
| `Attachpoint_Med` | Class 2 |
| `Attachpoint` | Class 1 |
| `AttachSpecial` | Special |

Classes 1 through 4 join the generic list when their class is at most `Transport.ClassGenericUpTo`. In this engine revision, the separate class 4 branch of `TransportFindAttachList` falls through to the special list and its size. Preserve the existing engine's behavior. Multi-slot reservations use local squared distances to choose nearby hooks. Existing reservations can exclude a candidate. Compare capacity and assignment order with mixed passenger sizes.

The passenger independently requests exactly `AttachPoint` with a capital P. If it is absent, a passenger with `Air.CanFly` uses index 0. Other passengers use -1. The carrier's `OnTransportAttach` and `OnTransportDetach` callbacks receive the selected carrier name and passenger. A transfer can reuse the saved indices on the replacement unit. See `ai/CAiTransportImpl.cpp` and `sim/SimEntities.inl`. These rules describe engine behavior. T01 establishes no carrier-specific layout.

## Reproducing the measurements

A private diagnostic observed existing resolver inputs and results at the C++ bindings, including failed validity checks. It recorded the model basename, call site, argument slot, policy, selector kind, requested token or index and outcome. It retained model counts only for actual count calls. It recorded only success or failure for reverse lookups. No script changes, added selector calls or asset enumeration were needed. The standard `--bone-stats` option reports changes and cannot produce this table.

The assessor ran the ordinary headless executable and the diagnostic on the same T01 input, using the reduced mounts and focus 0. Both matched all 190 published-state digests and all four native checksum samples in [samples.tsv](fixtures/T01/samples.tsv). The diagnostic produced the same sampled results as the ordinary runner on two separate short inputs for `SCMP_012` and `SCMP_003` as well. Only T01 contributes rows to this table.

| Private comparison executable | SHA-256 |
| --- | --- |
| Ordinary headless | `91ffbd9ec2d513c7672b6ccd32d9e44e148dd66b8fd70c0dfa4af4d383e3eb9a` |
| Selector observer | `9aebfaa5fefe8607bf806097dc89823d3f0348cc7919638478407015a53da36e` |

For T01, the observer matched model basenames against [access.tsv](fixtures/T01/access.tsv). Only unique matches were retained. All retained paths had a data access. The table contains 129 grouped rows for 24 paths. It excludes calls with no model path and two names absent from this installation inventory, `uab0102_lod0.scm` and `ueb0102_lod0.scm`. The inventory cannot assign those names to a provider. Do not add duplicates to the replacement on this evidence.

A separate diagnostic for native target lookup and the ownership-transfer callback could not run under Windows application control. The engine source establishes the behavior of those paths. The observer did not measure them. It also did not collect animation channel names, placement, motion or collision coordinates.

## Compatibility checks for a new model

1. Join the observed model path to the candidate resource that the unchanged engine actually loads. Verify exact direct names, numeric ranges, counts and negative tests. Check entity and actor resolution separately after mesh changes.
2. Exercise construction, aiming, shooting, movement, terrain contact, transport, transfer, destruction and prop creation as applicable. Compare observable outcomes such as callback type and tick, projectile hits, damage, cargo state and reclaim results. Keep new unobserved cases open.
3. Compare the native simulation samples and published state under identical inputs. A different observation needs investigation even if a selector resolves. A matching run covers only the exercised actions. A name or count alone provides no evidence for a particular shape, transform or hierarchy.

