# Sim-88 · Boarding, targeting and sinking

Start from [sim-87](../reproduction/sim-87.md). Apply the
[attachment rules](2026-12-29-attachment-actions.md) and keep
all previous editions reproducible. Use the signed measurements
below only on the listed gameplay paths.

* [Rest frames](../v2/attachments/boarding-anchors.tsv) select
  an ID, slot, parent, local name and key in the V2.2
  [control table](../v2/attachments/controls.tsv). Resolve each
  key at its own scale. Write the unscaled XYZ and WXYZ, then
  recompute the bind and inverse bind from parent to child.
* [Action bindings](../v2/attachments/boarding-motion.tsv)
  select the existing playback path, numeric slot and binding name.
  [Values](../v2/attachments/boarding-values.tsv) give the signed
  binary32 words. A single word in a column repeats for the declared
  frame count. Read a comma list in time order. Verify SHA-256 over
  XYZ followed by WXYZ, seven little-endian words per sample.
  Keep the signed rotation across a hemisphere change. Preserve the
  active track order, replace by name in place and append previously
  missing tracks in the given order.
* Reject field, name, frame, scale or parent disagreements before
  writing the file. Keep geometry, unrelated motions and all existing
  engine choices. The fixture column names the numeric T observation.
  Keep overlays and observed time windows out of the provider.

## Aircraft staging and passenger anchors

Use the T262, T263, T264, T266 and T267 observations.

1. For the UEL0106 fold add relative playback on slots 1,5,6,9,10 in T254
   group 155. Keep all other tracks, including the root. Preserve phase zero
   before aim even after a passenger has left the carrier. A02 launches at
   9063 and uses UEB5202 seats at 10551. UEB5202 needs its root and all
   seven named child frames, including exact case. Compare both muzzles,
   projectile birth, first travel and staging orders in the same recording.
2. A29 attaches UAL0202 to UAA0107 seat 5 at 13300. Use rider AttachPoint 9
   under 0. Consumer resolution on passengers is bytewise and case-sensitive.
   A miss invokes the usual entity fallback. Keep the UEL0307 duplicate name
   resolution at 9. Preserve all true misses. Apply the same anchor rule
   to all T264 differing eligible models, keeping every assigned slot at
   its own model and scale, all parents before children and ordered control
   slots across aliases. Keep the signed parent path, even with no track.
3. Apply the equivalent T267 seat requirements to each carrier class at
   its specified scale. Keep the order of the provider's slots as screened.
   Never rename an independent control that is used only for its local
   transform. Retain the current binder name for URA0104 arm supports.
   XSB5202 seats are children of ordered Pod01–06. Do not remove a seat if
   the same point is also a build tool or follows a slider.
4. Bind action inputs by actual slot including children of the root. Rename
   matching AWheels tracks at 5 on URL0208 and 6 on URL0309 with the anchor.
   Include the T264 observed openings, water, reload and death motion and
   T267 loaded controls only. Keep unobserved clip loads open. Apply T266
   Left_Arm_B02 slot 10 and Left_Turret slot 14 over the existing UAL0001
   walk. Preserve the aiming controls, their order and the unbound muzzle.
   Retain independent unrelated channels. Recalculate bind matrices with
   original scale units. Use signed 32-bit float XYZ and WXYZ in that order.
   Require playback duration and frame count to match the existing clip.
5. A declaration without a matching control, missing socket, duplicate
   generated name, different active ancestor, lost action or change to a
   previous exact result is a failed comparison. Keep existing installation
   checks. Verify on affected carrier and firing recordings, T246 inputs
   including A02 and A29, the T114 repeat and the ordinary regression suite.
   Separate reference results, pilot overlays and installed comparisons.
   Never alter player orders, match timings, target selection or random calls.

## A01 steering and construction

At beat 8099 aircraft 223 tracks actor 7340032 through attacker
target ordinal 2, XSL0001 Left_Arm_B01 slot 7. The Bomb uses
ordinal 3 Torso independently. The builder updates Torso using
its previous left muzzle frame. Reproduce T254 signed XSL0001
walk inputs at 11 and 20 over their measured parents. Do not
change the aircraft, move the aim point or replace the rider.
At state 8099 check builder heading and pitch 3f2926ee be949360
and bomber local torque Z 3f9b5f76. Test the unchanged native A01
recording with no probes, then verify the hidden state separately.
Only use the prescribed motion inputs.

## URS0203 · Seabed contact

Use T270's seven T254 group 278 channels. Playback has 241 signed
local samples. On this hull no special override replaces numeric slot
zero. While the ship is sinking its effective height is root world Y
minus 0.2. On each ordinary check, reaching the sea floor including
terrain-type offset, or finishing the action, permits wreck formation.
Keep exact playback direction, phase and the existing action duration.
Apply the reference relative root over rest, accumulate through the
current body. Keep the six children for splash queries. Test root alone
on A01 first, then all channels. Compare active height, the original
wreck event and following states. Do not replace the terrain, callback
or countdown.

## Passenger firing paths after the fold controller

Follow T271 and T273 on the T254 load groups. In URL0106's fold supply
signed local channels 0,3,6,9 in order, 12 keys each. Keep the complete
fold active at time zero after release. Apply it before fractional walk,
yaw on 3 and negative pitch on 6. At A40 7186 check the launch from 9,
including XYZ and forward after all controllers. In UAL0106 retain its
Turret under 0 as a relative channel on slot 2 for the entire 20 frames of
the registered fold. Check A50 with the animator held at its terminal key
19 at 5198. Require all three firing events at that beat. No change to
unit logic, timings, event order or the engine.

Leave URL0107 and XSL0101 candidate fold channels open. A40 has no
observed held fold on URL0107. A14 selects a sinking aircraft, and
there is no measured load of the corrected XSL0101 unload spelling.
For every selector bind by slot on the matching model, verify the
corresponding ordered T254 digest and original phase count, and reject
duplicates, unknown selectors or mismatched controls. Compare the ordinary
travel and projectile behavior through the first difference and reference
end as applicable. Confirm unaffected configurations independently.

## Attachment height during destruction

Apply T272's three XSS0103 death controllers in the usual playback
order at the measured duration, including all 701 samples per track,
signed local position and rotation on slots 0 through 12. Use the
existing names for unnamed numeric points 5,6,7 and correct their
rest transforms at scale 3d4ccccd. Keep the body and turret hierarchy,
all other selectors, geometric design and weapon controllers. Preserve
relative motion and phase interpolation. Refuse any scale, frame count,
parent, duplicate or hash discrepancy.

For these effects compute depth as water level minus point height.
At negative depth take the surface hit branch. At nonnegative depth,
including either sign of zero, draw an integer lifetime in [50,200]. Leave that decision and all generator state to
the engine. A49 at 9175 and A52 at 13533 have equal generator blocks
with different cursors. Test these first differences, including earlier
poses, then the ordinary games. Check both crossing and submerged slots.
In A49 unit 0070006c selects 7 at the previous pose. Y is
17.431949615478516 against a surface of 17.5. In A52 the decisive sample is
0070003e slot 5 under 0 on the third death action. It returns
17.494104385375977 against 17.5. The cursor counts cover the whole
update. Do not infer a per-effect call count from their difference. Keep signed quaternion values across
the four root sign changes, without canonicalizing signs.
Other differences remain open until the observed controls and outcomes
agree. No change to virtual paths or event scripts.

## Sinking aircraft

At T275 A14 tick 6485, the numeric selection of URA0103 9 under 0
lies above the 17.5 surface and skips the underwater lifetime draw.
The following delay is 0.85129642486572266. On sim-87 this point is
submerged. Update the signed local rest XYZ/WXYZ of slots 1,5,9,10
at scale 3dcccccd, the four differing points reachable by this same
0 through 10 selection. Preserve their current labels, root, all
weapon positions and the six exact gun controls. No new action.
Check the sampled position, next draw and resulting affected entities
on the ordinary comparison, keeping the native choice of slot and all
random draws untouched.

## Numeric point on a submerged land unit

In A20 the XSL0201 destruction event selects 3 from the inclusive
range 0 through 7 on script tick 5321. Follow the moving barrel
at 2 with the signed identity local frame at 3, including its
orientation. Leave the muzzle under 2 at 7. Keep the names
of 3,4,5 independent for numeric reads. Restore 4 and 5 under
0 at their own signed values at scale 3d810625. Keep the T264
anchor 6 at its measured transform. Reject the former parent
for the revised model. Preserve earlier layouts when reproducing
earlier editions.

Check Y 17.482418060302734 at 3, below 17.5, including the native
lifetime draw of 98. The alternative root placement bypasses that
draw. Check slot 4's subsequent read, the 5322 comparison and
the remaining game. Preserve all firing and movement controllers.
