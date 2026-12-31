# T563 · Restore power and fabricator controls

Follow [the production cases](2026-12-31-power-production.md).
Sim-114 has 5,880 unequal points through beat 250. The first
direct differences occur at tick 5 when the game creates a
rotator or slider. The bank, state and control schedules agree.

## Isolate the confirmed paths

Start from the existing independently generated sim-114 frame sets.
Use the [measured local controls](../v2/attachments/controls.tsv)
joined by model ID and numeric slot. Check each parent, slot
name and binary32 component against T562 bindings. Preserve
the attained root, original scale and every unlisted slot. Use
the [silo method](2026-12-31-silo-production-controls.md) for
unscaled XYZ, WXYZ and the inverse bind matrix.

| Model | Slots | Immediate parent |
| --- | --- | --- |
| UAB1201 | 1 | 0 |
| UAB1303 | 1, 2, 3, 4 | 0, 1, 1, 1 |
| UEB1101 | 2, 3, 4, 5, 6 | 0, 2, 2, 2, 2 |
| UEB1303 | 1 | 0 |
| URB1303 | 1 | 0 |
| XSB1301 | 1 | 0 |
| XSB1303 | 1, 2, 3 | 0, 0, 0 |
| XAB1401 | 1 | 0 |

Use the existing game controller order, acceleration, signs and
timers. Do not add animation clips or infer a parent from the
similarity of names. In particular leave UEB1101 slot 7 on 1.
Reject cycles, absent parents, repeated slots, unknown names and
a change to any independent part. Preserve all historical forms.

Run the paired five cases on this diagnostic model layer. Expect
4,172 differing samples on the seventeen listed points to become
equal. Require every measured rotator angle and timing to match
and all ordinary arms to stay aligned. Confirm that swapping one
slider's parent or one axis cannot pass these checks. The 1,708
direct poll differences on seven other points require separate
evidence of their consumers. Keep them out of this first layer.
