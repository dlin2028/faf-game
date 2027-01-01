# T731 · XSB0103 rollout on a generated water field

Use the [T722 factory test](2027-01-01-factory-clearance.md) and
its comparison rules with the following field, product, and controls.
The open T684 factory operation is the production of a mobile unit,
separate from upgrading the yard.

## Choose a valid site

At water level 25 require at least 1.5 units of depth over the complete
12 by 15 skirt. Test all vertex heights X−4 through X+8 and Z−7 through
Z+8, inclusive. Check clearance for the product exit separately.
On the T637 Syrtis field, none of 478,170 integer centers inside the
playable rectangle pass this depth requirement. The smallest maximum
height is 24.453125, at (395,449) and (625,574). On the six-seat
generated field, 280 skirts pass and none of those candidates has a
clear four-unit exit corridor. Preserve those rejected site counts.

Use the 512 by 512 terrain and save from the [T677](../reference/fixtures/T677/README.md)
fourteen-seat map `neroxis_map_generator_1.23.0_avkd35zjyaaa4_byeaeaajcucqagkz`.
Identify the directory using `FAF_GAME_YARD_FIELD`. Validate the full
map name and both file digests. Mount a local two-seat harness at
`/maps/lab_yard.v0001/lab_yard` named `Yard Lab`. Render match and scenario
with T637 settings, seed 9821, size 512, retaining the supplied save.
This controlled two-army test cannot establish ordinary field delivery
or full player capacity. Reject any mismatch of case, map, spawn point,
ordered mounts, seed, bytes, script, map size or result manifest.

## Run

Place a complete Seraphim naval factory on Water at (214, 25, 167),
identity, army 1 at script tick 5. The inclusive skirt is X 210–222,
Z 160–175. Heights are 22 through 23.390625. The exit corridor X
212–222, Z 165–181 has minimum depth 1.765625 and nearest prop origin
5.5 units outside by maximum axis. Retain the default rally at Z+10,
with no appended order. At 12 issue one build for XSS0103, the
lowest-work mobile surface ship in its T306 routes, costing 270 mass,
2700 energy and 1350 work at 20 per second. Exclude hover and submarine
products from this selection. Expect 675 work ticks. Compare steady
and paused schedules with separate ordinary and observed recordings.
Pause after the poll at 210 and resume after 225. Keep the T722
funding schedule. Poll through 948, end at 949 and compare through
completed beat 950.

## Determine which operation used the point

Watch factory paths 0/12 (Attachpoint), 0/6/14 (construction source)
and product root 0 through the lift, including partial and held phases.
Sample ship paths 0/1/3/10, 8, 9 and 0/2/4/11, 12 with the muzzle
order retained. Do not add the unavailable rear selector. Measure
both bodies as XYZ and WXYZ. Keep forward readings distinct from
full slot rotations. Watch the rally getter, binding of each actual
named position query, attachment to the builder, beam endpoints,
move-off, release, queue blocking, clearance and departure. Separate
natural GetPositionXYZ calls inside the two roll-off calculations
from the GetPosition call during release. Keep a missing handler or
unobserved call explicit. Monitor slider increments and ownership
before and after the pause and the first free product movement.

At rest predict socket (219.28160095214844,25.007583618164062,
167.2126007080078). Compute exit X from the actual socket, with
nominal Z offset 8 scaled by 1 + 4.4/10, positive toward the current
rally. Compare spin zero, X 219.28160095214844, Y 25 and Z
178.52000427246094. The declared 5.1 horizontal offset is a negative
control. Evaluate the first horizontal squared distance strictly above
the squared half-length (about 4.84) independently of the unblock
tick. Preserve corrected measurements if the live calls differ.

Require identity, matched behavior and separate coverage as in T722.
Replace its eastward displacement check with movement toward the
default rally along positive Z. Ordinary orders, activation and
natural queries remain separate evidence. Report any first unequal
field, exact tick, owner and command. No additional provider
dependency follows from a potential attachment path alone.
