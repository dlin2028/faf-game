# T672 · Assignment versus launch

Use `incomingAssignment` and the [T672 specification](../../../changes/2027-01-01-release-assignment.md).
Reconstruct [the observation stream](events.tsv) with [T670's frame
tables](../T670/README.md). The [callback timing](timing.tsv)
distinguishes acquisition from a regular poll. The added observations
leave both members of each [pair](summary.tsv) aligned.

Sim-128 diverges at tick 261 in both funded URL0001 recordings.
The first unequal scheduled check is 300. The two runs differ in 82
states and views, two checks and 112 entries. Weapon 6 selects slot 9
at 258. Weapon 2 [selects slot 6](assignments.tsv) at fraction 0.75 on
tick 261 and refreshes it for [the projectile](shots.tsv) at 262.
Both direct attacks select torso 2. The earlier head discrepancy does
not explain this first live difference.

The [T671 single-channel control](../T671/arms.tsv) recovers both live
runs. The full control also recovers all 4,831 unequal T672 markers.
Check [contacts](contacts.tsv), [stored reports](checks.tsv) and
[post-playback output](tails.tsv) separately.
