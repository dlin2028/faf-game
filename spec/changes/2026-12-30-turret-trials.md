# T463 paired firing regression

Use the [rear turret discriminator](2026-12-30-rear-turret.md) and
[T305 paired runner](2026-12-29-differential-tests.md). The reviewer
supplied four independently authored case descriptions and scripts in
the screened T463 handoff. Its case-pins.tsv SHA256 is
`45a6ba13056c808d57716df037a3fb1ea82c0ddae08c66aecab9f4e127ee138d`.
Rebuild them from the following inputs and the screened V2 roster,
action and firing tables. Keep the native recordings private.

Use the flat field, seed 9821 and cap 160. Generate rear463 at zero yaw
and turn463 at +0.6 degrees, ordinary (-a) before observer (-p).
The second orientation is binary32 WXYZ `3f7fff1a 00000000 3bab9273 00000000`.
Pass XYZW to CreateUnit. At script tick 5 create army 1 URA0104 at
(112,25,108) in Air and UAL0303 at (112,16,112) on Land, then army 2
UEA0107 at (112,27,121) in Air. Only the carrier fires freely. Order
the rider to load at tick 10 and the carrier to move to (112,12,204)
at tick 100. Compare placement, both orders, cargo membership, rider
attachment, carrier XYZ and enemy health and layer at ticks 8, 15, 30,
70, 99, 115, 140 and 157. End the script on the following tick. Keep
the full live comparison through 160 separate from the script clock.

On the probe record the binding and sample each tick from 5 through
157 inclusive. Also sample immediately before and after each weapon 2
projectile creation. Retain world XYZ, body WXYZ, both animation clocks
(seconds, rate and duration), heading and pitch, then world XYZ and
forward on the ordered 0, 5, 17, 25, 57 path. A forward vector leaves
roll unknown. Preserve the shot ordinal, named launch point, target
identity, layer and pose when available, and either a returned projectile
with world pose, velocity and optional target position or an empty result.
Keep exact decimal outputs and missing values distinct. Compare every
marker in order. Reject truncated reference samples, wrong ordinals,
reordered slots and incomplete tuples. Report candidate differences
without inventing successful reads for malformed or absent observations.

Require an ordinary control with unchanged live streams and shared
markers on both providers before crediting probe operations. Check actual
model and open-action loads separately. Link a named muzzle to slot 57
only when their pre-creation positions agree. Do not infer a hit,
unload, target selection algorithm or parent-local rotation from these
events. As a negative control, sim-101 first differs on the rotated
slot 17 at script tick 8 and in the named launch and projectile Z at
11. Both arms differ in live states 11 through 13 despite equal scheduled
checks. The unrotated case must remain equal.
