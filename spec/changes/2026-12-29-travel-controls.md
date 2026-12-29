# T356 · Ground travel control chains

Use the [T354 travel plan](2026-12-29-travel-windows.md) and the
[screened route measurements](../reference/fixtures/T356/method.md).
Keep the sim-91 inputs reproducible. Combine the independent
[T349](2026-12-29-contact-corrections.md) and
[T355](2026-12-29-water-fold.md) changes with this set.
Reproduce the live and probe sides separately. Do not introduce a
different order, animation clock or terrain rule for a particular case.

## Inputs and reconstruction

1. Read the first three travel windows in order. For each window join
   the inputs, anchors and channels by actor, group and numeric slot.
   Resolve model and clip using the actual load rows in the same case
   pair. Require positive reads by both providers, measured scale, a
   matching parent, rest transform and case-sensitive generated selector.
   Use the measured model path even when the actor and model IDs differ.
2. Install the 14 local rest corrections from windows A and B by
   increasing slot. Retain each generated label, mesh surface and scale.
   Preserve every existing correction outside the changed slots. Build
   the new rest placement in parent order using native model units and
   unrounded binary32 XYZ and WXYZ. Reject missing or unexpected child
   routes. A ground effect point with no motion of its own still inherits
   its parent's movement.
3. Use the 34, 36 and 6 signed functional channels in the three input
   tables respectively, in addition to T349. Require the existing
   generated binding to be at the recorded index or absent for -1.
   Replace existing bindings in place. Append new bindings in increasing
   slot order on that clip. Check every frame, its digest, clip duration
   and frame count using the same signed transform rules as sim-91.
   Preserve the previous slot transfers, rest contacts, unrelated keys,
   mixed provider labels and unbound watches. No new T356 dependency
   is needed.
4. The engine composes active controls. Preserve signed travel through
   fractional phases. UEL0309 uses group 169 followed by held 168 at
   phase zero. Test forward, pause and reverse contributions in their
   observed intervals. UEL0307 group 167 and UEL0401 group 170 start
   contributing at script tick 6 despite the zero phase. Test a nonzero
   contribution at a hold separately from a missing animation. Zero
   duration on the UEL0001 placeholder clock alone establishes no active
   foot check.

## Regression

The XRL0403 actor uses the XRL0404 model. Preserve the corrected weapon
channels on group 343. Restore 2, 5, 8 and 11, leaving 3, 6, 9 and 12
unbound. With the measured reverse phase and previous body at the first
script tick 15 contact, the path through 7 and 8 places the first left
foot above the contact threshold. Its relative Y is 0.14376258850097656
instead of 0.002681732177734375. The first callback names the second
left foot. Require exact order as well as the aligned callback results.
Use XSL0301 as a negative control. Its two watched feet do not pass the
threshold in this flat run.

Compare all 48 travel jobs on unchanged ordinary and probe recordings.
The first three probe windows on sim-91 differ at 12,388, 20,442 and
1,758 sampled positions or forward vectors. Window D already matches all
23,282 points and 109 contacts. Check the earlier eight T347 and T348
jobs, firing, transport, combat and long AI recordings on a verified
installation. A diagnostic mount, or correcting a contact without an
unequal live state, cannot establish a repaired desync.

## Signed-channel admission

XSL0001 group 405 slot 24 Right_Foot has 32 negative consecutive
quaternion dot products below -0.000001. The first one is at the
zero-based frame 2. Require the complete signed 28-byte transforms
to match the T356 digest before accepting this channel. Keep the
prior sign checks on other tracks and editions. A negated copy
with the same orientation must fail this test.
