# T659 · Tactical launches and flare defense on Syrtis

## Cases

Use [T637](2027-01-01-storm-replacement.md) with seed 9821 and AREA_1.
Reuse the [observed launches](../reference/fixtures/T224/launch.tsv),
[T233 interception geometry](../reference/fixtures/T233/method.md)
and [T570 production procedure](../../tools/differential/defense.mjs).
Prior launch and intercept ticks describe earlier inputs only.

Test UAB2108 and XSB2108 against a bare target and a target defended
by UAB4201. Include UEB2108 as a control with and without the same
defense. Use one native recording without measurement probes and one
with them for each combination. Only omit the defensive building
in the undefended arm. Compare each pair on its own. The two armies
and the starting commanders stay in the same places.

Use these XZ coordinates and each unit's terrain height. On the pinned
Neroxis 1.23.0 field the height scale is 1/128. The launcher and defense
are at Y 36.9140625. Radar and target are at 36.921875. The line and
nearby footprints span 36.8828125 through 36.9453125. These are initial
heights. Sample the actual pose after placement. Use Land and identity
WXYZ (1,0,0,0), passed as XYZW (0,0,0,1).

| Spawn order | Army | Unit | X | Z |
| --- | ---: | --- | ---: | ---: |
| 1 | 2 | Launcher under test | 322 | 186 |
| 2 when defended | 1 | UAB4201 | 328 | 306 |
| 3 | 1 | UEB3101 | 306 | 280 |
| 4 | 1 | UEB1301 | 322 | 314 |

## Commands and clocks

Hold the starting commanders. At script tick 5 give army two 30,000
mass and 3,000,000 energy with storage for both, then create the
lineup in order. Hold fire except for automatic defense. Disable
launcher auto-build and stop any existing silo work. At 12 order one
tactical round. The two new launchers require 2,400 work at rate 80.
They start with an empty magazine. Observe actual progression and ammo
instead of setting stock. At 340 allow launcher fire and issue a
tactical ground attack at the recorded target coordinates. Keep
observing through 559. Cap playback at beat 560.

## Observations and counterexamples

Both arms record arrivals, resource grants, commands, stock changes,
target health changes and final status. The probe must preserve the
same simulation. Observe actual mount one label, selector and numeric
route. At each launch measure the current target entity and position,
firing body and muzzle, ordered ancestor XYZ and forward vectors, aim,
and opening phase, duration, signed rate and hold status when available.
Keep body and projectile rotations in WXYZ. Record the first live
projectile, full XYZ and velocity immediately and during flight, its
goal, first impact or disappearance, and the receiving entity. Preserve
the order of callbacks within each tick. Do not treat forward direction
as a complete rotation.

UAB4201 may divert an incoming missile with a flare. A collision with
the flare is not necessary for successful defense. Identify the hostile
missile targeted at release, any redirection and target change, radius
trigger and subsequent destruction when observable. Distinguish loss
of a projectile from direct impact. Record whether the intended target
takes damage. Only credit a defense with actual evidence of interception
or redirection and protection against an otherwise damaging attack.
Credit weapon, targeting and resource operations separately. Do not credit
an attempted attack with no launched missile.

Compare native state, view, entry, computed and stored check streams,
markers, orders, timed outcomes and extra output. Separate failure
of the probe to stay neutral from actual provider differences.
Test sensitivity to a changed parent, launch pose, target identity,
ammunition count and a false positive prevention claim. Keep unresolved
observations, missing reports and post-playback differences visible.
Preserve the reference installation, raw recordings and logs privately.
