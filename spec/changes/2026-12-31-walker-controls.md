# T524 · XSL0304 rider and sinking controls in sim-112

Start with sim-111 and the [T523 trials](2026-12-31-walker-rider.md).
The three selected death actions share the same torso. Restoring
that parent alone can change the timer decision at the feet.
Use all the [measured contributors](../reference/fixtures/T523/inputs.tsv).
Do not substitute a fixed pitch, position, roll, wait or lifetime.

## Construction

Check the [bindings](../reference/fixtures/T523/bindings.tsv) in
ascending group and slot order against the unchanged model, scale,
rest transforms, prior names and channel digests. Apply the existing
[local sample rule](2026-12-31-rider-controls.md) to
[23 signed XYZ WXYZ tracks](../reference/fixtures/T523/values.tsv).
Preserve the original frame counts and binary32 action durations.
Replace only the two unequal roots at their existing index. Append
each remaining list in order.

| Group | Replace | Append |
| ---: | --- | --- |
| 427 | 0 | 1, 2, 3, 4, 8, 9, 13 |
| 428 | none | 1, 4, 5, 6, 9, 11, 13 |
| 429 | 0 | 1, 2, 3, 4, 7, 9, 13 |

Only slot 11 in 428 has negative adjacent quaternion dot products
below −0.000001. Those transitions end at zero-based samples 15,
24, 26 and 32. Authenticate the entire 61-row signed channel for
Back_Right_Leg_B02 on that action before allowing these signs.
Keep the matching 428 root, inherited slot 12, fold group 430,
unpack, walk, models and all unrelated paths unchanged.

In the observed sequence, the fold clock returns to time 0, rate 1,
duration 0 at tick 256. Leave the fold out of the subsequent
composition. Interpolate the active death, form its delta from rest,
scale translation and apply it locally. At slot 9 use the observed
pitch controller after the action and before the parent. This
controller already exists in the engine. Its inferred
[contribution](../reference/fixtures/T523/pitch-fit.tsv) belongs
only in the comparison.

## Verification

Require the three action bytes to equal the T523 combined layer
and reproduce all unrelated files. Check every contributing local
and world transform at helper creation, reattachment and timers.
Check that omitting the pitch and applying rotations in reverse
order cannot satisfy the same observations. Reject an altered bit
in the signed track, previous edition acceptance, excess controls,
or a changed clock.

Verify both independent installations and run all four ordinary
and four observed recordings without a layer. Compare 4,008
states and views, 88 scheduled values and 37,648 ordered entries,
including the controls that restore helpers but change a later
timer. The combined intervention has 13,014 markers including
197 helper calls. Keep post-cap differences separate. Repeat
the paired suite, transport, T114, T03, T04, T07, combat and AI
regressions. Keep Player selection and the default edition.
