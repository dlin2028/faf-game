# Separating a remaining aircraft difference from the weapon

The corrected K06 inactive object matches the live ordered entries
at the three calibration locations. The aircraft still differs on
some turns even though the sampled position and orientation agree.
Separate these questions.

## Regression suite

Test the slot 13 correction now. Repeat the [startup](start.md)
and [combat](attack.md) criteria on the K06 bytes. The procedures
must hold even if slot 15 requires a later adjustment. Check the
observed cases for any actual use of the aft aircraft. These are
regression controls. They cannot certify the complete carrier or a
different file. Preserve each rejected observation. Check K04 and
both earlier controls. If the two controls are uncoupled, still
require all applicable regular recordings under the final model.

## Turning aircraft

The [rounding calculation](rounded.md) used only two measured
aircraft ticks per location. Add observations of the public
carrier and the attached aircraft on consecutive ticks starting
at 43. End at 60. Keep the earlier 5 and 8 samples. Use an
identical observer on R and K06. Keep every order, map element
and time of the original script. Change only the times when
the T78 observer wakes. Verify every sampled tick independently.
Use the established east and oblique calibration placements and
verify each extended recording against its own plain measurement
over all five files. Discard a pair for inference if a method
fails, a child disappears, timing differs unexpectedly, or a
behavioral difference is introduced by the observer. Keep any
rejected or incomplete observations in the record.

Compare the public observations directly. Check that measured
carrier positions and orientations predict the K06 result at
every tick. Discriminate a coordinate error from an angular
error. Use the new exposed world quantities to constrain any
further model. Do not search against opaque values. If there
is no visible difference, report the result as unexplained.
Keep the fourth +142° placement separate.
