# T620 · Selected land damage points in motion

Use the [paired exercise](../reference/fixtures/T620/README.md).
Start from installed sim-120 on the two-seat T113 flat field,
seed 9821, limit 121. At tick 5 spawn 24 each of UAL0205 and
XEL0209, 18 XSL0401s and 20 URL0401s. Use the independent
generator for the exact order of supports, commands, spawns
and health thresholds. The opposing commander supplies all
four Normal hits per actor. Keep the target, weapon, motion
and health observations in the ordinary arm. Preserve the
native recordings and control the observer in a second arm.

Each probe records the draw sequence, actual numeric slot,
descriptor, group and actor at the effect call. Retain any
difference between an actual selection and a random candidate.
Keep the marker for the request separate from the later reading
of its world position and forward vector. Include all contributing
parents. Measure body WXYZ, elapsed script times, fractional
animation phases, angle and aim state before the attachment
read. Reconstruct from the local binary32 rest and action
contributions, then apply the angular controls and join the
parent. Do not substitute a display rate for elapsed time.

| Model | Slots to verify | Contributing parent |
| --- | --- | --- |
| UAL0205 | 4, 6 | 1, 2 respectively |
| XEL0209 | 5, 9 | 0 |
| XSL0401 | 7, 22, 23 | 1, 17, 17 |
| URL0401 | 14, 20, 31 | 8, 14, 20 |
| URL0401 | 15, 21, 32 | 9, 15, 21 |
| URL0401 | 29 | 18 |

Each selected path needs its own evidence. A pitch or visual
barrel frame used here does not imply a projectile launch.
Reject changed event order, draws, shifts in live states,
checks, outcomes or common markers. Keep output beyond the
limit and missing measurements explicit.

## Bounded correction

The sim-120 comparison first differs on world X at point 804
of the probe. At tick 19 the ninth emitter uses the XSL0401
bottom claw at slot 23. The ordinary recording stays exact
through the limit. Compare only these [measured controls](../reference/fixtures/T620/inputs.tsv)
against the original generated names, slots, frames and durations.

For UAL0205, XEL0209 and XSL0401 replace the seven local frames
and parents in the table. On URL0401 replace the seven listed
frames and verify the existing local at 9. Retain all model
scales. Interpret the unscaled local words as XYZ then WXYZ.
Recompose from the measured parent without changing geometry.
Reject any new dependent child outside that set.

Append these [motion channels](../reference/fixtures/T620/channels.tsv)
in increasing numeric slot order, leaving all existing tracks
unchanged. Each column gives one constant or as many signed
binary32 words as there are frames. Expand frame first, then
XYZ and WXYZ. Check the digest of the little-endian words.

| Group | Slots |
| --- | --- |
| XSL0401 walk 437 | 7, 22, 23 |
| URL0401 open 262 | 9, 14, 15, 20, 21, 29, 31, 32 |

Keep 262 slots 24 and 25 unchanged. No further action load was
demonstrated on the other two units. Compare the rest frames
alone, motion alone, individual model families and the combined
intervention. Retain caller order, actor identities, holds, aim
and actual rotator readings in every comparison. Check all 747
requests and their parent paths. Require agreement at the effect
call and preserve every previously matched reading in the full
intervention.

## Admission

Require all 86 runtime lists to be empty. Sizes are 1 for the
first two unit types and 3 for the last two. Preserve 344 hit and
band pairs. On regenerating targets the HP observed immediately
before a new hit can exceed the previous post-hit value. Subtract
the scheduled hit from the current reading and round to binary32.
The final observation at 119 is separate. Check all 1,850 draws
and 486 groups. Within each group require a variant draw then a
slot draw with one-based bound equal to the model's slot count.
All effects in that group use the zero-based selection.

After each request require the body, clock and controller readings
in order, then the full parent path from root to selected slot.
Capture one aim on UAL0205, antenna then one aim on XEL0209,
two claws then five aims on XSL0401, and the barrel controls then
one aim on URL0401. Track parent differences separately from
selected points. Reject a missing or displaced row, wrong actor,
changed non-pose field or missing report before classifying an
error as a placement change. A case may recover only if all of
its comparisons through the limit agree.
