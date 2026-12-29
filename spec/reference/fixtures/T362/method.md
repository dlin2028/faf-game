# T362 | Sonar upgrades on the T348 beach

The four paired 3840 reference exercises use the T305 headless
writer and reader, seed 9821, engine 3478e1617c8d20e97d5ec1789c58b70ebf759406,
independent T348 beach and ordered reference packages verified by
the differential reference runner
456368cdc06cded97e1ab183ed38a1400204ba03def08d19bcb00f67b40862c8.
Use the revised sonar scripts pinned by pins.tsv. Each pair uses the
same field, authority, commands and cap. The observer adds measurements.
The original mixed probe stopped logging at tick 84 on discarded
animator access and was excluded. The corrected probe protects the
getters and reports unavailable with four -1 values. Its ordinary
script was unchanged and its original ordinary run was retained.

## Reference checks

Check the job's script, native recording and manifest against pins.tsv.
provenance.tsv binds both initialization files and the reader event
and access tables. The two active actions have exactly one read each
when present. Check all live states, scheduled checks, views and
ordered entries through the cap. Ignore post-cap tails for this
exercise. Mixed states first differ after the cap at 971. Each writer
and reader has only the known SessionInit startup fault and the end
marker is present. These are capped local reference tests.

| Pair | Cap | Live states | Checks | Entries | Common markers | Probe points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mixed | 960 | 961 | 20 | 18,903 | 109 | 73,997 |
| uab3202 | 960 | 961 | 20 | 9,885 | 79 | 52,577 |
| xsb3102 | 960 | 961 | 20 | 12,549 | 79 | 21,420 |
| receiver | 100 | 101 | 3 | 737 | 13 | 564 |

All 2,984 live states, 63 checks, 2,984 views, 42,074 ordered entries
and 280 common markers match across ordinary and observer recordings.
The observer-only markers are work, clock, queue, sonar, pose, point
and bank. The registration order, results and file read counts also
match per pair. These figures do not compare the installed provider.

## Orders and transitions

Use the generated fixture. At tick 5 give 1,000,000 ENERGY storage
and ENERGY, then 1,000 MASS at tick 5 and every subsequent multiple
of 20. Spawn the T361 sites facing positive Z at depth 8. For mixed,
upgrade all four sources at 12. Pause actors 1 and 2 at 37, cancel
3 and 4 at 48, resume 1 and 2 at 62 and retry 3 and 4 at 83. Test
each source type alone with the same order schedule, then XSB3202
alone without an upgrade. controls.tsv uses inclusive script ticks.
Values are sampled before the same tick's orders.

The mixed source queues show upgrade 27 at 13 and the first clocks
at 14. The pause is reported at 38 through 62. The clock remains
held through 63. Cancellation removes focus and clock at 49 and the
first replacement pair for those sites, 7 and 8, disappears. At 84
the new focus units are 9 and 10 but the old animator references
are unavailable. New clocks are readable at 85. All four unavailable
observations across the probes match the unanimated source rest.

The mixed replacements complete at 639, 839, 684 and 884 for actors
5, 6, 9 and 10. Active sonar radii are 448 and 348. XSB3202 is
observed on Sub during construction and on Water at 890 and 935.
No sampled queue shows Dive and neither transition state is observed.
Do not infer a captured Dive order from the layer change. The
standalone receiver remains on Water and reads no upgrade animation.
Only the pairs with UAB3202 read its open path. This isolates the
source selection in these scenarios without assigning earlier
ambiguous stock reads to a particular alias.

## Numerical reconstruction

Use the T361 model rests, scales, signed actions and ordered joins.
For each ready source sample the clock seconds equal the previous
script tick's focus fraction times duration rounded to binary32.
The displayed seek is the rounded seconds divided by duration.
All 5,836 ready clocks have rate zero and 5,828 have fractional
key phase. Use seconds times the rounded frames-per-second value.
Apply the key relative to rest in the same observation as that clock.
Use rest when inactive. The four unavailable samples have no measured
clock. Treat rest there as a pose prediction only.

On completed UAS0305, start the V2 pitch reset on slot 16 one script
tick after completion. Compose WXYZ 3f800000 b80dc000 00000000 00000000
with the pre-aim rotation. This predicts all 1,186 forward readings
that rest alone misses. It is a reconstruction of the observed
direction, not a direct measurement of a unique full orientation.

In increasing script tick then numeric slot order per actor,
verify the body and compare composed world XYZ and rotated positive
Z with the measured six components. All 148,558 points across
13,574 actor samples agree bit for bit, including 60,196 points
under active upgrade clocks. poses.tsv hashes the concatenated
little-endian binary32 observed XYZ and forward vectors separately
from the calculated XYZ WXYZ transforms. samples.tsv gives selected
transitions as signed words. Body is Lua XYZW reordered to WXYZ.
The point measurements establish position and direction. Remaining
rotations and intermediate states are calculated.
