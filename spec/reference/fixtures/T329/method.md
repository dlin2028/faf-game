# T329 · Joint operation coverage on sim-90

Follow the [batch procedure](../../../../tools/differential/README.md)
and [contract](../../../changes/2026-12-29-batch-coverage.md).
Run the sixteen T305 defaults, the six T305 guided and reduced
jobs, two T312 arms jobs, four T315 sink jobs, four T325 shield
jobs, four T328 power jobs and four T330 service jobs. Use the same
installed historical profile throughout. Its manifest SHA-256 is
`076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1`. Use the reference mounts and
match seed 9821 from [T305](../T305/method.md). Compare from the
receipts again with each work root in batch order. The ordered union
of the individual trial reports agreed exactly with the joined report.
The measurement covers 20 pairs without an observed probe effect.

All [40 trials](trials.tsv) matched every in-cap state and view
(15,390 of each), 342 computed checks and 217,052 ordered entries.
There are seven differences in 57,053 markers. See [T318](../T318/method.md)
for the affected UES0202 reads. Two native reports are absent.
Post-cap readers differ on 326 view rows and 3,656 ordered entries.
No trial passed a strict full-stream comparison or established
a natural end.

The [26 mechanics](mechanics.tsv) span 6,133 applicable pairs in
the T306 roster. Of these, 36 have matching observations, 100 are
blocked in this screen by unresolved or conditional models, and
5,997 remain untested. There are no differing pairs under these
26 categories. The separate attachment probes retain the seven
discrepancies. Count each actor under its own identifier. A match
covers only the operation shown in the recorded case.

## T328 · Power interruption

Regenerate the [four scripts](../T328/pins.tsv) with `--family power`.
Compare the [timeline](../T328/timeline.tsv) and [streams](../T328/streams.tsv)
under the [supply schedules](../../../../tools/differential/POWER.md).
Delayed power caused protection to drop at 41 with the bit still set.
Supply fell to 80 percent at 42 and returned to full at 74. Protection
returned for tick 81 alone and stayed active from 133. The final hull
was 600 versus 1,000 in the control. The probes shared the same
[aim](../T328/aim.tsv), [launch poses](../T328/poses.tsv) and
[births](../T328/shots.tsv). These tables use signed binary32 words,
WXYZ after reordering, and a direction where roll was unavailable.

## T330 · Service orders

Run [the four cases](../T330/pins.tsv) with `--family service`.
The observed engineer was URL0105. UEL0105 and XSL0105 have checked
input paths only. The [three sites](../../../../tools/differential/SERVICE.md)
use different targets. After clearing at 26 and reissuing at 60,
repair completed at 174 versus 139. The original capture target
disappeared at 186 versus 138. Reclaim removed the structure at
196 versus 162. The final census confirmed the new owner despite
an entity change. Compare the [work transitions](../T330/transitions.tsv),
[screened points](../T330/poses.tsv) and [stream counts](../T330/streams.tsv).
The [sixth entry type](../T330/lane.tsv) occurred at 222 versus
188 in both variants. This is an observed entry and timing, with
no assumption about its internal object class.
