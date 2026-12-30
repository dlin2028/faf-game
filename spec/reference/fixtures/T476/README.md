# T468 · Barrel and muzzle during XEL0305 carrier loss

Append two controls to group 309 after T468's existing 0, 1 and 4. Bind Turret_Barrel at 7 under 4 and Muzzle at 13 under 7. Leave group 310, the model and the controller unchanged. The two 61-key local XYZ WXYZ sequences in values.tsv are unscaled and precede weapon pitch. Preserve signed zero and all small values on 13. An omitted binding or identity approximation changes the measured muzzle.

## Evidence

These are calculations on existing drop468-p samples, with no new game run. The sim-102 recording and script, reference writer and reader, field, engine, manifests, mounted inputs and previous target-only intervention are the T468 receipts listed in sources.tsv. The two extra channels match the V2.2 SHA-256 values over little-endian binary32 words interleaved per frame. Expand a singleton column over 61 keys. The reference and sim-102 model names, parent links and rests agree on both slots. The fold bindings have different source indices but identical per-slot digests.

The baseline and reference saved frame 265 each enable 14 of 14 mask bits for both controllers. The death action binds 13 slots on the reference and only the root on sim-102. Its two stored banks match script ticks 265 and 266. The pitch controller records yaw slot 4, pitch slot 7 and muzzle 13, zero heading and pitch radians 3aa31200 in both saves. native.tsv includes the signed local poses extracted from each bank for 7 and 13. No target-only intervention frame was required.

The controls in clocks.tsv and stages.tsv reconstruct all 110 reference XYZ and forward measurements at slots 0, 1, 4, 7 and 13 from script ticks 264–285. Body XYZ WXYZ, times and the six point components are measured. Local poses at ticks 265 and 266 are additionally verified directly from the saved frames. Other local and all world quaternions are composed, with world XYZ and local +Z rotated into world space checked against each measured point. The constant pitch fits the full interval. Its stored angle was checked at frame 265 only.

## Composition

1. Use V2 binary32 operations. Start from scaled rest, scaleBits 3d810625. Apply the held 310 at phase zero and rate −1 before 309. Both resulting incoming poses at 7 and 13 equal scaled rest. The carrier has already detached. Compose with the passenger body in clocks.tsv.
2. At tick 264 the death clock is absent. The dash in stages.tsv indicates no death sample. At 265 the 309 clock reads 0.1 seconds at rate one. Advance by the binary32 0.1 each tick, clamp at two seconds and compute phase as binary32 seconds times 30. Use V2 interpolation, including the near-key branch. For example tick 271 has phase 41a80001 and selects key 21. At 284 and 285 hold the terminal key 60. The rider is absent at 286.
3. Apply the same V2 rule for each active binding. Join the interpolated sample with inverse unscaled rest. Scale only that delta's translation. Join the scaled delta with the incoming local. Carry unbound inputs through.
4. After the death contribution, keep 7's translation and compose its local quaternion with the native pitch. In the V2 evaluator's argument order this is compose(pitchWXYZ, prePitchWXYZ). For pitch radians p use binary32 cos(−p/2), sin(−p/2), +0, +0 giving 3f7ffffd ba2311ff 00000000 00000000 in this interval. This angle belongs to the live controller. Do not put it into action keys. No further adjustment applies to 13. Resolve 0 → 1 → 4 → 7 → 13 with join(local, parentWorld). Preserve quaternion signs and avoid re-normalization.

## Discriminating checks

The target-only reconstruction reproduces all 42 previously recorded candidate rows exactly. Adding both measured channels reproduces all 42 reference rows. In ablation.tsv, add7 and add13 each extend the prior target-only layer by just that one binding. Adding 7 alone leaves 10 wrong muzzle rows, five with XYZ differences and eight with forward differences. The first error is tick 267 forward Y at 13, 3e2dae5e in place of 3e2dae60. Adding 13 alone leaves 42 mismatches. The three order controls use both channels and respectively omit the pitch, reverse the quaternion arguments or apply pitch before the death delta. Every one leaves 42 mismatches.

These are observations on a nonfiring passenger. No launch, damage, sinking or live-state change is attributed to these two controls. Existing through-cap results and later tail differences remain separate. A provider including these keys still requires an independent replay comparison.
