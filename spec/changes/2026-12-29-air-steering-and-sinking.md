# T394 · steering and seabed contact

Test two independent changes above the same unmodified sim-94 provider.
Use only the screened functional local measurements from T390/T393
and T387. Keep the artwork, rests, parents, scale, playback clocks,
masks, controller order and all unrelated input values unchanged.

## Aircraft returning during steering

[T393](2026-12-29-air-return.md) resolves a sensitivity missing from
the grouped run. Holding the aircraft gives equal live states but
150 unequal probe observations. Ordering it back at tick 100 gives
the first different live state at 105 in both recordings. Both probes
first differ at tick 97 in X on XSL0401 slot 16. At completed state
100 in the hold arm the walk clock is at 0.1600000113248825 seconds,
phase 4.800000190734863, after phase 3.6000001430511475 observed by
script 100. Its rate is 1.600000023841858. The body turns in place.
Evaluate walk before turret yaw and pitch. At script tick 100 a
substitution at 16 alone reproduced the earlier Z difference.

Use group 437 AWalk at 121 frames over 4 seconds. Preserve channel
order and replace the two pitch bases at 16 and 18. Append the barrel
and muzzle inputs at 21, 24, 29 and 30 in ascending slot order.
The two paths below slots 11 and 12 are 16→21→29 and 18→24→30.
Leave 7, 22 and 23 alone. Require recovery of both T393 arms through
their last live state, every scheduled check, points, target and birth
events, and of the T390 group seven probes. Report unmatched tails
separately. Inspect the first returning launch at tick 105 independently.

## Sinking contact

In T387 S50, URS0201 reaches the local floor at Y 12.83519172668457
on advance 82. The measured root path places the adjusted Y below
the floor at 12.815556526184082 after the binary32 −0.2 adjustment.
The previous implementation stayed above the floor. Reclaim mass
934.6154174804688 appeared 67 beats late at identical coordinates.
Apply group 272 ASink03 at slot 0, parent −1, 1,303 frames over
21.700000762939453 seconds. Keep every other byte of this action.
Check the contact, first reclaim at state 17,509 and release at
17,510. Compare all later states, checks and timed outcomes, even
if a second difference remains.

## Second release in S50

After replacing URS0201 slot 0 alone, S50 first differs at completed
state 20,308. The 4,206 ordered entries and random cursor 582 still
agree. Actor 1048687, XRS0205, is released without a reclaim. Both
prefixes read ADeath02, group 345. Leave ADeath01 and ADeath03
unchanged for this test. Whole-game opens alone would not identify
the selected action.

Preserve all nine rests and scale word 3dcccccd. Apply the measured
slot 0 under parent −1, 801 frames over 26.66666603088379 seconds.
Keep the signed parent-space XYZ and WXYZ from the screened sample
table. Do not clamp at the floor or advance the playback rate. The
observed candidate body and clock predict contact with Y 8.625 at
advance 176 under the measured root. The reference ship had already
been released when the snapshot was taken. The prior action
at rate one reaches phase 534.0009765625 at advance 178 and releases
the ship at 20,400. Compare the revised root over the isolated group
272 test. Require release at 20,308 and preserve the earlier reclaim.
Check the next unequal event independently if the match still differs.

## Reconstruction and rejection

Resolve each screened input by path, action group, numeric slot and
case-sensitive generated binding. Require the measured parent, local
rest and scale. Decode the seven columns X Y Z QW QX QY QZ in order
as signed binary32 bit patterns. Broadcast a single value to all
frames or require exactly the stated count. Keep signs including zero.
Check each channel against the T253 signed SHA-256 over consecutive
little-endian frame tuples. Reject non-finite numbers, absent or
duplicate bindings, wrong clocks or unused measurements. Re-emit
using the existing generated action writer. The unmodified inputs must
round-trip byte for byte before substitution. Require a disposable
single-action test for each diagnosis before combining them. Do not
change engine decisions or insert tick-dependent fixes.
