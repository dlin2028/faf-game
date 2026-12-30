# T437 original observations

The fixed match seed was 9821. Generation seed 437 enumerated earlier losses 0 through 16 once for each subject. The two pilot pairs for each subject preceded its 15 extension pairs. All 68 recordings were kept. No rerolls occurred.

All 34 pairs agree on 16,184 states, 357 scheduled checks, 16,184 views and 157,918 ordered entries through the requested caps. All 714 reports exist in the recordings and agree with the native writers and readers. All logged faults match startup warning counts. Reader tails beyond the requested cap are separate. These observations establish reference probe neutrality. Candidate comparisons are separate.

## Interpreting the tables

- windows.tsv pins the four input lists and screened receipt tables. In each batch native.tsv identifies the actual recording and script. The two hashes in paired.tsv identify the observation manifests. paired.tsv stops before the cap. through-cap.tsv includes it and tail.tsv counts surplus rows.
- coverage.tsv counts actual numeric timer choices separately from ancestors and incidental calls. The final column gives earlier losses, script tick and intercepted draw ordinal for each selection. Per-batch timer-order.tsv includes signed positions, forward vectors, offsets, scale, optional lifetime, wait and the tick span to the next call. helper.tsv preserves intervening random calls. Draw numbers refer to the observed helper sequence.
- IEEE 754 words encode XYZ and WXYZ in table order. Measured body pose, point XYZ, forward vector and exposed clocks are observations. Composed world rotations and sample phases are reconstructions. The phase is the binary32 product of seconds and the binary32 quotient of the last frame number by duration. Apply each signed sampled key relative to unscaled rest, scale that delta translation and compose it onto the running local using V2 order. Compose the resulting local under its parent.
- Surface minus Y below zero is above water. Zero through one inclusive is shallow. Of 136 draws, 87 were above water, 49 shallow and none deeper. Every shallow branch consumed a lifetime draw. The deeper branch remains unobserved.

## UAL0303

All 17 probes confirmed the requested URA0104 large seat at tick 41 after the tick 10 order, retained it through tick 250 and detached at loss. The observed selector maps to slot 42 via 0/6/42. berth.tsv gives the signed rest path. The seat world orientation was not directly sampled. Sinking started at 265 through 268. All riders disappeared by 491.

The timer selected all 18 numeric slots. Both legs received direct selections at every level. The 53,256 scheduled samples of 0, 4, 5, 9, 10, 13 and 14 match across the 17 probes. cargo-fit.tsv and transitions.tsv account for 952 points at ticks 33 through 40 that match the previous body's pose with the current local action. body-time.tsv preserves the two calculations.

All 119 endpoint controls match T435 after fold 88 at phase zero. Group 87 followed it in eight probes. All 56 corresponding controls match T435 after phase 33. Nine other probes selected group 86. Reversing action order changes 68 of the 119 calculated locals. The extension cargo-paths.tsv covers all 17 probes. The two 86 timer tables preserve all 12 contributing tracks, including the signed slot 3 frame 23 transition.

The two-action reconstruction in cargo-stages.tsv leaves seven forward differences on the slot 6 pitch pivot and two position and forward differences on its child 17. V2 identifies the yaw, pitch and muzzle chain 1/6/17 under 0. Applying an additional local X rotation to 6 after both actions and before composing 17 fits all nine rows. pitch-fit.tsv retains that bounded fit separately. Across the tested W range 3f7ffff8 through 3f800001 and X range ba22f000 through ba235000 with Y and Z zero, 33 binary32 pairs fit, W 3f7ffffd and X ba2311e5 through ba231205. Their resulting worlds agree exactly at all nine observations. Prelude 7 tick 265 admits four post-pitch locals. The exact controller quaternion is unresolved. Use measured positions and forward directions for comparison.

## URA0302

All 17 observed aircraft reported Water at tick 9, started sinking at 11 and disappeared by 225. Timers selected each of 0 through 4. The 157 sampled path rows match signed scaled rest under the measured body. No aircraft action was required by these observations.
