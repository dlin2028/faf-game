# T640 · Two consumers of the moving rear assembly

Follow the [beach specification](../../../changes/2027-01-01-rear-torpedo.md)
and generate the `rear` family in the [paired runner](../../../../tools/differential/README.md).
Hold the match seed at 9821. For each tower placement compare the
ordinary recording to its probe through tick 252. The [four inputs](reference.tsv)
pin the script, recording, settings and output streams. The probe adds
observations in callback order. Derive the common stream before comparing.

## Mechanism

On sim-125 both probes first disagree at script tick 184, on the Y
component of a URS0201 point. [Action 273](controls.tsv) lacks the
contribution at slot 7. Its motion reaches slots 19, 23, 25 and 44
in order. Use the [clocks](clocks.tsv), [observed points](observations.tsv)
and [projection](projection.tsv) to test each ancestor separately.
The correction must operate in the local hierarchy before either consumer
reads slot 44.

* With the tower placed at tick 160, the tower reads the moving target
  point at 194. The [launch record](launch.tsv) and [flight goals](flight.tsv)
  isolate one unequal target and three unequal goals. All four ship
  launch points and births in this pair already agree. Each recording
  has 30 differing states, 30 differing entries and one failed check.
* With the tower placed at tick 183, the ship reads its rear exit at
  187. One muzzle and birth differ. Five states and ten entries differ
  per recording. No scheduled check detects this shorter interval.

The [controlled changes](layers.tsv) test the omitted channel alone
and in sorted slot order. Both recover the [two pairs](arms.tsv)
without changing the scripts. Preserve the [earlier values](earlier.tsv)
and [stage counts](stages.tsv) to distinguish a live recovery from a
probe-only correction. Twelve of the sixteen tracked projectiles have
[observed contacts](contacts.tsv). Four have no observed contact in
this interval. Check the [generated shore](../T642/README.md)
separately. No attack outcome outside these trials is implied.
