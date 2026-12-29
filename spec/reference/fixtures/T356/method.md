# T356 | Contact order and movement points

Use the T354 travel plans and paired pins A through D. The reader is
4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284.
Reference manifests specify the diagnostic field, retained FAF 3840
packages and original archives. Travel91 uses the same field over
installed sim-91, manifest 52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e.

The P355 comparison is a diagnostic overlay. These are capped local
scenarios. A has unprefixed tables. B, C and D use b-, c- and d-.

## Apply and verify

Use anchors.tsv to change parent and unscaled signed rest together.
Bind inputs.tsv to values.tsv by digest and to the candidate selector
at the numeric model slot. Keep previously verified names, other
channels, clock and masks. Expand a singleton column to the frame
count. Verify the SHA256 over little-endian binary32 XYZ WXYZ rows.
All 76 inputs passed this check. Loads gives the reference and
candidate reads for each member, with the native recording digest.
Do not reapply the separate T349 and T355 rows in B.

| Window | Groups | Rest points | Channels | Unequal points on sim-91 | Reference contacts | Sim-91 contacts |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | 0–2 | 10 | 34 | 12,388 | 182 | 230 |
| B | 3–9 | 4 | 36 | 20,442 | 203 | 207 |
| C | 10–16 | 0 | 6 | 1,758 | 0 | 0 |
| D | 17–23 | 0 | 0 | 0 | 109 | 109 |

P355 leaves all A differences and 8,543 B differences. The 48 original
sim-91 comparisons already agree on 15,228 state and view pairs,
348 scheduled checks and 195,984 ordered entries. Require those
results and identical ordered marker streams, including the 125,842
points and 494 reference contacts. No change is needed in D.

## First active contact

XRL0403 uses the retained XRL0404 model. In group 343 preserve
the T345 controls at 25–41 and the absent tracks at 3, 6, 9, 12.
Replace 2, 5, 8, 11. At state 15 the measured clock words for
rate, seconds and phase are 40666666 413a1734 43ae75c1. The phase
lies just below the end of the cycle despite positive displayed
rate. Apply the V2 interpolation, join with inverse unscaled rest,
scale delta XYZ and join with scaled rest. Apply foot controls
after motion. All four legs show changes in both the first and
second leg rotations. The nearest differing walk input for slot 9
is 8 on 0, 7, 8, 9. The controller also changes 7. Keep 7's already
matching animation input. Preserve numeric and parent order.

Compare stages and steps from the reference and candidate keyframes
at state 15 and their previous local poses. Prefix SHA256 is
7adff7f7d199792263e8148dc377c27e52d41f2be508fc2c9229bb113cf20e6b.
Both reproduce the first 17 native states. The terminal world pose
uses the current body, yet contact coordinates use the preceding
body as in T349. At tick 15 the local Y for Left_Footfall_01 is
0.14376258850097656 versus candidate 0.002681732177734375. The
reference skips slot 9 then emits 12, 3, 6. The candidate emits 9
first. Apply the T349 rearm rule with a positive-duration walk clock.
UEL0001 reports a zero-duration placeholder through script 15.
Across A, B and D all 1,040 observed callbacks on the two arms
match that threshold rule and the local coordinates exactly.
For XSL0301 neither foot crosses the threshold. Both builds lack
contacts there. The point mismatches are on exhaust slots 16 and 17.

## Additional controller evidence

UEL0309 applies AWheels 169 before held AOpen 168. Apply 168 at
phase zero from script 6. The rate is zero. State 105 starts 169
at +1, clamped at the last key until state 257. Reverse at -1
from 258 to 274 inclusive. Use T355 binary32 accumulation. Omit
169 outside that interval. Both native masks cover all 16 slots
while active. Prefix 5b627b0b29670badfe2346f9a498fcc74e7ea25db472a432b642a1ff39e8f50e
reproduces 264 states. All 11 stored snapshots and their preceding
poses confirm the calculated route. This order predicts all 2,513
point rows per provider. Reversing the order loses 21 on reference
and 676 on sim-91. Group 168 slot 9 has a positive binding but no
separate observed effect in this interval. Keep XEL0209's return
specific to its command plan. The B callback is at 235, so reverse
from 236 through 252.

For UEL0307 group 167 and UEL0401 group 170, phase zero from script
6 reproduces all observed route XYZ and forward readings. Apply
the six signed bindings in C. The clock rate in those scenarios
is unmeasured. The timing tables use script sample n+1 for completed
state n. The calculated tables report motion-only results. Additional
foot controllers can change these results. Full local and world
rotations are measured or composed from native poses in stages.tsv
and b-stages.tsv. Between native samples use observed XYZ and
forward from T354. Unmeasured roll remains open.
