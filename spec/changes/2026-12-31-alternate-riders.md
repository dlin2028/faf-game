# T519 · Carrier loss with alternate rider actions

Use the [T422 carrier setup](2026-12-29-cargo-water.md) and the
[T516 observations](2026-12-31-seraphim-cargo.md). Identify the
loaded death and transport inputs by path. Multiple actions have
the same frame count and duration. A prior match for one input
does not cover another.

| Rider | Transport class | Watched chain | Death groups | Fold | Family prefix |
| --- | ---: | --- | --- | ---: | --- |
| URL0106 | 1 | 0 → 1 → 4 | 245, 246 | 247 | cargoLight |
| XAL0305 | 3 | 0 → 1 → 5 → 10 → 14 | 288, 289, 290 | 291 | cargoHeavy |

The injury pairs loaded 246 and 288. The S39 recording includes
a URL0106 timer with 246. A nearby timer in [S30](../reference/fixtures/T435/S30-20149.md)
does not establish the owner of the XAL0305 slot 14 observation.
Use the controls above to test the uncovered selections directly.

## Selection and checks

For each rider, append the number of preceding scouts to the family
prefix. Start at zero. Generate both the ordinary and observed arms
with seed 9821, URA0104, the flat Actor Lab field and loss at tick
250. Increase only the number of scouts, in order through eight,
until each death path has an ordinary and an observed activation.
Keep repeated choices as controls. If no selection appears, report
the action as untested under these conditions. Observe the actual
seat rather than assuming a previous assignment.

Check identical options, commands, mounts, reference bytes, common
events, every completed state, view and entry through beat 500 and
every scheduled check including the cap. Treat loss of observer
neutrality, a missing report, failed attachment or absent active
path separately. Compare later frames and end conditions separately.

Record the first differing operation and its inputs on the unmodified
installation. At helper creation, attachment and each timer, identify
the caller, numeric slot and active parent path. Measure body and
local XYZ, signed WXYZ, scaled rest, fold and death phases, controllers
in order and the final reading. Use binary32 words and the T516
fractional phase rule. Distinguish a directly read rotation from
one reconstructed using the parent and forward vector. Keep previous
and current state, timer offsets, surface side, draw cursor, lifetime,
wait, body trajectory and removal distinct. Preserve uncertainties.

Change only contributors to measured differences. Require a failing
case and a control for each intervention. Check actual activations,
helper pose, ordered effects, removal, live streams and the original
controls without the diagnostic layer before claiming an installed
correction. A difference in an unused channel alone is insufficient.

## URL0106, six scouts

Both readers use group 245 with 247. All six observed fold tracks
match the installed sim-109 action. Compare the death root at
script tick 265, phase `4021af6a`, then helper birth, attachment at
272, and the timer on 0 → 2 → 5 at 277. The reference Y
`414213b6` exceeds the water level 12. The installed reading
`413df3c1` falls below it. At draw 31 compare the reference wait
with the additional lifetime and subsequent wait. The two arms
show 229 unequal states from beat 272 and five checks from 300 on
both sim-109 and sim-110.

Keep the existing 15-frame clock and bind the root as URL0106.
Compare a root replacement alone against that replacement with the
observed missing slots 1, 2, 4, 5 and 7 appended in numerical order.
Use signed XYZ WXYZ from the measured parent paths, preserving rest
and scale `3c75c28f`. Keep 246 and 247 unchanged. Check all
timer calls, including the branch at slot 5, and removal at 427.
Use the earlier six counts as controls. Do not extrapolate from the
candidate-only slot 6 observation.

## XAL0305, zero to three scouts

Groups 290, 290, 289 and 288 occur in that order. All use 291.
On sim-109 the first three pairs differ in live state at beats
272, 272 and 274 respectively. The fourth remains aligned in
live state and has 1,635 unequal observations on the observed
arm. At script tick 37 the first unequal position is on the
fold path. At 265 the zero-scout pair creates a helper at slot
0 with different XYZ and WXYZ. Check the root before the
independent timer at slot 9.

Use the existing scale `3dc28f5c` and unchanged model. Keep the
matching root on 288 and slots 0 and 1 on 291. Verify these
contributions by slot against each installed action. Replace only
the existing tracks listed below. Append in the order shown.

| Group | Replace | Append |
| --- | --- | --- |
| 288 | none | 1, 3, 4, 5, 6, 9, 10, 11, 14, 15 |
| 289 | 0 | 1, 4, 5, 6, 9, 10, 11, 14 |
| 290 | 0 | 1, 3, 4, 5, 8, 9, 10, 12, 14 |
| 291 | 3, 4, 5, 6, 8, 9 | 10, 11, 12, 14, 15 |

First restore only the two differing roots. Keep 288 as a
negative control. Next include the remaining observed death
contributors. Then add the held fold. Compare the original
scripts, real loads, helper birth, timer samples, draw sequence,
rider motion and checks on each pass. Verify all four pairs with
the complete set. Preserve the lack of a removal in the last pair
through the last observed sample.
