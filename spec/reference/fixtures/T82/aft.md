# K07 · Aft displacement during a sustained turn

For K06, compare [all 18 consecutive public samples](precision.md)
on each of the two calibration turns. East has six X and one Z
difference, all low by one binary32 step. Oblique has three Z
differences, also low by one step. Every orientation and height
agrees. The same- and previous-numbered updates for each different
sample cover all 17 different aircraft updates when counted once.
This is an observed association. The comparison cannot identify
the internal content of an update.

Retain every K06 control except the aft longitudinal displacement.
In the forward calculation, shorten that displacement by successive
whole binary32 steps until the fixed observation's rounding
interval ends. Compare only the 36 measured three-dimensional
positions and the fixed positions. Require the predicted K06
results to match the actual K06 observations before using the
forward calculation. Keep the smallest correction that agrees
exactly everywhere. If no solution exists, stop this proposal.
Do not inspect any other installation data or vary any input
against an engine checksum, a view or an opaque field.

Regenerate the inverse bind using the same composed pitch support.
Freeze K07 before native measurement. Compare both modes on each
previous placement, keeping the 142° trial as a separate regression.
Use another unmeasured heading, −74° around Y at (44,16,53), for
an independent check with the same [placement procedure](reserve.md).
Do not tune on this last trial. Recheck the earlier startup and
combat cases before using the combined model. Require the same
thresholds on the complete independent installation.

## Frozen selection

Starting at K06, adding zero or one step × 2⁻¹⁶ gives
−9.228079795837402 world units in binary32, matching 28 of the
38 observations. Two or three steps give −9.228078842163086,
matching all 38. Four steps miss the fixed measurement.
Add two steps to the local model coordinate, making it
−230.7019805908203125. The K07 model SHA-256 is
`1ed27dd88257c65ee8f49b2444118f066f510a654b60c54b1a28af883fb2152d`.
