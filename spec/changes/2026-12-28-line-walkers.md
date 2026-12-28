# Seven mobile gun platforms

## Scope

[T06](../reference/fixtures/T06/access.tsv) read all seven LOD0 models
and walks. Keep the FAF 3840 UEL0303 walk from `units.nx2`. Supply
the other six independently. Leave folds, disabled setup actions
and lower detail meshes alone. Count intervals before adding the
duplicate final key. The rates are the walking class inputs before
speed adjustment.

| Unit | Field | Intervals | Seconds | Rate | Movement markers in order |
| --- | --- | ---: | ---: | ---: | --- |
| UAL0303 | final2 | 120 | 4 | 10 | 0 |
| UEL0303 | final1 | 60 | 2 | 3.4 | 16, 14 |
| URL0303 | final3 | 32 | 3.2 | 6 | 16, 17 |
| XAL0305 | final2 | 120 | 4 | 9 | 0 |
| XEL0305 | final1 | 60 | 2 | 3 | 11, 10 |
| XSL0202 | final4 | 28 | 14/15 | 1.5 | 15, 16 |
| XSL0304 | final4 | 60 | 2 | 2.8 | 10, 8, 11, 7 |

The isolated specification review checked [96 rest controls](../inventory/line-mounts.json)
against the [T01 inputs](../reference/fixtures/T01/access.tsv) and 32 named
[attachment pairs](../inventory/attachment-reference.tsv). Each
row gives slot, parent, case-sensitive selector, local XYZ in world
units and WXYZ. Divide each distance by the decimal unit scale and
round once to binary32. Round rotations directly. Preserve the
negative zero on the Y component at XEL0305 slot 1. These controls
describe the rest pose. Use only whole-action statistics for
motion. Exclude source geometry, original keys and phase samples.

## Weapons

Keep FAF in charge of aiming, fire, effects, recoil and playback.
Provide all intermediate parents of each turntable, rack and exit.
The three aim columns below give yaw, pitch and aim point.

| Unit | Weapon | Yaw | Pitch | Aim | Rack | Exit | Range |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| UAL0303 | Front | 1 | 6 | 17 | 6 | 17 | 0–27 |
| UEL0303 | Right | 19 | 19 | 26 | 21 | 26 | 0–24 |
| UEL0303 | Left | 18 | 18 | 25 | 20 | 25 | 0–24 |
| URL0303 | Left | 1 | 15 | 23 | 15 | 23 | 0–20 |
| URL0303 | Right | 14 | 14 | 22 | 14 | 22 | 0–24 |
| URL0303 | Redirect | 6 | 19 | 19 | 19 | 19 | 4–14 |
| XAL0305 | Main | 2 | 7 | 17 | 7 | 17 | 0–65 |
| XEL0305 | Plasma | 4 | 7 | 13 | 7 | 13 | 0–34 |
| XSL0202 | Right | 6 | 6 | 14 | 6 | 14 | 0–26 |
| XSL0202 | Left | 5 | 5 | 13 | 5 | 13 | 0–26 |
| XSL0304 | Main | 4 | 9 | 13 | 9 | 13 | 25–90 |

UEL0303 and XSL0202 aim first with the right arm and alternate
racks. The dual controller uses torso 3 or 2 for yaw and each
arm for a further 15 degrees either way. This branch creates
no rack slaves. UEL0303 masks Torso on the active walk when a
target is acquired. Its two exit markers sit beyond the 22 walk
bindings. Keep the four piston branches on their own joints.
URL0303 adds yaw on 1 at precedence 9 for its right gun. Its
third controller can intercept missiles. Avoid inferring an
aircraft attack rule from an interception selector.

## Independent motion

Use two opposed steps per cycle. Place hips from the moving
body. Solve the leg links to an independent foot path, keeping
each link length. Keep shoes level when their joints allow it.
Use independent hip, knee and sole slots 2/4/7 and 3/5/8 on
UAL0303 and 3/4/8 and 5/6/9 on XAL0305. Retain generic names
there. Give the four XSL0304 supports alternating diagonal pairs.
Keep each barrel and sight joined to its own mount through the
cycle. Do not translate the entire unit along the walk.

* UAL0303 moves mainly at root 0. Whole-cycle mean displacement
  is about (0, .018, −.001) with half ranges (0, .009, .024).
  Pitch changes average .6 degrees at root and .3 at 6.
* URL0303 moves at 0 with mean (−.001, .041, .037) and half ranges
  (.088, .05, .095). Keep the near-constant local offsets of
  shoulders, elbows and barrels. Leave turret 6, barrel 11 and
  all exits free of direct walk tracks. Foot heights at 16 and 17
  span about .09 to .376.
* XAL0305 has a moving torso on 1 with mean (.001, .025, .053),
  half ranges (0, .047, .043) and mean pitch −1.5 degrees. Allow
  vertical play of .009 on its turret.
* XEL0305 has a quarter turn at the torso. Its roughly 10 degree
  local yaw swing is opposed by the turret. Keep lateral muzzle
  travel under .01 on either side of center. Markers 10 and 11
  span about .20 to .47 vertically.
* XSL0202 pitches torso 2 about −18.4 degrees and arms 5 and 6
  about +17.8 degrees on average. Keep left muzzle 13 at positive
  X and right 14 negative. Only this unit watches foot contacts.
  Use the branches 1/3/8/10/15 and 1/4/9/11/16. Preserve the
  unexpected `Left_Leg_B04` name at 9. Both markers must cross .1
  in owner space. The plant requests use foot, knee, hip triples
  15/10/3 and 16/11/4 and straight legs with no extra fall.
* XSL0304 carries a yawing and pitching torso over four legs.
  Vertical walk displacement has a half range near .035. The
  barrel has a local pitch change averaging +2.3 degrees. Keep
  packing and walking on independent clocks.

## XSL0304 deployment

The reference reader opened [attack01](../reference/fixtures/T162/animation-timing.tsv)
once in each of eight executions of `forge` and `forgewalk`.
T06 missed this load. The 13 named controls in the rest table
also apply during deployment. Leave slot 12 alone. No package
overrides the action.

Use one second at 30 intervals and no loop. FAF creates its own
animator at precedence 0 and requests .44 on unpack and −.44 on
pack. Unpacking locks movement, disables aim and suspends fire
until completion. The ready state enables aim at precedence 10.
Recoil on 9 uses precedence 11. The high arc gun charges for .25
seconds before the shot. It can stay deployed across volleys.
Target loss or requested motion can initiate packing.

Design an independent smooth lowering and bracing motion. The
mean local torso shift is about (0, −.22, .13) with total spans
under .18 vertically and .06 longitudinally. Mean pitch is about
−13 degrees. Children 2 to 6 share an approximately constant
(0, .07, −.13) shift, including the turret. Mean muzzle position
before aim is about (0, .63, .37). These statistics leave both
the timing of the movement and the firing pose uncertain.

## Replay test

Reuse the [T113 attack setup](2026-12-28-walking-weapons.md#two-approaches)
through beat 220. Change only the attacker, its start and the
script for the aircraft control. For each row append `walk` to
the case name for the second start. Coordinates give X and Z
on land at height 16.

| Case | Unit | Close | Approach |
| --- | --- | --- | --- |
| jade | XSL0202 | 112,74 | 112,32 |
| forge | XSL0304 | 112,38 | 20,82 |
| thorn | UAL0303 | 112,74 | 112,32 |
| track | UEL0303 | 112,74 | 112,32 |
| nova | URL0303 | 112,74 | 112,32 |
| peak | XAL0305 | 112,74 | 112,10 |
| glow | XEL0305 | 112,74 | 112,32 |

For `novaair` use the [XSL0401 aircraft case](2026-12-28-heavy-walkers.md#decision-and-test)
with URL0303 instead. The target moves toward the surface. Two
reference observations counted five bolter and three disintegrator
projectiles each. Neither recorded the target layer at launch.

Compare the candidate and sim-49 against identical admitted inputs
on every state, ordered entry, view and scheduled check. Check
consumption separately. A matching check alone misses differences
in `thorn` and `novaair`. Reject a renamed exit, a broken parent
chain, a missing read, a nonclosing walk or a change to an earlier
edition. Retain exact short replay results and rerun T03, T07 and
the T04 matrix.

## Firing delay under elevation

The first independent deployment lowers the torso while its pitch
runs from −4 to −22 degrees. Both XSL0304 tests fire six beats
early. The pinned scfa-re aim controller transforms the requested
direction into the watched joint's coordinates before limiting
pitch slew. At 20 degrees per second the six-beat gap corresponds
to 12 degrees of travel.

Use an independent bracing dip. Keep a mean of −13 degrees and
reduce the elevation built into the firing stance by 12 degrees.
For normalized time `t` use `s = t² (3 − 2t)`. Apply pitch
`−4 − 6s − 6(1 − cos(2πt))` in degrees. Preserve the lowering
distance, parentage, weapon rules and clock. Check both ranges
against the original admissions. Compare shots and follow-up
events separately. A matching launch time cannot establish a
matching trajectory. This correction uses firing intervals and
whole-action bounds. Neither supplies a reference pose.

## Model coordinates

Build these seven sets of parts in world distances at rest. Use
three equal mesh extents, each the reciprocal of the unit scale,
to convert to model coordinates. This keeps cross sections circular
on tall units. Use the restored joints for skinning. The envelope
used to pick a rig and the unit's simulation bounds are unchanged.

## Barrel stabilization

An independent first walk moves the UAL0303 muzzle .022 vertically
and .042 longitudinally on either side of center. Whole-cycle
half ranges on the reference are about .007 and .008. Give the
barrel an opposing nod. As the root rises and pitches down, draw
it back. This counters the forward displacement from the height
of the pivot and the downward displacement from the barrel length.
Use the same twice-per-cycle weight shift for all three movements
and leave the two feet in opposition.

On XEL0305, cancel only yaw with the turret. A fixed absolute
bearing cancels the mean torso pitch too, raising the mean exit
height to 1.267. Target about 1.213 with a vertical half range
of .064. Keep the independent foot solve. Use the same comparisons
on both attack distances to check timing and any loss of prior
matches.

## Suspension and aim tolerance

The first stabilization gives the right displacement scale, but
its combined body and barrel nod spans only 1.17 degrees. Whole
walks have two pronounced heaves and two nods on the body and
barrel, four smaller heaves at the exit, and a combined barrel
pitch from about −.06 to +1.96 degrees, averaging +.92. The
weapon can acquire while moving. Its firing tolerance is two
degrees and it has no unpack delay, charge or walk mask. The
ordinary walk animator ends on entering Stopped.

Keep the two opposed steps. Use a delayed barrel correction
with a component in quadrature to the heave. Choose amplitudes
to retain the body and relative barrel ranges while the combined
nod reaches about one degree on either side of its mean. Add
a smaller twice-frequency settling motion to the suspension.
Check the aggregate pitch and displacement, firing intervals
and both complete recordings. Use no sample at a specified
game tick or action phase.

## Fall continuity

The seven new roots change the start of existing independent
fall actions. T02 reads six falls on UAL0303, UEL0303 and URL0303
and two on XSL0202. The [presence inventory](../reference/animation-presence.tsv)
also checks ten existing fall paths. Keep the distinction between
a load and a presence check. Add no fall files. Compare all 18
against the [previous builds](../reproduction/sim-49.md). At the
first key the three large root changes would shift whole bodies
by .8932, .6727 and .735 world units respectively. XEL0305 would
lose its quarter turn.

Use the [origin check](2026-12-28-walker-origins.md) for these
existing actions. Keep their previous world-axis displacements
and turns, timing, single binding and spelling. For each original
independent displacement `d` and rotation `r` about the fall
axis, write `root.local + d` and `r × root.rotation` with
the WXYZ quaternion product. Multiply on the left so that
the quarter turn at the XEL0305 root cannot turn the old roll
into a yaw. Fail on a changed clock, wrong selector, extra track
or initial offset. The first stored pose must match the linked
root in every component. Confirm that earlier editions keep their
own encodings. Check T03 and T07 separately for replay impact.
