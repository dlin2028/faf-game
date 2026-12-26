# Simulation models and animation

These layouts describe the Windows x64 readers at `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Paths start at `src/moho/`. Offsets and sizes are bytes. Integers use little endian order. Floats use binary32. Store quaternion components in `w,x,y,z` order for the formats selected here.

**Package convention** means a deterministic choice for independent files. A format reader with no check on a field supplies no evidence for its value on another engine. These readers access some arrays directly after a short header check. Validate the whole file before the engine opens it. Use checked arithmetic for each offset, count, product, and end. Reject overlap, overflow, unterminated names, invalid references, nonfinite values, and truncated records. Test malformed cases only in an independent validator.

## Resolve the resource

1. Register the mesh as described in [Blueprints](blueprints.md). `Display.MeshBlueprint` refers to that ID. The entity initializer makes the path absolute against the directory of `Source`, collapses it, and normalizes case and slashes. Units skip completion for an empty path. Set explicit absolute IDs for active resources. See `resource/RResId.cpp` lines 49 to 96 and `OnInitBlueprint` in `resource/blueprints/RUnitBlueprint.cpp`, `RPropBlueprint.cpp`, and `RProjectileBlueprint.cpp`.
2. Supply an ordered `LODs` array. Each explicit `MeshName` resolves relative to the mesh blueprint's `Source`. The fallback prefix drops the last underscore and everything after it. An absent underscore retains the entire source. The fallback model is `<prefix>_lod<N>.scm`, with zero-based N. Texture fallback suffixes are `_albedo.dds`, `_normalsTS.dds`, `_SpecTeam.dds`, and `_lookup.dds`. Each implicit name depends on VFS presence. `GetMesh` takes the first loadable nonempty mesh in order. See `resource/blueprints/RMeshBlueprint.cpp` lines 29 to 83, 203 to 226, and 250 to 281.
3. `Entity::SetMesh` clears on an empty ID. An unknown mesh ID returns early. A known mesh whose model load fails can use a supplied placeholder. Unit creation derives its optional placeholder ID as `/units/<name>/<name>_mesh`. A unit rebuilds its pose and animation actor from the selected skeleton with `Display.UniformScale`. Require the intended model for each reachable bone query. An earlier successful fallback can change gameplay. See `entity/Entity.cpp` lines 1659 to 1701, `unit/core/UnitGuard.inl` lines 479 to 519, and `unit/core/UnitBuildQueries.inl` lines 247 to 284 and 427 to 430.
4. For every model record the resolved file, skeleton, rest transforms, first successful LOD, geometry bounds, scale, animated bones, and attachment consumers. For each clip record the file, rate, motion scaling, loop state, mask, manipulator order, affected events, and sampling ticks. Treat timing that changes script waits as simulation data. Preserve the identity and registration position of reachable mesh blueprints even in a host that never draws. Cosmetic substitutions require independent evidence that the relevant simulation queries and native checks agree.

## SCM layout

The loader reads at least 48 bytes, constructs a resource, and can drop geometry after deriving the skeleton. It does not validate the remaining ranges there. See `resource/ResourceFactory.cpp` lines 35 to 55, `resource/SScmFile.h` lines 22 to 127, `resource/SScmFile.cpp` lines 13 to 25, and `resource/RScmResource.cpp` lines 56 to 97 and 124 to 149.

| Offset | Encoding | Meaning |
| --- | --- | --- |
| 0 | four bytes | `MODL` |
| 4 | u32 | Version. The cited loader has no version branch. The fixture uses 5 as a local choice. |
| 8 | u32 | Absolute bone record offset B |
| 12 | u32 | Skin bone count K |
| 16 | u32 | Absolute vertex offset V |
| 20 | u32 | Extra vertex offset. Use zero when absent. |
| 24 | u32 | Vertex count N |
| 28 | u32 | Absolute index offset I |
| 32 | u32 | Index count M, in individual u16 elements |
| 36, 40 | two u32 | Optional info offset and count. Use zeros when absent. |
| 44 | u32 | Total bone count T, including bones without vertices |
| 48 through 63 | 16 bytes | Reserve zeros by package convention. |
| 64 | byte strings | Exactly T consecutive null-terminated names, in bone order. |

Package convention uses unique nonempty ASCII names, four-byte alignment for B and V, and two-byte alignment for I. Require the names to end by B, `B + 108*T <= V`, `V + 68*N <= I`, and `I + 2*M <= file length`. For a simple rigid model use `1 <= K <= T`, K at most 256, N between 3 and 65536, and positive M divisible by 3. Keep the used skin bones first. Check every index against N. These choices keep the first binding byte and triangle indices representable. Rendering has further limits. See `mesh/MeshBatch.cpp` near line 107 and `mesh/MeshInstance.cpp` near line 572.

### Bones

Read zero-based bone j at `B + 108*j`. The lookup sorts a separate name table and compares names with `strcmp`. Preserve case and original bone order. Name pointers come from the sequence at byte 64. Use -1 for each root and a smaller, valid bone index for every parent. The forward pose traversal assumes a parent precedes its descendants.

| Relative offset | Encoding | Meaning |
| --- | --- | --- |
| 0, 16, 32 | three groups of four floats | First three values of each group enter `MatrixColumnsToQuatCanonical` as one basis column. Set the fourth to zero. |
| 48 | four floats | Stored rest position x, y, z. Use 1 for the fourth value. |
| 64 | three floats | Translation relative to parent |
| 76 | four floats | Normalized rotation relative to parent |
| 92 | u32 | Name offset. Write the absolute position of this name by convention. The cited lookup walks the strings instead. |
| 96 | i32 | Parent index |
| 100, 104 | two u32 | Reserved zeros |

Use a rigid orthonormal basis. Store the inverse of the cumulative unscaled rest transform in the basis and rest position. Check that its inverse agrees with composition of the parent-relative records. The two paths consume different parts of the record.

* A base entity obtains a local transform by inverting the stored bone transform and scaling the translation by the entity scale vector. World space composes it with the current entity transform.
* A unit starts with the parent-relative pose, multiplies each translation by the unit scale, and composes child-local with parent composite or the pose world transform. A valid unit bone query waits for pose work and returns the current composite. The local query removes the pose world transform.
* In `VTransform::Compose(a,b)`, position is the position of b plus the rotation of b applied to the position of a. Keep the argument order and the engine's floating point operations.

See `animation/CAniSkel.cpp` lines 23 to 69, 120 to 212, and 274 to 306, `animation/CAniPose.cpp` lines 249 to 285 and 449 to 474, `render/camera/VTransform.cpp` lines 178 to 201, `entity/Entity.cpp` lines 1824 to 1892, and `unit/core/UnitMotionTick.cpp` lines 302 to 381.

### Vertices and bounds

Each vertex at `V + 68*j` contains 16 floats then four bytes. The triples at offsets 0, 12, 24, and 36 give position, normal, tangent, and binormal. Two pairs at offsets 48 and 56 give texture coordinates. Byte 64 selects the rigid bone. Keep it below K and T. Set the remaining three bytes to zero for a single binding.

The resource takes componentwise extrema of the original positions and sets size to 1.2 times the largest span. Each bone's bounds start at zero. Expand them by each assigned vertex transformed with the stored basis rotation and rest translation. Dropping geometry can retain those derived values and a rebased name table with zeroed vertex and index counts. Supplying no initial geometry can change these results. See `resource/RScmResource.cpp` lines 56 to 97 and 124 to 149 and `animation/CAniSkel.cpp` lines 345 to 411.

### Bone identifiers

* `ENTSCR_ResolveBoneIndex` accepts a name or zero-based number. Special-index callers also allow -2 and -1, and map nil to -1. Check the individual binding. Unknown names are errors on this path. The internal name lookup returns -1 on a miss. See `entity/Entity.cpp` lines 1605 to 1620 and 3208 to 3262.
* Base entity -1 uses the rotated blueprint collision offset plus half `SizeY` along local y. The unit fallback uses `Compose(pendingTransform, anchor)` with a translation of half `SizeY` along y for -1 and zero for other missing indices. `Unit::GetTargetPoint` uses `AI.TargetBones` in order, clamps a high index to the last entry, and otherwise falls back to -1. A negative input with the `TargetPointCollisionCentre` fix uses the base entity calculation. See `unit/core/UnitBuildQueries.inl` lines 212 to 240 and the transform functions above.
* Transport scans skeleton order using case-sensitive substrings. Test in order for `Launchpoint`, `Attachpoint_Spr`, `Attachpoint_Lrg`, `Attachpoint_Med`, `Attachpoint`, and `AttachSpecial`. The four `Attachpoint` cases represent classes 4, 3, 2, and 1. A class at or below `Transport.ClassGenericUpTo` goes into the generic list. Launch and special lists are separate. Record each local position and index. See `ai/CAiTransportImpl.cpp` lines 869 to 935.

## SCA layout

Read the playback header in `animation/CAnimationManipulator.cpp` lines 283 to 315 alongside `resource/RScaResource.h` lines 43 to 88 and `resource/RScaResource.cpp` lines 60 to 117. The loader's names for offsets 8 and 16 can mislead a writer. Playback uses **frames outside, tracks inside**.

| Offset | Encoding | Meaning |
| --- | --- | --- |
| 0 | four bytes | `ANIM` |
| 4 | u32 | Use version 5. Below 5 the loader rotates each stored quaternion's fourth component to the front, including the data header. |
| 8 | u32 | Frame count F |
| 12 | float | Duration D in seconds |
| 16 | u32 | Track count T |
| 20 | u32 | Absolute offset of T consecutive null-terminated bone names in track order |
| 24 | u32 | Unresolved field. Use zero for this reader. |
| 28 | u32 | Absolute animation data offset A |
| A | seven floats | Three initial values and a quaternion. Use zero translation and identity rotation. |
| A + 28 | F frames | Each has an eight-byte prefix followed by T keys. The sampled key address skips the prefix. Use zeros there by convention. |

Use positive finite D, at least two frames, and one or more uniquely named tracks present in the skeleton. Put names after the 32-byte header and before four-byte-aligned A. Validate `A + 28 + F*(8 + 28*T) <= file length`. The key for frame f and track t starts at `A + 28 + f*(8 + 28*T) + 8 + 28*t`. It contains three translation floats and a normalized quaternion. Use local transforms and continuous signs on adjacent quaternions.

### Playback

`PlayAnim(self, path, looping)` loads the named resource directly. The default loop flag is false. A nil path returns without playing. An empty string raises an error. The manipulator resolves track names against the owner skeleton, resets time to zero and previous frame position to -1, then updates its event. Default rate is 1. Bone masks start enabled. See `animation/CAnimationManipulator.cpp` lines 529 to 568, 1130 to 1155, and 1688 to 1751.

For each active update, preserve the following order from `AdvancedAnimationTime`, `ShouldSignalAt`, `FramePositionAt`, and the update body at lines 1210 to 1486 and 1614 to 1685.

1. Directional playback reverses the effective rate for a negative velocity projection onto forward. With `mIgnoreMotionScaling` false and no motion goal, advance by `rate * 0.1`. With a goal, multiply the rate by `speed / Physics.MaxSpeed * 10`, with a floor of 0.25 while turning. Avoid a zero speed denominator. The true flag skips this advancement block.
2. Wrap by positive modulo for a loop. Otherwise clamp to [0,D]. Missing animation or zero stored rate signals. A nonlooping clip also signals at time 0 for a negative stored rate or D for a positive stored rate. Check disable-on-signal before expecting a final pose write.
3. Compute `(F - 1) / D * time` in that order. Take the lower frame and the next, wrapping or clamping the latter. For a fractional part below 0.001 take the first key. If the remaining fraction is below 0.001 take the next. Otherwise interpolate position and use the engine's `QuatLERP(next, current, out, fraction)`.
4. Skip disabled or unresolved bones. Overwrite mode scales the key translation and replaces the local transform. In relative mode compose the key with the inverse parent-relative rest transform, scale the result's translation, then compose it with the current local transform. Preserve manipulator order.

## Independent test vectors

These are predicted reader outcomes. They use invented names and data. No original model, animation, renderer, or match is needed to specify them.

* **SCM**. Set K and T to 2. Write `r` then `tip` at 64 and 66 with null terminators. Use B 72, V 288, N 3, I 492, M 3. Total size is 498. Bone records start at 72 and 180. Use identity rotations, an identity root, and a child of bone 0 translated by (0,2,0). Store (0,-2,0) in its inverse rest translation. Use positions (0,2,0), (1,2,0), (0,3,0) bound to bone 1 and indices 0,1,2. The child bounds span (0,0,0) through (1,1,0). At unit scale 2 and identity world transform, the rest tip is (0,4,0).
* **SCA**. For one `tip` track at offset 32, choose A 36, F 2, and D 1. Frame starts are 64 and 100. Keys start at 72 and 108. File size is 136. Use identity rotations and key y values 2 and 4. At time 0.5 after advancement, with unit scale 1, identity world, and overwrite enabled, expect tip y 3. Positive nonlooping playback signals at time 1. A loop wraps to time 0.
* **Reject before loading**. Change the SCM child parent to 1, change its vertex binding to 2, or truncate the SCA to 135 bytes. Each independent mutation fails a different structural check. Changing `tip` to `Tip` only in the clip fails the cross-file name check.
