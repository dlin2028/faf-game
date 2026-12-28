# Walking weapons

The four moving points in [sim-46](../reproduction/sim-46.md)
cover a pod and three collision beams. Test whether a walk also
changes projectile launches on small land units. Reuse the
[T113 field](../reference/fixtures/T113/inputs.tsv), trial
`40-urs0201-air-auto-34`. Use the same match, field, scenario
and save. Change only the script for each comparison. The two
commanders hold fire. Wait five ticks. Create the attacker for
army 1, then the target for army 2. Set both to hold fire. Use
identity orientation for every unit.

## Two approaches

For each ground weapon use UEB1301 as the target at (116,16,82).
For the close shot place the attacker at (112,16,74). For the
approach start it at (112,16,49). In both cases add a UEL0105
spotter for army 1 at (104,16,82) on hold fire. All are on land.
Wait three ticks, set the attacker to return to normal fire
(state 2) and issue an attack on the target. Stop at beat 220.
Check actual movement and firing before classifying either case.
A weapon may start firing while the walker is still moving.

| Attacker | Close | Approach |
| --- | --- | --- |
| UEL0106 | twin | twinwalk |
| UAL0106 | light | lightwalk |
| URL0106 | pulse | pulsewalk |
| URL0107 | pair | pairwalk |
| XSL0101 | scout | scoutwalk |

For XSL0104 use the [anti-air control](2026-12-28-active-mounts.md)
with the XSL0104 at (112,16,80). Start UEA0107 at (120,24,94) in
air. Both start on hold fire. Omit the spotter. At the same tick
switch the attacker to state 2 and order the aircraft to (104,
surface height,94). Call this case sky. Use the same cap.

Require the ordinary and observed runs to agree on registration,
states and scheduled checks before using the observations. Replay
the unchanged recording with each provider. Check every ordered
entry on the declared interval including the first and last beat.
Keep each case separate. Require evidence of a positive read before
admitting a new input. Distinguish moving from stopped launches,
target acquisition from launch, and position from orientation.
Keep all misses, including ones that persist after a partial fix.

## Weapon controls

Specification reviewers checked the [T01 identities](../reference/fixtures/T01/pins.tsv)
of the original unit archive and the FAF 3840 units and Lua packages.
The [positive reads](../reference/fixtures/T06/access.tsv) and
[declarations](../inventory/attachments.jsonl) cover the six LOD0
models. The 28 December review resolves the active controls in
[walking-weapons.json](../inventory/walking-weapons.json). Use only
these constraints and the independent design. The table uses
slot, parent, selector, XYZ distance in parent axes in world units
and optional WXYZ. Divide each distance by the decimal scale and
round once to binary32. Round each rotation component once. The
default is identity. Apply the [linked frame convention](2026-12-27-attachment-frames.md).
Do not change the built-in controllers, queue or projectile logic.

| Unit | Aim slots in yaw, pitch, muzzle order | Outlets in order | Walk rate |
| --- | --- | --- | ---: |
| UEL0106 | 1 torso, 9/9/17 right, 10/10/18 left | 17 then 18 on alternate events | 5 |
| UAL0106 | 2/2/2 | 2 three times per event | 2 |
| URL0106 | 3/6/9 | 9 three times a tick apart | 10 |
| URL0107 | 5/10/12 | 12 then 13 on alternate events | 8 |
| XSL0101 | 4/4/8 | 8 | 1 |
| XSL0104 | 2 torso, 7/7/14 both sides | 14 then 13 on alternate events | 6 |

Right controls fire for UEL0106 and XSL0104. XSL0104 also uses
target 2 and a zero-damage slot at 2. Port 13 exists under 7.
The aim controller uses 14 even on a shot through 13. For
URL0107 the separate builder uses yaw 5 and pitch 12. None of
these guns needs a recoil slider. Nominal intervals are ten
ticks on UAL0106 and URL0106, five on XSL0104 and three on
the other three. Aim, vision, terrain, orders and target loss
can change these intervals.

Start the movement loop on leaving Stopped and release it on
entering Stopped. On acquisition UEL0106 excludes the torso
and its descendants from the current walk animator. Target loss
restores the branch. The FAF call omits the optional argument, so
the pinned engine applies the exclusion recursively.
XSL0101 checks concealment on stopping and firing and reveals
when starting to move. Keep transport sockets 13 on UEL0106,
8 on UAL0106 and 7 on XSL0101 independent of the firing controls.

## Rebuild

Use sim-46 as the base. Change only the LOD0 assemblies and the
affected walk and fold tracks. Use the existing LOD1 assemblies
and independent designs. Keep the project's existing stride, phase,
arm span and foot placement. Keep the existing count of slots.

* For UEL0106 assign the left leg 3, 8, 12 and right leg 2, 7, 11.
  Reserve 5 and 6 for the right and left shoulders under the torso.
  Let each shoulder carry the corresponding upper arm. Keep its
  lower arm and muzzle separate.
* For XSL0101 place the left leg on 2, 3, 6 and the right on 5,
  9, 10. This frees 1 for the turret support. Preserve the
  independent geometry of both legs. For XSL0104, use 1 for the
  same function and 13 for the previously missing second muzzle.
* Each leg starts on the root. Consecutive joints in a leg are
  parent and child. Leave the other leg allocations unchanged.
  Rebase unassigned direct children of the root to preserve
  their independent rest locations. Keep all other local leg
  relationships. Unnamed brackets keep their slot number in
  their generated name. Reject any occupied allocation, missing
  control, changed parent or unexpected joint count.
* Recompute the existing leg tracks from the revised offsets
  and slot names for the walk and fold. For UEL0106 and URL0107
  use the existing torso sway relative to the new resting torso.
  Keep the clip durations, sample counts and absolute local
  coordinate convention. Preserve all other clips, including
  the FAF-provided XSL0104 action. Do not introduce a new file
  for any unobserved action.

Check both independent encoders for every change. Test stationary
fire before testing an approach. Repeat the four ordinary replays
and the previous weapon recordings. A close shot alone cannot
establish the trajectory of a walking muzzle.

## Motion on approach

With just the mounts and the existing stride transferred to the
new pivots, all six stationary recordings agree. The moving shots
on UAL0106 and XSL0101 start on the expected beat and disagree
briefly. UEL0106 and URL0107 start one beat late. URL0106 starts
one beat early. Those three keep disagreeing after they stop.

The specification reviewers measured full-cycle distributions
on the same approved paths without aim. Omit the terminal sample.
Each entry gives the mean and half the span in owner XYZ world units.
For UEL0106 hold only the torso neutral for an isolated arm design
check. The actual targeting mask also excludes its descendants.

| Unit and release | Mean | Half span |
| --- | --- | --- |
| UEL0106 17 | .14621, .20597, .17755 | .00872, .02259, .02955 |
| UEL0106 18 | −.11583, .19738, .15649 | .00872, .02259, .02955 |
| UAL0106 2 | .00213, .31215, .15651 | .00677, .03426, .02953 |
| URL0106 9 | −.00011, .34628, .35841 | .03746, .00987, .00705 |
| URL0107 12 | .07950, .40197, .37810 | .03277, .01326, .00555 |
| URL0107 13 | −.05956, .40549, .38155 | .03296, .01652, .01252 |
| XSL0101 8 | −.11949, .43560, .27068 | .000002, .02240, .01253 |

Use these distributions to size an independent suspension for
the five walking weapons. They do not identify the original poses.
Use the [sim-46 rotation and sampling convention](2026-12-28-walk-supports.md#walking-controls).
Let s = sin(a), h = cos(2a), b = sin(2a). Keep all leg tracks.
Replace the old torso sway on UEL0106 and URL0107. Use the same
duration, sample count, scale and action names. Do not change
the fold tracks again. Use the whole cycle for every movement order.

* UAL0106 moves at 0. Add (.00147 + .00677s, .0233 + .03426h,
  .1146 + .02953b). Pitch 7.14 + 1.18h and yaw .44s.
* URL0106 moves at 0. Add (−.00011 + .0201s, −.00763 + .00987h,
  −.01 + .00705b). Yaw 2.85s. This uses part of the lateral
  stroke in the turn of the barrel.
* URL0107 adds (0, −.01223 + .00778h, .02555) at 0 and swings
  through yaw 1.77 + .19s, pitch .92 + .97h, roll .41 + 1.26s.
  Counter at 5 with yaw −.27 + 5.42s, pitch −8.87 + .32h,
  roll −1.66 − .22s. Hold the barrel relative to the torso.
* XSL0101 keeps 0 fixed. Add (0, .03895 + .01988h, .08177 + .01046b)
  to 1. Pitch 1 by 17.55 + 4.84b degrees. Steady the sight
  at 4 with pitch −14.72 − 5.64b, yaw .59 and roll −.27.
* On UEL0106 the two outlets share the same displacement with
  only the torso held neutral. Raise the right sight by 15.58 degrees and
  turn it left 4.54 degrees. Raise the left by 15.36 degrees
  and turn it right 3.73 degrees. Apply each change to the
  stationary elevation and yaw while preserving sight roll.
  Express the resulting rigid turn in shoulder coordinates.
  Rotate the shoulder-to-outlet vector by that turn. Split the
  remaining distance to the indicated mean between a common
  displacement and small opposite adjustments at the shoulders.
  Use the following rounded design in local axes.
  At 0 add (.004 + .00872s, .024 + .02259h, −.043 + .02955b).
  At 1 pitch 6.5 + 8.8s and yaw 3.2 + 3.1s. At 5 add
  (.0069, .0012, .005) with pitch −15.98, yaw 2.55 and roll .93.
  At 6 add (−.0069, −.0012, −.005) with pitch −15.79, yaw .69
  and roll −.15. The engine still controls targeting and masking.

### Motion and aim

Check the approach from attack to the first projectile with the
ordinary weapon controller. Once per tick at 7 through 218 read
whether weapon 1 has the intended target and can fire. Check the
main aim controller separately from the right and left arms where
present. Require agreement with ordinary playback on all states,
checks, views and ordered entries. Use no motion samples in the
design.

* UEL0106 acquires at 62. The main controller reports alignment
  at 63. Both arms and weapon report readiness at 65 on the
  reference and 66 on the initial candidate. With the entire
  torso branch excluded, the root can still affect alignment.
* URL0107 acquires at 58, loses the target at 59 and reacquires
  at 60. Its main controller and gun are ready at 61 on the
  reference and 62 on the candidate. The same one-tick loss on
  both sides rules out acquisition timing as the first difference.
  For a counter-swing design, oppose the advancing foot with the
  arm on the other side. In the independent leg cycle the left
  foot advances as s increases. Use −.27 − 5.42s for torso yaw
  so the left outlet retreats. Keep the amplitudes, limits and
  other controls unchanged. Compare on the same commands.

The mirrored yaw changed the initial slew but missed the same
ready beat. The first UEL0106 design also missed an invariant
root tilt. The full-cycle root translation for UEL0106 averages
(−.00021, .00765, −.02835) from rest and the half spans are
(.00872, .02259, .02955). Its pitch stays near −2.61 degrees.
Use a fixed −2.61 degree lean and move the root by
(−.00021 + .00872s, .00765 + .02259h, −.02835 + .02955b).
Offset the unmasked torso by (.0042, .016, −.013) and add
2.61 degrees of pitch there. This keeps the independent arm
swing close to its previous mean while retaining the body
tilt when the engine masks the shoulders. Check arm readiness
and the close shot independently.

The root correction restores readiness at tick 65 on UEL0106.
On URL0107, turning solely toward the loaded leg still missed the
first shot. Use one combined weight transfer model to test the two
effects together. Let c = cos(a). Left leg lift follows the positive
half of c while the left foot reaches by s. Lean toward the support
leg at the peak of the lift. Counter the reach of the other leg.
Sum these two normalized contributions to torso yaw and normalize
to one unit of amplitude. Set w = (c − s) / √2. Use yaw
1.77 + .19c at the root and −.27 + 5.42w at the torso. Use root
roll .41 − 1.26c and torso roll −1.66 + .22c. Keep both pitch
terms and root travel. Prefer the original swing if there is
no improvement. No part of the walk depends on recorded beats,
aim angles, orders or positions.

The combined contribution also missed the same firing beat.
Use the first URL0107 swing. Keep the corrected UEL0106 root
and the UAL0106, URL0106 and XSL0101 designs above. These
constraints leave motion between events approximate.
