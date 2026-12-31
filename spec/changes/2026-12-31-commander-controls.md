# T499 · Commander attachment controls

The [T498](2026-12-31-commander-sockets.md) heat and tactical pilots
first differ from sim-106 at actor slot 16 and 12 respectively at
script tick 5. Both ordinary trials and their observers agree on all
live states and checks. The UEF missile was born on tick 1,444
at slot 22. Its position agreed. Slot 12 is a sibling on the hatch.
Use each remaining pair to test whether the start error extends to
the other two factions and through action transitions.

## Model and action requirements

Use the [signed local measurements](../reference/fixtures/T498/socket-rest.tsv)
in unscaled model units. Keep selectors and numeric order. Require
the following input parents on the generated level-zero model, then
compose world binds through the measured parent at each changed slot.

| Actor | Slot | Old parent | Required parent |
| --- | ---: | ---: | ---: |
| UAL0001 | 16 | 5 | 14 |
| UAL0001 | 18 | 6 | 15 |
| UEL0001 | 12 | 7 | 7 |
| UEL0001 | 17 | 1 | 15 |
| UEL0001 | 27 | 0 | 17 |
| URL0001 | 17 | 2 | 15 |
| XSL0001 | 6 | 3 | 3 |
| XSL0001 | 16 | 8 | 12 |

Each changed slot starts without a child. Bind slot 17 before 27
on the UEF model. Do not change 7 or 22. Check the alias scales on
OPE3001 and XRO4001. Preserve geometry, all other rests, levels and
the simulation controllers.

Test those four models alone first. XSL0001 slots 6 and 16 have
[walk inputs](../reference/fixtures/T498/socket-walk.tsv) on group
405, independently of their moving parents. On this action only,
add the two missing channels in that order using the existing
bindings. Use all 57 frames per slot at the unchanged duration word
`3feeeeef`. Keep exact signed binary32 XYZ WXYZ including constant
components. Validate the signed channel digests. Apply interpolated
motion relative to the unscaled rest using the V2 composition rules.
No other changed slot has a dedicated walk channel.

## Clock qualification

A UEL animator may return zero seconds, rate one, duration zero
and fraction zero before it has a clip. Keep that reading available
in the frame detail. Count a walk only during a positive duration.
A paused clock with a positive duration retains its last phase.
Only count movement with both a measured change of body X or Z
and a qualified clock. Require finite samples, complete numeric or
absent vectors, the expected callbacks and an ordered observation
stream through the final marker.

## Rejection and verification

Compare all fourteen unmodified cases, then both isolated layers.
Require observer neutrality before using a sampled pose. Keep the
first changed script tick, slot, parent, input pose, aim, item and
clock. Reject changes to previously correct shots, inputs, work,
orders, live streams or results. Neither visibility callbacks nor
a corrected pose alone establish a different outcome. Verify the
same case identities and earlier regressions in an ordinary edition
before releasing the correction.
