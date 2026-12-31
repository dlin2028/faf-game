# T544 · Carrier loss with static land riders

Use the [activation plan](../../../changes/2026-12-31-static-land.md)
with the [pinned inputs](inputs.json), [16 pairs](pairs.tsv) and
[per-recording identities](activation.tsv). Follow the
[differential procedure](../../../../tools/differential/README.md)
on the local Actor Lab field. Use the reference writer and reader,
then the installed [sim-113](../../../reproduction/sim-113.md) reader.
Keep the same commands, seeds, seats, four timer selections per
sinking rider and observation window. Use the ordinary arm to check
that the probes preserve the common state. Read the timers in the
observed arm. Script ticks and completed states have different clocks.

## Earliest change in behavior

In the [four first branch changes](first-branch.tsv), a selected
point is under the water surface on the reference and above it on
sim-113. The scale draw matches. The reference next draws a lifetime
while sim-113 advances to the delay. Position at exactly Y = 12
takes the lifetime branch in all six samples at that height.

| Rider | Scouts | Slot | Script tick | First unequal draw | First unequal live beat |
| --- | ---: | ---: | ---: | ---: | ---: |
| URC0001 | 0 | 2 | 268 | 18 | 276 |
| UEC0001 | 0 | 2 | 275 | 28 | 276 |
| UAL0304 | 3 | 4 | 286 | 38 | None through 500 |
| UAL0111 | 0 | 2 | 287 | 42 | None through 500 |

The first two cases lose agreement in both arms at beat 276
and at the scheduled check at 300. The other two have different
draws despite matching live states. Count the four recordings
with state differences once each. They contribute 900 unequal
live states and views and 20 failed checks. The entry comparison
counts 900 affected ticks across these recordings. The [full
ledger](../T545/comparison.tsv) counts 2,256 unequal entry rows.
Across all 32 recordings, 28 match live states and 14 match the
ordered marker trace. The [trials](trials.tsv) contain 16,357
unequal markers in the base run.

## Isolation

Repeat UEC0001 with [only slot 2 corrected](files.tsv), leaving
the other points unchanged. Both arms recover live agreement.
There are still 2,004 marker differences. Slot 1 changes a later
draw at 287. Apply the [complete six-model correction](../../../changes/2026-12-31-static-rider-controls.md)
to all 16 pairs. The full diagnostic layer matches 16,032 states
and views, 352 computed checks, 153,128 entries, 38,351 markers
and 746 helper draws. The four-scout UAL0111 probe lacks its
stored report at 500. Keep the [tails](tails.tsv) separate.

## Measured limits

The [120 actual timer requests](actual-timers.tsv) include 60 on
each side. Reconstruct every [direct path](actual-direct.tsv)
from the respective rest, scale and parent, with the pitch
contribution when measured. Two extra rows describe ancestors
that no longer contribute on the incorrect URL0111 binding.
The [loading observations](hoist-world.tsv) cover 726 points.
160 use the current body and 489 use the previous translation
and normalized rotation. The other 77 use a translation inferred
from root position at [17 observations](hoist.tsv). They can
check the child transforms conditionally.

Six of seven riders reached the timer. It read 11 of 16 changed
unit and slot combinations. UEC0001 slot 3 remains unobserved at
the timer. OPE6003 uses the UEC0001 model at a different scale,
lost its seat at 250 and disappeared at 253 without reaching the
timer. No game outcome or ordinary production order for these
diagnostic units is established here. These bounded tests do
not establish service or Neroxis compatibility.

Run `node --test tests/differential-static-land.test.mjs tests/sim-114-controls.test.mjs`
to check the plan, activations, timer decisions and model changes.
