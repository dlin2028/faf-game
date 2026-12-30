# T444 · Water reads on loaded carriers

Use the [sequence and reconstruction rules](../../../changes/2026-12-30-carrier-water.md).
Generate `carrierPilot`, `carrierReverse` and `carrierLand` with
[the paired runner](../../../../tools/differential/README.md).
Their measurements are in `pilot`, `reverse` and `land`. Each
window records the recording and script, timed checks, pair neutrality,
loads, callbacks and draw sequence. In `timer-order.tsv` the previous
and current action columns are raw binary32 values. Look up the point
by carrier, script tick, serial and draw. `paths.tsv` includes the
parent routes. Only the measured controls below enter the correction.

## Intervention

Keep the model and the original independent geometry. Recreate the
action at the original frame count and duration. In each group join
`inputs.tsv` to `values.tsv` on `refSha256`, check slot, selector,
parent, rest and scale, overwrite existing channels by numeric slot
and append missing ones in ascending order. Retain unrelated channels
and check the complete signed sequences. Use the existing transfer and
consumer controls first. Require identical overlapping measurements.

| Group | Slots | Reason |
| --- | --- | --- |
| UAL0303 89 | 4,5,9,10,13,14 | Rider before pickup |
| UEA0104 120 | 6,7,25,32,33,37 | Reversed landing clock |
| URA0104 191 | 1,2,19,23,27,31,33,34,35,37,38 | Landing |
| URA0104 192 | Same plus 39 | Held open under landing |

[Trials](trials.tsv) compare sim-98 with the [four diagnostic layers](layers.tsv).
Arm a covers the initial carrier slots only. Arm b adds group 89. The
first expansion was rejected at generation for the group 120 rotation
signs. Arm d retains those exact signs and covers the expanded UEA0104
cases. Arm e adds the expanded URA0104 routes. The last two columns of
[water differences](water-differences.tsv) distinguish a changed
selection position from a change of surface side. The first unequal
slot uses the path order in the actual measurement. Both positions
and forward vectors are binary32.

## Results through completed state 500

| Arm | Live | Ordered events | Strict including tails |
| --- | --- | --- | --- |
| Installed sim-98 | 68/68 | 40/68 | 0/68 |
| e, temporary layer | 68/68 | 68/68 | 1/68 |

All 34 ordinary/probe pairs agree on common behavior on each side.
Both arms match 34,068 states and views, 748 checks and 404,950 live
entries. Arm e removes 2,652 rider control differences, 16 changed
read positions and 29 path differences among 475 measured timer
points. No selected position crossed the surface. A total of
142,925 event rows match. After cutoff, arm e still differs on
516 view rows and 1,172 entry rows. No state or check recovery is
attributed to these changes.

The reference-only projection has 34 residuals among 475 points.
Its approximations do not replace the measured native paths. The
unresolved group 192 turret observations in `land` are retained
separately. They are excluded from the intervention.
