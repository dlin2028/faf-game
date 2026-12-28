# URL0107 pitch cadence

Use the independent walk of the [paired weapon](2026-12-28-walking-weapons.md)
with the same scale, joint paths, 21 frames in two seconds and
six leg tracks. Builder and weapon use the same torso. The
weapon aims in yaw at 5 and pitch at 10. Its alternating
release points 12 and 13 are rigid children of 10.

## Aggregate measurements

On 28 December a specification reviewer checked the winning
FAF 3840 declaration against the model and A001 action.
Use model axes, scale .1475 and local YXZ Euler angles in degrees.
Omit the repeated end. Compare the arithmetic mean and half the
difference between extrema. These means differ from the midpoint
of the extrema used for the earlier walk.

| Parent-relative joint | Mean yaw, pitch, roll | Half range |
| --- | --- | --- |
| Root 0 | 1.63930, .65244, .09146 | .19153, .97543, 1.26167 |
| Torso 5 | .01794, −8.79105, −1.58686 | 5.41471, .32121, .22030 |
| Barrel 10 | 0, 0, 0 | 0, 0, 0 |

Across a full loop each angular channel on 0 and 5 crosses its
mean upwards once. Vertical translation on 0 crosses twice.
The two pitch terms tend to move together with root roll.
Travel of 5 and 10 in parent axes has half range below .00000004
world units. Keep the static offsets. Do not add a barrel track.

## Trial

First isolate frequency. Let a run from 0 to 2π and let
s = sin(a). Use s for both pitch terms as for root roll.
Leave vertical translation on cos(2a) and leave all angles
and leg tracks otherwise unchanged. Compare a separate design
using the measured means and half ranges rounded to hundredths
of a degree with the same timing. Close both loops at 0.

Keep the stationary recording exact and the previous successful
checks on approach. Compare firing, damage and count of differing
states and entries in both of the paired recordings. Use identical
controls on the other recordings and keep their full matches.
Use whole-cycle measurements and event outcomes only. No walker
may condition its output on the recording, order, target or beat.

## Diagonal support

Both pitch-only and corrected-center trials retain the moving
failure. The moving mount turns at up to 10 degrees per beat
with a 2 degree tolerance. Pitch is already close on the missed
shot. Test the effect of support transfer on yaw.

The sim-60 rig has two legs. The four supports in the reviewed
declaration use hip/knee pairs 1/6 and 2/7 at the front, 3/8 and
4/9 at the rear. In each pair of legs the first is on positive X.
Each hip depends directly on the root. No footfall or planting
calls apply. Over a whole cycle the body leans toward the lower
rear leg, the torso tends to face away from it, and root height
increases with absolute turn. Height is only an indicator of
support. It cannot establish ground contact.

Use the diagonal alternation of the independent light walker.
Index the pairs in slot order. Lift the first and fourth together,
then the middle two. For a single stride over two seconds, use
the positive part of cos(a) squared for the first diagonal and
the negative part squared for the other. Rock the load toward
the rear support. At maximum lift raise the root. Pitch in the
same sense as roll. Let r = −cos(a) combine root roll and torso
yaw. Keep the old small yaw and roll offsets at root and torso
respectively as a counter to forward travel, on sin(a). Retain
the arithmetic means and the measured amplitudes. Isolate the
upper drive first. Require a reduction in differing shot states
without losing stationary shots before changing the leg mechanism.

## Isolate turning

Hold the new angular averages, vertical drive, amplitude and
stride. Compare the diagonal support against a second drive
using only the new torso yaw term in the centered trial.
In a third drive restore the old torso yaw term only, holding
the rest of the diagonal drive. Use the same two recordings.
Preserve the stationary case and compare the first advancing
shot with and without a readiness observer. Keep the three
checks, any recovered states, and all matching ordered entries.

## Four independent supports

For sim-61 change only the URL0107 level-zero model, A001 and
AFold01 actions. Keep all older editions and names. Keep the
two root-only death actions. They do not articulate the legs.
Leave the secondary model as a simplified two-leg representation.
No claim is made about visual continuity when switching detail.

Keep slots 0, 5, 10, 11, 12 and 13 exactly as previously
specified. Keep the existing Lug names on the remaining slots.
The walk does not require a footfall selector. The positive X
legs are on the left, the front end has positive Z. For each
leg let X and Z be the respective signs. Use identity local
rotations. Hip and knee rest positions and the tip of the leg
are independent design points in world units in model axes.

| Joint | Parent | X | Y | Z |
| --- | --- | ---: | ---: | ---: |
| Hip | Root | .115X | .216 | .135Z |
| Knee | Hip | .324X | .270 | .291Z |
| Foot point | Fixed in knee axes | .350X | .014 | .236Z |

Build an open frame with two beams, an elevated turntable,
an independent housing at 5 and two parallel tubes ending
at the existing outlets. Keep the rear socket clear. Use the
[light walker](2026-12-28-light-walkers.md) leg and joint solver
with radius .024. At steady speed use 3.7 world units a second,
two seconds at rate 8 for one full stride. Take one step per
leg per cycle. Use the existing forward travel curve, distance
.925, and a .09 vertical lift times the diagonal weight. The
second diagonal trails by π. Guide the knee from rest toward
the advancing foot by .04 sin of the leg angle in Z and half
of the current lift in Y. Solve in model space after root
motion so that support feet stay near the ground.

Apply the centered diagonal drive in local axes in yaw, pitch
and roll order. Use these expressions in degrees with
c = cos(a), s = sin(a), r = −c and h = cos(2a).

| Slot | Yaw | Pitch | Roll |
| --- | --- | --- | --- |
| 0 | 1.64 + .19s | .65 + .98r | .09 + 1.26r |
| 5 | .02 + 5.41r | −8.79 + .32r | −1.59 − .22s |

Only the root translates. Add (0, −.01223 + .00778h, .02555).
Keep ten tracks, ordered by slot. Close the loop exactly.
For the 51-frame fold retain the [passenger](2026-12-28-passengers.md)
root correction and fixed socket. Fold the four legs using
the light walker end and side turns over smoothstep. Keep
the root and socket stable at the ends of the transition.
Do not animate the arm or firing controls during transport.

Reject invalid parents, mismatched times, duplicate controls
and unreachable poses. Check the encoded leg lengths and foot
positions. Check clearance between keys as well as at keys.
Test the two shots, the existing UEA0107 pickup, ordinary
recordings and both long recordings. Preserve earlier matches.
