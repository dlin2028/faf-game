# Queued patrol and move waypoints

Generate the [four cases](../../../changes/2027-01-01-queued-patrol.md)
with `node tools/differential/main.mjs plan --family patrol741 --out out/patrol741`.
Use [T740](../T740/README.md) terrain, actor, funding and prop checks.
Both orders were issued together at 12. [Queue transitions](changes.tsv)
retain the intended destinations. Crossing X below 73.5 and above
79.5 in alternation distinguishes a true return from settling near
the first point.

Patrol kept two orders through the last poll. They rotated at 91,
146, 201, 256 and 311. [Westward crossings](crossings.tsv) occurred at
90, 200 and 310, with returns at 143 and 253. Automatic work on the
same boulder lasted from 19 until 37. No other reclaim was seen.
Move crossed at 81 and 160. The queue dropped to one at 97 and
emptied at 174. Motion stopped at 178 without reclaim. The
[extrema](extrema.tsv) and [measured paths](paths.tsv) show the turns.
Neither branch landed on both exact waypoint coordinates.

The engineer's build animator was present at all 628 probe polls.
Move held rate zero. Patrol held through 18, switched to rate 1 at
19 with time zero and advanced to 0.1 at 20. At 36 it reached
1.6666666269302368, fraction 1. It retained fraction 1 and rate 1.
The [timeline](timeline.tsv) and [orders](orders.tsv) keep observations
separate from actions. The [clock inputs](paths.tsv) use time,
duration, fraction and rate in order. See [root samples](points.tsv.gz)
for XYZ WXYZ and observed XYZ and forward. Movement callbacks do
not prove contact.

Both [pairs](paired.tsv) agreed on all 3,383 shared markers. The
[four recordings](arms.tsv) matched [sim-132](readers.tsv) through 320
on 1,284 states and views, 41,420 entries and 28 checks. Both ordinary
runs matched all markers. The [root comparison](root-comparison.tsv)
matched all 628 engineer readings. The prop retained the same
direction discrepancy as T740 on all 345 observations, first at tick 5.
Its position matched. [Natural reads](reads.tsv) did not establish
use of that root rotation. Keep [draws](random.tsv), [loads](loads.tsv)
and [post-cap differences](suffix.tsv) separate. No strict tail or
terminal result passed.
