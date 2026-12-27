# Original models and motion

`generators/models.mjs` exports `models(reference)`. The synchronous iterator returns a virtual path and a Buffer for each resource. Node 24 and the text tables under `spec/reference` are sufficient. The module reads no game installation, package, previous build, user profile or recording. It supplies no simulation code.

## Evidence used

| Outputs | Observed reads | Positive checks only | Source tables |
| --- | ---: | ---: | --- |
| SCM version 5 | 549 | 887 | Base tables plus D07, T23, T40 and T47 |
| SCA version 5 | 123 | 143 | Base tables plus T23 |

The [provider inventory](../spec/inventory/README.md) records every source table and promotion from an existence check to a data read. The base uses `model-limits.tsv`, `model-presence.tsv`, `animation-timing.tsv` and `animation-presence.tsv`. The generator rejects duplicate paths and providers outside the corresponding SCD family. It emits no NX2 model. The 1,436 models have recorded slot counts. The 266 clips have recorded frame counts and binary32 durations. Both use the writers in `generators/model/format.mjs`. An existence check alone cannot establish playback or rendering.

The measured selectors constrain exact strings, indices and observed failures. The generator currently checks 4,315 grouped string hits, 269 grouped misses and 13 carrier callbacks on the generated paths. A repeated hit can describe the same name. The [compiled catalog](../spec/inventory/catalog.mjs) distinguishes 1,501 unique positive pairs of model and label from 155 negative pairs. The generator rejects conflicting assignments and leaves missing names out. It checks ordinary numeric ranges and recorded counts separately. The engine handles negative sentinels.

The [shoals measurements](../spec/changes/2026-12-26-shoals.md), [follow-up controls](../spec/changes/2026-12-26-follow-on-effects.md) and [additional aircraft and walker observations](../spec/changes/2026-12-26-atlas-continuation.md) distinguish the measured slot from our own placement. The [five T79 names](../spec/changes/2026-12-26-sim-32-inventory.md) follow this same rule. The [attachment design](../spec/changes/2026-12-26-effect-names.md) preserves all 18 transport hooks when one occupied slot becomes a marker. A shared spelling on two units does not establish a hit on a third. The level-zero design guides the lower-detail model where that model has room for the slot. The physical position remains a design choice.

T05 supplies local scale bounds and movement classes. T06 supplies creator choices and model associations. The generator uses the reported model where a unit and its model have different IDs. For example, `xrl0403` uses `xrl0404`. The tests compare all 290 generated first-detail unit IDs with directly matching T05 rows. Dimensions for other objects, including decorations, come from this design.

## Design choices

All shapes, triangulation, proportions, poses, parent relationships, anchor locations and keyframes were authored for this provider. No surface, transform, hierarchy or movement curve came from an existing asset. The file layout follows `spec/reference/models.md`. The camera, vertex and skinning conventions follow the C++ interfaces for `GeomCamera3`, `SScmFile`, `MeshBatch`, `HardwareMeshBatch` and `CAniSkel`.

* `rig.mjs` assigns each joint a parent and a bind point. The rig uses positive Y for up and positive Z for forward. A lower detail level retains the named prefix allowed by its count. Geometry that loses its joint uses the nearest retained ancestor.
* The [carrier controls](../spec/changes/2026-12-26-full-frame.md) use four-component rest rotations. Both file writers normalize the rotation for the inverse bind and preserve the local rotation as stored. Neither of these two controls owns a vertex.
* `forge.mjs` extrudes profiles and triangulates convex faces. It builds orthonormal tangent frames after scaling. Outward normals accompany clockwise front triangles. The four UV quadrants select team paint, pale alloy, dark machinery and luminous details in reading order. A facet stays inside its tile.
* `mobile.mjs` gives the commanders different head, shoulder, chest and leg assemblies. The designs use armored housings, circular shoulder bearings, open hinges or swept fins. Builders have paired gripping tools. Scouts use wheel pods, hover rails or legs.
* `fleet.mjs` supplies wing, engine, turret, deck and submarine assemblies. `works.mjs` distinguishes gantries, extraction pistons, power cores, storage banks, radar arrays, barriers and defenses. `surface.mjs` supplies projectiles, fields and scenery. Crystals mark mass, and vent stacks mark hydrocarbon.
* `motion.mjs` solves hip and knee rotations from the actual scaled segment lengths. Ankle counterrotation keeps the soles level. On level ground, the stance contact passes just below ground for the collision watcher. Six folding supports deploy on `urs0201`. Other clips move machinery, fold wings, bank, collapse or sink. The supplied simulation still controls playback rate, motion scaling, masking, looping, callbacks and wait completion.

The first tree groups had generic labels. The engine derived missing child prop IDs from them. The T08 supplement records the successful child IDs and the tested slot suffix convention. The generator now forms the basename without `_prop.bp`, an underscore, and the decimal slot. It applies all 655 results across 40 groups and 61 distinct registered child IDs. Tree placement uses a new spiral arrangement. The tests derive each child from the generated names and check it against T08 and the T02 registry.

The T09 observations constrain the stationary collision beam on `url0001`. A two-part bearing uses the provider's torso joint, a fixed collar and the measured turret slot. The tests compare generated joint transforms with nine measured stationary results. The [bearing note](../spec/changes/2026-12-24-bearing.md) gives dimensions, binary32 calculations and the limits of the calibration. Walking and attack behavior remain independent.

## Verification and limits

Run `node --test tests/models.test.mjs` from the source tree. An isolated copy can point `FAF_REFERENCE` at the absolute reference directory. The tests read both generated streams, compare their bytes and inspect the binary records without loading them in the game. They check bounds, parent order, inverse rest data, skin indices, winding, normals, tangent frames, clip duration, quaternion continuity, slot queries and child IDs. They sample commander gait and deployed foot positions. Corrupt record offsets, bindings, timing and names exercise the negative cases.

Every observed named aiming pivot, builder pivot, hip, knee, slider, rotator and thrust controller on a generated first-detail model has bound geometry. Of the 266 clips, 215 target generated first-detail models. Each of those clips drives at least one skinned joint. The other 51 use callable names observed on 22 retained models. Their bind transforms and any lower-detail remapping to those models remain unverified. New hooks supplement measured transport contacts. Capacity, slot reservations, driver pairings and unobserved names remain experimental.

The [sim-29 revision](../spec/changes/2026-12-26-trails.md) adds nine measured attachment names on nine models. The new geometry assignments change which joint owns 816 vertices. Both [fresh replays](../spec/reference/fixtures/T57/matches/findings.md) agreed with their original runs, but replaying the older March of Terns match with the new provider changed 120 checks. Keep its original package when replaying the earlier result.

The authoring tests establish structural compatibility and deterministic output. They cannot establish stock simulation parity, correct positions for unmeasured targets or effects, terrain behavior on slopes, destruction and reclaim outcomes, or the appearance of the retained materials. In particular, matching timing does not establish an identical pose at a shot, unload or callback. Native trial reports belong with the exact assembled manifest they tested.
