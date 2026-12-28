# XRL0403 diagonal support

Use the [four-contact rig](2026-12-28-cybran-walkers.md) and its
retained FAF model. Only the walk can change. Keep the leg
lengths, slots, clock, attached sound rules, land solver,
weapons and existing support notifications.

## Movement over the full cycle

A specification reviewer measured the complete action on
28 December 2026. Use normalized rotations and binary32 scale
.057. Omit the duplicate at the end. Exclude aim and planting.
The measurements cover the whole stride and contain no timing
data for any particular pose.

| Root quantity | Population deviation | Rising mean crossings | Crests |
| --- | ---: | ---: | ---: |
| X | .113302 | 1 | 1 |
| Y | .0699735 | 2 | 4 |
| Z | .0372564 | 2 | 2 |
| Yaw | .0147635 | 3 | 3 |
| Pitch | 1.08573 | 2 | 2 |
| Roll | .802664 | 1 | 1 |

Use world units and degrees. Two of the four height crests
are small. The sideways shift strongly opposes roll and weakly
opposes yaw. Height strongly opposes pitch and moderately
opposes forward motion. Pitch and forward displacement move
together.

Lateral displacement follows the forward reach of the left
front foot relative to its partner. The opposite holds at the
rear. Its magnitude increases with the absolute separation
of the two feet on each axle. It has no reliable relation
to lift. Body height increases with the average lift across
the four feet. It has no reliable relation to separation.

Measure the speed of each control in the local XZ plane from
the distance between neighboring origins, including wraparound,
per second of the unscaled action. The population deviations
are .0652822 for 16, .0652767 for 20 and .0525537 for 42.

## Independent drive

Keep the existing vertical cycles and alternate diagonals.
Advance the rear foot in step with the opposite front foot.
Translate the load toward the leading front foot and roll
outward. Use the existing front stroke to drive the upper
assembly, including its lateral turn. Keep the rear foot high
for the longer return. Limit overextension at the hip. Check
the resulting foot and gun envelopes, the contact counts and
the changing list of children in the moving attack. Preserve the
three passing attacks. Compare all 221 states, five checks and
the ordered live entries. Do not derive a phase from a replay
or encode contact or shot times.

### Track width

Drawing a front leg inward only at its forward limit caused an
overreach on the loaded foot at the rearward limit. The excess
was up to .122 world units in width alone. Draw the foot inward
at both ends of its stride instead. With fore-and-aft stroke v
in [−1, 1], add .208(1 − 2v²) to the absolute lateral position.
This keeps its mean track and admits the previous limit on
fore-and-aft travel. Preserve the hip and knee spans throughout.

## Approval

Use the common axle motion and the corrected track width.
The normalized forward stroke for a leg is sin(u − .35)
with the existing opposite-diagonal offsets of half a turn.
Set the lateral command to the left front normalized stroke,
the opposite of that on the right front. Keep lateral motion
at .163 times this command, with −1.18 degrees of roll
and −.029 degrees of yaw per unit command. Reuse the lift
and pitch of sim-63. Keep one ground crossing and one high
return per leg and the existing knee plane constraint.

Test the signs of both axle relationships and the association
of lift with height, the three control envelopes and live
tracking. Reject a lost passing recording. Use the shortest
implementation that retains the event and state improvements.
A trial that improves the full-cycle speed deviations but
adds a further event discrepancy does not qualify.
