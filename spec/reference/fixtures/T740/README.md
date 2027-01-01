# Move, Patrol and Reclaim on Fourteen

Generate the [six cases](../../../changes/2027-01-01-patrol-reclaim.md)
with `node tools/differential/main.mjs plan --family patrol740 --out out/patrol740`.
Set `FAF_GAME_YARD_FIELD` to the verified [T731 map](../T731/yard-inputs.tsv)
for playback. Preserve the two-seat scenario and seed 9821.

At tick 5 the mass withdrawal left 465. The order poll read
465.70004272460938 of 660. The live prop at (74.5, 36.9765625, 223.5)
was 804259994. The reclaim estimate returned 1.5 seconds, zero energy
and 75 mass. All [three orders](orders.tsv) were issued at 12.

| Order | First work | First progress | Rock gone | Work stopped | Last mass |
| --- | ---: | ---: | ---: | ---: | ---: |
| Move | none | none | no | none | 488.30142211914062 |
| Patrol | 19 | 21 | 36 | 37 | 563.2950439453125 |
| Reclaim | 13 | 15 | 30 | 31 | 563.294921875 |

Move went around the obstacle and stopped at 101. The patrol order
left the queue at 91 and motion stopped at 98. Its moving flag remained
false during travel. The largest increase from minimum X was 0.007598876953125.
[Two waypoints](../T741/README.md) exercise a return. Explicit reclaim
required no travel. See the [timeline](timeline.tsv) and [paired summary](paired.tsv).

## Live comparison

The [six recordings](arms.tsv) matched [sim-132](readers.tsv) through 240,
covering 1,446 states and views, 58,788 ordered entries and all 30 checks.
All three pairs were neutral on 2,826 common markers. The ordinary runs
matched every event. Each probe differed only on the rock's direction.
The first difference is tick 5, row 16, root 0, forward X. The
[root comparisons](root-comparison.tsv) show all 702 engineer samples
equal and 290 of 290 rock forward vectors unequal. The rock's position
matched. Both [reclaim calls](reads.tsv) read the rock body without a slot.
These results show no simulation effect from that direction.

[Point rows](points.tsv.gz) contain observed body, local and derived world
poses in binary32 XYZ WXYZ and the sampled XYZ and forward. The static
rock root uses local WXYZ (0.7071067690849304, −0.7071067690849304, 0, 0).
The engineer uses rest at 5 and one rest-valued group 77 contribution
from 6. The [model and action loads](loads.tsv) confirm the file. The
original movement and work hooks missed the clock. Keep [random
observations](random.tsv) separate from inferred causes.

The first coverage pass finished playback and rejected the boulder
as an unknown unit slot. Recomparison with a separate prop inventory
reproduced the identical report. Patrol now has 294 eligible IDs, one
matched and 293 untested here. [Post-cap output](suffix.tsv) differs on
each run. No terminal result or ordinary lobby path is established.
