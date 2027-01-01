# T656 · Support commander presets on the generated field

## Question and cases

The [T605 construction trials](../reference/fixtures/T605/README.md)
used direct creation of the 25 registered presets. They did not
establish when the assigned enhancements took effect, whether an
automatic upgrade replaced its predecessor, or how that affected
a moving muzzle. Resolve these separately for every preset.

Select the 25 [T306 variants](../reference/fixtures/T306/capabilities.tsv)
whose IDs match a support commander's base ID followed by an underscore
and preset. Sort by full ID. Include an unmodified base from each faction.
Use the full lowercase ID for creation. Record its actual ID. The assigned
preset names preserve case. Use the actual runtime order and validate
membership against the 45 assigned [items](../reference/fixtures/T306/enhancements.tsv).
A later item can replace a prerequisite in the same slot. Count a current
item only while installed. An assignment list is not proof of activation.

Start with UAL0301 SimpleCombat, UEL0301 Combat, URL0301 Combat and
XSL0301 Combat and the four bare controls. Their expected main
weapon radii change from 30 to 40 for the first and 25 to 35 for
the other three. The trial tests reach at an intermediate distance.
It cannot identify the exact maximum from a single launch.

## Paired scenario

Use the [T637 procedure](2027-01-01-storm-replacement.md) on Syrtis,
seed 9821, AREA_1. Hold both starting commanders. One actor and one
enemy per scenario. Use terrain height for Y, Land, and identity
orientation WXYZ (1,0,0,0), passed as Lua XYZW (0,0,0,1).
Use an ordinary case and an observed repeat.

| Script tick | Operation |
| ---: | --- |
| 5 | Create the held actor for army one at XZ (328,342). Create its held allied UEL0103 spotter at (350,348). |
| 10 | Allow the actor to acquire and fire on its own, state 2. |
| 20 | Create a held enemy XEL0305 at (360,342). Keep direct attack orders absent. |
| 60 | Issue an ordinary move to (340,342) for the actor only. |
| 179 | Stop sampling after recording actual survivors. Cap playback at beat 180. |

Record common arrivals, orders and termination. In the observed case
record the assignment including name, base and ordered item IDs on
creation. Sample slot membership at ticks 5 through 10 and on actual
launch. The reference completion rule starts a one-tick delay before
application to a living actor. Distinguish scheduler order within one
tick from a genuine additional delay. Preserve the first observed
activation, replacements and absences. An overwritten prerequisite
might never be observed as a current item.

On each script tick read body XYZ and WXYZ, signed velocity, the walk
clock if present, the main weapon’s current reported maximum radius,
target identity and current direct sight. On actual
fire check the live main weapon label, numeric index, target entity,
selector type and value, resolved muzzle position and ordered numeric
ancestors. Preserve positions and forward directions before and after
creation, exact available aim and recoil readings, and projectile birth
XYZ, WXYZ and velocity. A forward vector does not establish roll.
Report missing controllers and selectors. Retain independent body data,
including held ticks and fractional animation phases during movement.

## Verdict

Require actual displacement and advancing walk samples for walking.
For target acquisition require a visible enemy and its selected entity.
For main weapon fire require an actual creation on that enemy and a
live projectile. Compare long-range births before the move separately
from later births. Bare units can legitimately have no long-range shot.
A missed opportunity, absent controller or dead target cannot establish
the unobserved case. Quarantine script faults separately.

Compare each arm with its own recording on the pinned reader. Use
equal commands, settings, map and seed. Check every live state, check,
stored report, view, ordered entry, marker and result. Attribute
operations only for verified neutral pairs. Report post-cap differences
separately. An instrumented-only difference is a measurement gap until
confirmed in ordinary behavior. Test sensitivity to an incorrect slot,
an incorrect installed item, a changed launch vector and a broken pair.
Keep all raw observations and recordings private.
