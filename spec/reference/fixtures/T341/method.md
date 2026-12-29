# T341 S29 at completed state 25119

## Decision

Change URS0302 ASink03 group 281 on slots 0, 2, 5, 28 and 29. Keep the existing rest, scale 3df5c28f, names, parent links and pitch control. These five signed sequences in inputs.tsv and held-values.tsv account for the first two unequal entity poses. The root also controls the next observed wreck event.

## Reproduction

The pinned T289 S29 native recording has SHA-256 2976599f51a88d97bd8340b5b6d2f1bc316e97328f68328a47da2562da7db05f. The focused 25,120-advance prefix has SHA-256 90261f0ded9992ca43905061a5d3c914c7ccff7f45c9760ca30e967a3568f298 and agrees with set91021. The original and draft38 probes each reproduce their own ordinary 25,120 states and 503 checks. All 5,206 ordered packet identities agree at 25119. Only two update rows differ. Both simulation generator blocks and cursors 207 agree. Draft38 set91020 first differs at state 25119 and check 25150, with 1,547 unequal paired live states, two missing live states and 31 unequal checks.

## First consumer

At 25119 URS0302 00500146 advances ASink03 for the first time. All 38 slots are enabled. The prior sample has no clip contribution. Use scaled rest for the prior pose before applying the pitch. Add binary32 0.1 times the rate 3fb1c7e0. Multiply elapsed seconds by the rounded ratio 41f00001 of final frame index 1000 to duration 42055555. This gives phase 4.166737079620361. T254-verified signed controls come from the pinned units.scd provider. Expand singleton columns across all 1,001 samples. The seven common sequences also match T304.

Apply V2.2 interpolation. Join the sampled local transform to inverse unscaled rest, scale translation, then join the relative transform to scaled rest. The live pitch value 388dc000 supplies WXYZ 3f800000 b80dc000 00000000 00000000 with zero translation on each muzzle. This pitch and quaternion were present on both readers. Apply join(pitch, sampledLocal) after the action contribution. Compose with body along each parent path and normalize the final WXYZ once for the attached entity. The normalization that reproduces these samples multiplies by the binary32 reciprocal of the binary32 square root of the sum of squared components, rounding each product and addition in WXYZ order.

| Entity | V2.2 weapon | Path from body |
| --- | --- | --- |
| 5ff00205 | LeftZapper | 0 URS0302, 5 Left_Turret01, 29 Left_Muzzle01 |
| 5ff00341 | RightZapper | 0 URS0302, 2 Right_Turret, 28 Right_Muzzle01 |

All sampled local XYZ WXYZ words agree with their measured values on both paths in stages.tsv. The two final positions, orientations and forward vectors at both ticks are in attachments.tsv. All eight final poses agree exactly with the saved attachment poses after normalization. In alternatives.tsv only the complete three-slot substitution on each path recovers its current pose. A root-only change leaves the two muzzle attachments unequal. The other registered channels are listed for subsequent numeric readings, with no demonstrated influence on these two paths.

## Later wreck and coverage

The ordinary Lua sync streams remain identical from 25119 through 25263. Reference adds a reclaimable of mass 3,024 at 4517f648 41027e6b 44928e98 on 25264. Draft38 adds it at exactly that XYZ on 25360, 96 beats later. Its XZ matches the measured URS0302 body. Using the unchanged body and playback clock, the T310 seafloor test on root world Y minus binary32 0.2 first crosses 8.155863761901855 on advance 145, from 8.327716827392578 at 25262 to 8.113519668579102 at 25263. This predicts the observed 25264 event. Draft38 never reaches the floor during its action. The later event times, mass and positions in later.tsv are directly observed. The later clock and transform rows in floor.tsv are projections. Only the initial two locals on each side are saved reads.

Both prefixes read group 281 once, the 1,915th animation read, and only check for sibling groups 279 and 280. The ordinary streams agree on the first 1,949 animation reads. All 1,918 through the focus match exactly. scope.tsv compares the 34 death, sinking and aircraft takeoff or landing actions read by the reference after 24221 against the draft38 provider. Only one more naval action is read after 25119, UES0202 group 177, and it matches. This does not rule out later use of already loaded actions.

The alternate DRL0204 land death groups in land-access.tsv were read. Group 14 starts in the same update, but neither changed entity belongs to it. Its root agrees with the previously measured group 16 root. The land-prefixed measurements are separate negative controls, with no correction proposed here.

## Ordinary replay result

Set91022 draft39 contains the 34 registered group 281 sequences, including the five slots required by the observed poses. Four slots remain unbound. Re-evaluation using the draft files reproduces all 12 path-local samples. The ordinary run agrees on 26,668 live states, both additional recording-boundary states and all 534 checks. At 25264 both readers report the same mass and XYZ words 453d0000 4517f648 41027e6b 44928e98. The prior 96-beat delay is gone. No later disagreement remains in this reader comparison. The five-slot result is a path-level reconstruction. The ordinary result covers the larger draft39 batch.

For the published control data join refSha256 in the inputs table to sha256 in [held-values.tsv](../../../v2/attachments/held-values.tsv).
