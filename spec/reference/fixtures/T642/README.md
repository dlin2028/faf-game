# T642 · Rear launch at a generated shoreline

Use the [Syrtis placement](../../../changes/2027-01-01-generated-shore.md)
and the `shore` family in the [paired runner](../../../../tools/differential/README.md).
Check the original generated field, terrain and diagnostic identities in
[identities.tsv](identities.tsv) before comparing the two [inputs](reference.tsv).
The ordinary 239 markers agree with the common sequence of the 1,935
observations. Keep the same seed as [T640](../T640/README.md).

The [earlier readings](earlier.tsv) first differ on X at tick 179.
The missing slot 7 contribution in action 273 accounts for 115 of
1,190 [point samples](projection.tsv), including the four descendants
in the rear branch. The [rear launch](launch.tsv) at tick 187 differs
at the muzzle and projectile birth. [Projectile 3](projectile.tsv)
contacts terrain at 192 in the reference and 193 on sim-125. The
extra updates shift the callback stream. Keep the 1,234 unequal
probe rows in order. Do not recalculate that count after alignment.

Both sim-125 arms differ on seven states and views and 24 ordered
entries, with two extra entries per arm. All scheduled checks agree.
On installed sim-126 the [same two runs](arms.tsv) agree through tick
252 on 506 states and views, twelve checks and stored reports,
22,236 entries and 2,174 markers. Retain the extra output after
playback separately.

All eight [contacts](contacts.tsv) are observed. No tower launch
selects moving slot 44 in this case. Keep the later association in
[flight.tsv](flight.tsv) distinct from a launch-time read. Two
nonfinite goal observations remain explicit. Use the [clocks](clocks.tsv)
and [stage counts](stages.tsv) to check the transition.
