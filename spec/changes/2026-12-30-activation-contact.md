# T447 · Activation at first contact

The [T439 S24 result](../reference/fixtures/T439/sim-98.tsv)
first differs at 15,022. The standalone T444 action layer leaves
the first difference and the count of unequal states unchanged.
Two wrecks at X 357, Z 739 appear at 14,974 in both readers.
Both vanish in sim-98 at 15,022. The reference removes them
separately at 15,028 and 15,154. The first differing scheduled
check is 15,150.

URL0402 completes at 15,020 and starts movement at 15,022. The
activation contribution (group 265, phase 9) overlaps the walking
action (263, phase approximately 1.254989). The walking leg
controls already match. At the affected boundary previous foot
40 is near (357.160,26.734,739.528) on sim-98 and
(356.989,26.945,739.267) on reference. Use the screened signed
values, not rounded prose positions. Keep the current model
rests, walk clock and independent visual design.

## Controlled correction

Use the active clip `/units/url0402/url0402_aactivate.sca`.
Reconstruct only the contributing leg controls. Use the existing
T444 signed-channel validation and binding pass. Require matching
selectors, model, parent, scale `3d947ae1`, local XYZ WXYZ,
clip duration and full channel identity against V2. The required
slots in numeric order are 4, 6, 7, 9, 13 through 18, 20 through
25 and 38 through 43. Do not introduce action slots 5 and 8.
If isolating the leading route, change only 6, 15, 22 and 40.
Use the engine's existing controller ordering and interpolation.
Do not force the two destruction times, spawn positions or draws.

Compare a full 22-channel action alone on the same unmodified
recording against sim-98 and the reference. Require a changed
action read and inspect the first unequal state, both removal
times, the 15,150 check, subsequent states and all six timed
results. Keep the diagnostic separate from installed verification.
If the trigger moves, retain the later first difference and
isolate it independently. Confirm the correction under ordinary
and probe conditions in a smaller repeatable contact test.

## Decision for sim-99

The full activation-only intervention restores S24 through
state 19,419 with 389 checks and six timed results. The earlier
four-action flight-only intervention retains the first mismatch
at 15,022. Adopt the 22 activation channels for sim-99, alongside
the independent marker and the four T444 actions. Recheck the
unchanged older editions and keep the isolated comparisons.
Activation is initiated by construction. Direct creation and
movement are a control for the walking path alone.
