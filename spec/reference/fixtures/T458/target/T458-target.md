# T458 | S28 dying XSL0104 and the XSL0201 goal rectangle

## First measured difference

XSL0201 0020002b had targeted XSL0104 0070001c before its death at 8106. Proxy 3070001c retains its pose. The target has a single declared aim point, Turret, slot 2. Its path is body to XSL0104 (0), Torso (1), Turret (2). The bodies, all 19 model rest transforms and parents, the scale and the group 411 root track agree. The existing Torso and Turret selectors have no bound group 411 tracks on sim-100.

At snapshot 8108 the two recorded path requests still have the same earlier rectangle. At snapshot 8110 the actor body and grid anchor (1434,1193) still match. The primary goal rectangles differ, with 8 path cells on reference and 9 on sim-100. The current slot 2 XYZ and the corresponding grid projections are

| Arm | X | Y | Z | Nearest X,Z | Min X,Z and max X,Z |
| --- | --- | --- | --- | --- | --- |
| Reference | 1450.4849853515625 | 18.32108497619629 | 1201.542724609375 | 1450,1202 | 1441,1193,1459,1211 |
| sim-100 | 1450.529296875 | 18.45640754699707 | 1201.4747314453125 | 1451,1201 | 1442,1192,1460,1210 |

Rounding positive X and Z to the nearest integer, then applying half-width 9 on both axes reproduces each observed rectangle. The previous 8109 pose also produces the same respective rectangles. The match supports a target-position dependency. The snapshots alone cannot identify the exact read time or prove which target key the planner consulted. The 8112 frame is additional timing corroboration at the diagnostic tail. The 8150 scheduled digest and any later state differences require independent replay verification.

## Observed controller and ordering

Both arms read group 411 ADeath once, group 415 AWalk01 twelve times, and none of 412, 413, 414 in this prefix. Every sampled frame has all 19 slots enabled on the 53-key death controller. Rate 3fab75ab and duration 3fddddde match on both arms. The measured frame phases are 8.03717041015625 at 8108, 16.0743408203125 at 8110 and 24.111513137817383 at 8112. Fitting zero seconds at 8106, updating seconds by f32(previous + f32(f32(0.1) * rate)) and using f32(seconds * f32(52 / duration)) reproduces all three clocks per arm and gives the prior pose phases.

For each tracked point interpolate the signed V2 sample at that fractional phase. Compose the sample with inverse unscaled rest to obtain the delta. Multiply each XYZ of delta and rest separately by the binary32 scale 3d0f5c29 and round to binary32. Preserve WXYZ signs. Compose scaled delta with scaled rest, or use scaled rest alone for an absent track. Compose each local with its parent world in path order, starting at the body. Forward is rotated positive Z. All 36 selected saved locals match bitwise. No other contribution is needed on this path. A descendant barrel adjustment does not feed back into slot 2.

## Focused test

Preserve the model and group 411 root. Add only the two measured bindings from 411-inputs.tsv and 411-values.tsv. Each digest covers 53 rows of little-endian binary32 XYZ WXYZ. At every sampled pose, restoring Torso alone reproduces the reference Turret XYZ. Restoring Turret alone keeps the sim-100 XYZ. Both tracks recover the full reference XYZ WXYZ. These are recomposed controls, without new native runs. No change to a collision box, unrelated sibling, walking or other death action is supported here.

The measured clocks, signed composition stages and target positions are in clocks.tsv, stages.tsv and target.tsv. The four recomposed variants are in controls.tsv and their projected cells in centers.tsv. The latter compares each prediction with the actual 8110 rectangles only. Sources, goal measurements and positive reads have independent pins in sources.tsv, goal-sources.tsv and loads.tsv.
