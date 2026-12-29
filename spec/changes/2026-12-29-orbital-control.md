# T403 · Opening the deployed satellite

At the second S50 difference after the [ship roots](2026-12-29-naval-alternates.md),
state 21,965, only 5040007b of 3,728 ordered entries differs in the
first comparison. The tracked point is 17 of XEA0002 under 11,
7, 1 and 0. The earliest reported differing local on that route
is 11. Verify each parent and the effect of releasing from the
[launcher](2026-12-29-satellite-release.md) independently.

The V2 declaration of group 298 has no earlier receipt. Require a
positive read on the reference at the deployed action and a measured
absence on sim-94 before adding the following dependency. Compare
the actual open with group 297 separately. Do not infer a missing
dependency for any other client or script.

| Virtual path | Reader | Version | Frames | Duration |
| --- | --- | ---: | ---: | ---: |
| /units/xea0002/xea0002_aopen02.sca | units.scd | 5 | 61 | 2 s |

Use the independent action encoder. Preserve the measured signed
sample for each contributing control, including its quaternion sign
and zero components. Scale per the V2 roster after computing the
delta from the unscaled rest. Reject a changed hierarchy, selector,
rest pose, action clock or signed channel hash. Use the simulation
selector at the numeric slot of the generated model. Bind in numeric
order. Preserve 297 and any independent geometry unless another
consumer observation identifies a separate dependency.

Compare a clock-only intervention with the measured parent chain
on the same unmodified recording where practical. Preserve all
previous prefixes. Re-evaluate the action phase and controller order
at 21,965 including prior animation layers. Verify controller inputs,
the emitter and the ordinary checks through the recorded end.
Report the next unequal state separately. If the earlier launch
correction alone fixes this event, keep the evidence of the read
and distinguish a missing action from a demonstrated cause.

## Measured binding

Use slots 0 XEA0002, 1 Turret_Pivot, 7 Turret_Barrel01, 11
Turret_Barrel02 and 17 Turret_Barrel_Muzzle in order, each a child
of the preceding slot. The first three contribute their measured
constant controls. The latter two move. Require the five screened
signed streams and leave the other slots outside the new action.
Check that group 297 still matches on all five.
