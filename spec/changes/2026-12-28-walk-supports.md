# Moving gameplay attachments

The sim-45 T06 comparison used the three [creation cases](../reference/fixtures/T06/build-inputs.mjs).
Observe the four actors once per script tick, from 9 through 60,
immediately after the move loop. Read the body position and
orientation, walk animator time, rate and duration if present, and
world position of the indicated slot. Repeat without observation.
Compare the complete state and scheduled check streams of both runs
and repeat [T114](../reference/fixtures/T114/method.md) separately.

## What moves

The 28 December specification review used the T01 providers and the
pinned engine. On sim-45 all 208 clock and body readings matched.
So did every inactive point. All 173 active points differed.
Below are the observed means of active displacement from rest in
owner axes, in world units. Use the live inactive muzzle for URL0402.
For the other three use the generated joint chain at rest. Peak is
the largest distance from sim-45 to the reference during the walk.

| Actor | Slot | Walking | Inactive | Right | Up | Forward | Peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UAL0401 | 5 | 41 | 11 | −0.0515 | −0.3638 | 0.6194 | 4.047093 |
| URL0001 | 7 | 46 | 6 | 0.0109 | −0.3849 | 0.1398 | 0.453576 |
| UEL0301 | 19 | 39 | 13 | 0.0393 | −0.0501 | 0.4236 | 0.487812 |
| URL0402 | 35 | 47 | 5 | 0.0246 | 0.0058 | 0.0374 | 0.095627 |

Use these observations to check the direction, size and range of
movement. Keep the generated leg design, actor slots, rest positions,
weapons, movement physics, duration, frame count and native playback
clock. Do not import reference keys, phase tables or traces.
The following is an independent walk design. It aims to reduce position
error. Only an exact comparison can establish matching simulation.

## Walking controls

Read local XYZ and WXYZ from the [linked frames](2026-12-27-attachment-frames.md).
Replace the old torso action on the three bipeds and retain each leg
track in its original order. The six-legged unit retains all 18 leg
tracks. Add the new upper controls in parent order. Reject conflicting
names, misplaced joints, unexpected timings and missing legs.
Use the existing version 5 encoder. Keep the first and last samples
of each new control identical. Between them take t as the frame index
over the number of intervals and a = 2πt. Express offsets in world
units along the parent axes and divide by the actor scale. Add to
the current neutral position, including for the root. Postmultiply
the neutral quaternion by the prescribed yaw, pitch and roll in that
order using degrees. Evaluate in binary64 and round at encoding.
A positive pitch brings the top forward. Preserve the engine's
interpolation, reversal, aim, building and stopped behavior.

### UAL0401

The previously authored torso action uses a height of 37.1 model units.
Its new rest height is about 2.71. The head is 5 under torso 2.
The separate aim control at 18 follows the head. The reference root
shifts forward by approximately 0.593 world units and makes two
unequal dips per sway. The torso counters part of the root rotation.
An isolated test holding either adjacent whole frame missed every
walking point. Do not freeze the head or merely change the height.

Use a 0.1 scale and 101 frames in binary32(10/3) seconds. Set
s = cos(a + π/4), u = sin(a + π/4), h = cos(2a − π/4).
Shift root 0 by (−0.028 + 0.25s, −0.33 − 0.19h − 0.016s, 0.593).
Give it yaw 4u, pitch 1 + 3h and roll −3s. Give torso 2 yaw −3u,
pitch −2h and roll 2s. Let the head steady the sight with pitch −h.

### URL0001

The turret already mounts directly on the torso in sim-45.
The attachment shortens by about 0.06 world units in the moving
stance. The torso and turret lean forward together by 18 to 26
degrees relative to the owner. The root height repeats each half
cycle. Changes to the root and torso also reach the builder through
slots 6, 14 and 21. Test both [longer replays](../reproduction/sim-42.md#longer-runs-and-regressions).

Use a 0.16 scale and 21 frames in two seconds. Set s = cos(a − π/4),
u = sin(a − π/4), h = cos(2a + π/4). Shift root 0 by
(−0.046s, −0.272 − 0.043h, 0.03 − 0.022h).
Give it yaw 7u, pitch 1.8 + 3.5h and roll 3.5s.
Shift torso 2 by (0, −0.00485, 0.00887) and give it yaw −5u,
pitch 20.4 + 0.5h and roll −1.5s. While walking, hold the turret
relative to the torso at an offset from rest of
(0.0005, −0.0589, −0.013) and preserve its local orientation.

### UEL0301

Use scale 0.17 and 31 frames in three seconds. Keep the engineering
point at 19 passive under torso 3 and the transport point at 18
under the root. The root carries most of the forward displacement.
It crosses from side to side once per cycle and dips twice. Keep the root level. Use s = sin(a), u = cos(a),
h = cos(2a). Move the root by (0.044 + 0.036s, −0.048 − 0.023h,
0.322 + 0.032h). Give the torso yaw
5u and pitch 2.65 + 2.9h. Keep its local pivot. Testing root pitch separately
left seven new differences on the child ZXA0003 after docking.
Combining the full translation and lean at the torso affected both
the pod and child. A level moving root and an independently leaning
torso preserved the previously matching post-walk states.

### URL0402

Use scale 0.0725 and 135 frames in binary32(134/30) seconds. Use the
a001 walk. The three pairs of legs accompany a single broad sway
and three smaller fore and aft strokes. The upper support 1 has a
small constant offset from neutral in rotation. Turret 10 and outlet
35 stay close to their local rest transforms. Keep the latter two
under their existing controller. The measured tilt differs across
the wrap by about 0.032 degrees. Close the independent cycle exactly.

Use s = sin(a), h = cos(3a). Shift root 0 by (0.012 + 0.020s,
0.017 + 0.006s, 0.041 − 0.045h). Use pitch 0.32 − 0.22s − 0.16h
and roll −0.19 − 0.5s + 0.18cos(2a). Give 1 yaw 0.0148, pitch
−0.0001 and roll 0.0191. Check both playback directions.

## Straight acceleration trials

For a second design check the **population mean** of the active
beam point relative to the owner under normal straight acceleration.
Use world axes with identity heading and no aim or foot adjustment.
This statistic constrains the size and direction of the first
weight transfer. It does not identify a unique launch pose. The
effective velocity comes from two separately rounded map positions.
Turns, altered acceleration and subsequent controller adjustments
have different behavior.

| Actor and direction | X | Y | Z | Largest variation |
| --- | ---: | ---: | ---: | ---: |
| URL0001 forward | −0.043867539 | 1.31992451 | 0.181548174 | 0.000005461 |
| UAL0401 forward | 0.164076476 | 6.208664808 | 0.662677116 | 0.000213701 |
| URL0402 reverse | 0.061151427 | 3.596548722 | 4.000905015 | 0.000202017 |

The 28 December reviewers measured these distributions independently
of the replay tests. For URL0001 use 4,096 evenly spaced midpoints
in [1, S−1] on each S = 256, 512 and 1,024 and both travel signs
at nominal 0.017 units per tick. Average body-axis offsets before
adding origin. For the other two use S = 256, 512, 1,024, 2,048
and 4,096. For integers i = 1 through 16,384 let r(k) be the
fractional part of i√k. Use positions (16+(S−32)r(2), 64r(3),
16+(S−32)r(5)). Subtract owner position after world evaluation.
Round coordinates, the initial signed displacement
MaxAcceleration × 0.01, their sum and the difference in binary32.
Use the normal movement clock. URL0402 straight reverse is a
conditional check. A regular order behind the unit can turn it.

For the isolated reverse condition start the six-legged support
at the right of its sway with s = cos(a) and subtract the double
frequency term in its roll. Keep all legs and replace no mount. Constrain the authored cycle by
adjusting the root's lateral sway and vertical suspension, and the
fore-aft stroke for URL0001 and URL0402. Preserve UAL0401's constant
forward shift and use torso pitch for the longitudinal correction.
Weight these changes with cos(a) for lateral displacement, cos(2a)
for biped suspension, lean and longitudinal displacement, and
cos(3a) for the other two offsets on the six-legged unit. These
changes have zero mean across a cycle. Preserve full angular timing.
Use the encoded binary32 transforms for the mean comparison.
Minimize residual distance from the measured means without using
any replay sample as design input. Retain a correction only if it
also reduces errors or restores live records and loses no matching
states or checks.

| Cycle | Sway change | Height change | Pitch or stroke change |
| --- | ---: | ---: | ---: |
| UAL0401 | −0.0144217524 | +0.0048505402 | −0.910129998° torso pitch |
| URL0001 | +0.0022428216 | −0.004480252 | +0.0098622973 forward |
| URL0402 | −0.0052826742 | −0.0026876376 | +0.0035487646 forward |

Starting at zero correction, subtract the calculated mean from
the measured one. Add the residual to the three coefficients.
For UAL0401 convert the longitudinal residual into degrees using
a 2.01551-unit lever. Evaluate nine iterations including the initial
point. Select the smallest residual norm. Combine like terms before
encoding. The values above fix the independent design.

The second design improved both distance measures only on URL0402.
Apply its revised phase and corrections on URL0402 only. Retain the
earlier independent choices for the other three. The launch mean
changed on the two bipeds but neither gained an exact live record.
Their peak errors increased. These launch statistics do not specify
the complete motion.

## Acceptance

Check the unchanged body and clock, all inactive readings, maximum
and root mean square walking errors and the unobserved run. Require
improvement on all four active distances and no loss of previously
matching live records on T114. Report the 60,092-entry count and
the longer replays even if the distance improves. Repeat the
[combat checks](../reproduction/sim-45.md#combat-recordings)
and check commander aiming and construction.
