# T432 · URA0302 trailing point

Use the extended T414 S51 recording. Sim-97 carries the corrected
body through the earlier rider link. At completed state 38,958 a
water timer selects numeric slot 4 on the five-slot URA0302.
The observed surface is Y 15. Reference Y 14.80330944 is shallow.
Candidate Y 15.34397411 is above. The two waits have bit patterns
`3f018ccf` and `3f701824` respectively. The random tables agree.
Their cursors are 285 and 286. One ordered entry differs out of
6,298.

Apply only the signed [V2 control](../v2/attachments/controls.tsv)
for `ura0302` slot 4, `Contrail_Left`, parent 0 and scale
`3eb33333`. Retain the corrected root from sim-97, the other
controls and independent surfaces. The local pose before scaling is
`c05d8adb 3b6cca00 3f9131fc 27cd5c9a b3a22169 bf800000 b3a22169`.
Recompute the affected inverse bind. Do not modify event selection,
the surface test, wait, random state or any replay input.

Verify the isolated difference through the end of the extended
game. Keep subsequent unequal events distinct. Repeat S47 and
the earlier capped S51 test to guard the existing link correction.
Treat unobserved sibling controls separately.

## Observed result

Both [saved banks](../reference/fixtures/T432/T432.md) have the
same pose at this read. Its position is established but the choice
of bank is unresolved. The [single-point intervention](../reference/fixtures/T432/trials.tsv)
matches all 44,212 live states, 885 checks and eight timed results.
The other three points require separate trials.
