# Stabilize factory points and bind weapon pivots to their actual consumers

Use [sim-37](../reproduction/sim-37.md) for the comparison. These are
functional requirements for independent controls. The
[screened measurements](../inventory/attachment-constraints.json)
cover five actors in the first three [T114 recordings](../reference/fixtures/T114/method.md).
Keep the existing scfa-re and FAF 3840 versions, scripts, visual designs,
map files, build rules, orders and camera unchanged.

## Sources and limits

Separate specification reviewers on 27 December 2026 verified the
[T01 identities](../reference/fixtures/T01/pins.tsv) and
[T06 model selection](../reference/fixtures/T06/access.tsv). They
checked only the required interfaces in the selected models, mounted
FAF definitions and associated actions. The three generated models
have no overriding FAF model at these paths. The two factory models
come from the retained FAF package. Keep them intact. Use the
[selector inventory](../inventory/attachments.md) and the
[per-object evidence](../reference/fixtures/T76/identity.md).
The measurements below specify gameplay attachments. Keep all shape,
surface, texture and movement design independent. No new source
archive, animation samples, asset or original installation enters
the implementation inputs.

Use XYZ local to the indicated parent, positive Y up, positive Z
forward. Use WXYZ for rotations. Round each declared local vector
and quaternion component to IEEE binary32 after the conversions
below. Keep small signed components and norm residuals. Use the
normal engine scale once. Do not adjust a value based on a map,
heading, tick, digest or replay.

## XES0307

Use the existing independently drawn ship, its 19 level-zero slots
and the following interfaces. All distances in this section are
model units. FAF scale is 0.085. Let `e = 2⁻²²`. Slot 0 is offset
only in X by `hullX`. Its orientation is `(1−e/4,e/4,0,0)`.
Yaw pivots are direct hull children, pitch is relative to yaw and
each outlet is relative to its own pitch control. Use the first
outlet plus signed separation to get the second, rounding the first
before addition. The rules supply dynamic yaw, pitch, targeting,
cooldowns and damage.

| Inputs | Yaw | Pitch | Aim | Fire |
| --- | ---: | ---: | ---: | --- |
| fore | 1 | 4 | 14 | 14, 15 |
| aft | 3 | 6 | 17 | 17, 18 |
| phalanx | 2 | 5 | 5 | 16 |

* Fore yaw is upright. Pitch rest is `(1,e,−e+e²,−e²+e³)`.
  Both outlets have `(1,−e,e,−e²)`.
* Rear yaw faces aft with `(6.11217891e−14,1.94707184e−7,−1,3.13916473e−7)`.
  Pitch rest is `(1,e,−2.04402603e−16,−1.97646664e−22)`.
  Both outlet orientations have unit W and only Z nonzero in the
  vector part at `−7.91278985e−23`.
* All three Phalanx orientations are identity. Use
  `Front_Turret01_Muzzle01` at 16. The unsuffixed
  `Front_Turret01_Barrel` spin name was absent. Leave it absent.
* Ports are hull children. Use the two X values in each row in order.
  The first row supplies 10 and 8. The second supplies 9 and 7.
  Positive X faces right, `(0.707106709,0,0.707106829,0)`. Negative
  X faces left, `(0.707106888,−5.76011665e−8,−0.70710665,5.76011665e−8)`.
  Set `Projectile01` to 10, `Projectile02` to 9, `Projectile03` to 7
  and `Projectile04` to 8. Expect the main torpedo list 10, 8, 9, 7,
  the defensive list 10, 8 and rack 10 in both cases. Never send
  a shot to one of the old beam supports.

Reproduce all four [T83](../reference/fixtures/T83/flight-observations.tsv)
placements on ticks 8, 43 and 50. For this offline check compose
pitch rest times the S31 fixed tick-8 first beam direction in Hamilton
order before descending the chain. Follow [T82](../reference/fixtures/T82/frame.mjs)
for binary32 operations and only normalize the final orientation.
All 48 signed poses must match. Keep the disabled startup conditions
at tick 5. The first and second front object IDs are 1342177281 and
1342177282. The next two belong to the aft pair.

## Moving weapons

* UAL0401 on final2 has a beam on Head 5, separate from the aim point
  Head_Muzzle 18. Use `lift, torso, head, aim` down 0 → 2 → 5 → 18.
  Multiply each world displacement by 10 before rounding. Convert
  each X pitch to radians. Use its half-angle cosine and sine on W and
  X respectively, multiplied by the listed norm. Y and Z are zero.
  Leave pitch and yaw control on 5. At identity before aim, head
  height is approximately 6.686583 world units and the net pitch is
  about 5.000036 degrees. The aim point is nearly level. Preserve the
  [T84](../reference/fixtures/T84/head-findings.md) movement schedule.
* URL0402 on final3 uses `lift, support, center, fire` down
  0 → 1 → 10 → 35. The intermediate `Center_Turret_B01` also serves
  a FAF death effect. MainGun controls both axes on 10. Keep the
  side turrets under 0. Divide the world displacements by binary32
  0.0725 before rounding. For each rotation convert the microradian
  vector to radians. Its length gives the angle and its direction
  gives the unit axis. Multiply all four half-angle quaternion
  components by one plus the listed norm correction.
* Keep both authored walks for this comparison. Static inputs cannot
  establish the moving trajectories. Leave URL0001 unchanged. Its
  remaining discrepancy appears only during locomotion.

## Factory activation

Preserve the paths and order of the three [T87 inputs](../reference/fixtures/T87/README.md)
D, E and F. Keep each frame count and exact binary32 duration. Preserve
the existing controller priorities, build slider and opening actions.
The factory point follows root 0 directly on both actors. Never drive
it with a new channel.

Each `held` value is a constant functional anchor over the whole
action, given in model XYZ and WXYZ. Repeat at every frame in listed
order. These controls must keep their small offsets throughout.
Animate only the named leaf afterward. For an independent panel
motion, hold its pivot fixed at the supplied position and compose
its rest rotation with a local X rotation of `a × (3t²−2t³)` radians,
where `t = i/(frames−1)` with i starting at 0. Use binary64 for
the calculation before rounding the result. No supplied animation
curve is used.

| Action | Frames | Held anchors | Independent leaf | a |
| --- | ---: | --- | --- | ---: |
| UEL0401 activation D | 432 | land slots 0, 1, 11, 39, 76 | cover, Bay_Cover 38 | 0.28 |
| UES0401 opening E | 91 | sea root 0 | front, B01 1 | 0.16 |
| UES0401 opening F | 93 | sea root 0 | rear, Back_Panel 9 | −0.16 |

Slot 76 descends through Ramp 39 under Bay_Lower 11 under Rear_Core
1. Its slider remains in charge of build-height and rolloff changes.
Keep the separate existing sea opening and depth control. No change
to attached units, their ownership or their scripts is allowed.

## Verify the correction

Use the independent model drawing and its neutral bind matrices.
Compose parent rotation times local rotation and apply the normalized
parent rotation to the local displacement before adding the parent
position. Recompute inverse binds from these neutral frames. Preserve
the existing half turn of the ship's own aft drawing. Permit a
weighted rotation only with the complete reviewed parent chain.
Keep old guards for all other models and editions.

Run the smallest covering T114 cases first. Compare fields 1, 2 and
3 with fixed control 4. Require no lost live matches. Check cases that
reach the target values for identical state and computed check streams.
Reject any unrelated changes. Use the existing active water comparison
on the ship, checking actual fire, hit count, damage, controller
direction and unresolved selectors. A previously missing lookup may
reveal a new firing action. Check its actor, slot, and effect
separately before counting it. Do not treat a successful lookup alone
as a firing test. Keep a result only if the required behavior improves.
