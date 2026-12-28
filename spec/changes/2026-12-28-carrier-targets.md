# Aim at the carrier's six outer attachment points

The [surfacing test](2026-12-28-submarine.md) first diverges with
the new shooter at beat 110. Its two outlets agree at tick 106.
Both acquire the same target on 108. Supplying the sim-42 UAA0310
model alone to a reference reader delays the first pair to 111 and
changes three checks. Supplying only the new XSS0304 model and
action preserves 110 and all reports. Check the target independently.

Use the [T15](../reference/fixtures/T15/targets.tsv) case-sensitive
target order 15, 14, 18, 19, 20, 21, 22, 23. Preserve the
[prior](2026-12-27-flight-weapons.md) root, aim points, weapons,
docking controls at 14 and 15, existing aircraft drawing and all
other levels. The six points below are direct root children, numbered
`Attachpoint03` through `Attachpoint08` in order. No flight clip
was read in [T06](../reference/fixtures/T06/access.tsv) for this
aircraft. Stationary airborne hold has no identified manipulator
on these controls.

A read-only specification review of the pinned T01 inputs established
the following parent-local controls in world units. Divide by decimal
.04 before rounding once to binary32. Round WXYZ once. The origin of
a target point uses its parent's rotation, independent of its own
facing. Preserve the asymmetry at 21.

| Slot | XYZ | WXYZ |
| ---: | --- | --- |
| 18 | 9.228087, .20521416, 7.8096695e−6 | .7071067, 0, .7071068, 0 |
| 19 | −9.228087, .20521809, 7.8096695e−6 | .7071071, 3.3717478e−7, −.7071065, −3.3717478e−7 |
| 20 | −6.5252435, .20521523, 6.525251 | .9238795, −1.6514079e−7, −.3826835, −4.3335888e−7 |
| 21 | 6.5252435, .20521706, −6.525235 | .4617484, −1.013905e−7, .88701093, 1.013905e−7 |
| 22 | 6.5252423, .20521523, 6.5252515 | .92387956, −1.2903122e−7, .38268334, −1.2903122e−7 |
| 23 | −6.5252435, .20521706, −6.5252356 | .3826832, 4.13817e−7, −.9238796, 1.0230815e−7 |

Reject missing or exchanged names and changed parent links. Require
the first pair at 110 and all states, checks, views and ordered entries
in `flak`. Repeat the earlier flight, carrier and moving controls.
Do not retime firing, change native aim or fix a target index.
