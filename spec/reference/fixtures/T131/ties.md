# T131. Preserve deposit order separately from distance ties

The [second plan](diagnostic.md) stopped at U-00. The observed
reader reached the first method call and returned both deposit
lists at tick 55. The geometry check rejected the result. At home
1 the first two mass markers in the calculated ranking were 001
and 000. The prediction file listed 000 and 001. Both have squared
distance 180.5. A stable sort by distance alone preserved two
different input orders. The second list came from the save file.
The first came from the actual resource query. The [method](method.md)
requires matching centers and types and retaining query order.
It makes no prediction about query order relative to file order.

Keep the failed admission. The additional T129 reader and 30
processes on the ten remaining cases never started. Keep any
independent analysis of this refusal separate from the new trial.

| Second attempt | SHA-256 |
| --- | --- |
| Plan | `1bc3752420ac4c47093a41243a9c6fa187e8cdcc7328224060f7c342c0765dd0` |
| Control receipt | `d4d4a1e6bf91d743cf25ffb5910f8b35b225e020df0760f5a520f4000c189cb7` |
| Observation log | `413353f89b1cd679311603d2d6b25162e592127c7a9963d2e9e8eef7c14a509c` |

## Third plan

Repeat all 11 cases on a new seal with the same predictions,
maps, observers and controls. Preserve both returned lists in
native order, including the original ordinals, rectangles and
distances. Keep the class, count, uniqueness and exact coordinate
checks. After verifying the one-to-one correspondence, rank a
separate copy of the measured centers. Sort by increasing squared
distance from each planned start, breaking ties by marker order
in the original save on both sides. Use measured coordinates in
the calculation. No replacement of a measured value is permitted.

In a synthetic control, reverse the 42 mass entries and renumber
their ordinals. Require a reversed observation history and exactly
the same per-home rankings. Reject an unrenumbered reversal,
a duplicate, a missing midpoint and a changed coordinate. Keep all
other refusal conditions and the original scoring rules.
