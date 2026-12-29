# T406 · Aircraft timer after the S09 impact

Start with the [T396 water timer](2026-12-29-submerged-aircraft.md)
and the [T404 impact corrections](2026-12-29-air-crash.md).
Use installed sim-95 manifest
`0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5`.
The next unequal state is 18,719 and the next unequal check 18,750.
The focused prefix has two differing keys of 4,808. A second XSA0303
selects slot 2 at the same first timer input and random offset.
The reference saved pose is from 18,721 and the candidate from
18,719. Compare the loop-zero input with the same stationary body
in both skins. Keep these distinct from an interpolated script pose.

## Controlled change

Use the [measured slot table](../reference/fixtures/T396/S09-xsa-all.tsv)
by numeric slot on the seven-slot XSA0303. For the first intervention
change just slot 2 under 0. Require the existing generated selector
Contrail_Right, model scale word 3e2e147b and local XYZ then WXYZ words
`c054e4c5 3f54ae11 bfa6d1e0 27cd5c9b b3a22169 3f800000 33a22169`.
Use signed binary32, preserving rounding in body, parent and child
composition. No change to geometry, action input, root, other slots,
selection probability, timer, water logic or random generator.

At water Y 17.5 the reference reads approximately 16.92848778
and takes the shallow-water branch. The prior 18.07275963 is above
water. Check exact words against the screened consumer reading.
Recheck both earlier timer events, the crash burst and the entire
ordinary S09 recording. Compare first divergent entry, state,
scheduled checks, random draws and army outcomes. Require a positive
model read. Reverting only slot 2 must restore the failure.

## Remaining choices

Check actual reads of slots 3 and 6 on the same timer. If observed,
apply their own signed local rows from the same table under 0,
preserving Contrail_Left and Exhaust_03. Require their selected
poses, branch and draw order. Validate each measured addition against
the slot-2 control and the unmodified installed edition. Keep
unobserved slots out of the production change. Continue the earlier
aircraft and water-contact regressions, both T387 controls and the
long AI suites. No replay-specific lookup or per-actor timer override.
