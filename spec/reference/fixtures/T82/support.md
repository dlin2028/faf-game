# K05 · A shared carrier support

The [direct correction](trim.md) reproduces the fixed placement but
misses the [two reserved arrangements](reserve.md). At tick 8 after
the eastward placement the carrier was already turning. The inactive
object's Y agreed, but two orientation components differed by a
binary32 step. At 43 one orientation component of the inactive
object and two of the attached aircraft still differed.

The earlier [forward cradle](../../../changes/2026-12-26-uaa0310.md)
uses an independent support at control 4. Test whether reusing
that support also preserves the aft and downward directions when
the carrier turns. Keep the independent support exactly as authored.
Preserve the 14 attachment and all other controls. Reparent 13 and
15 alone to 4, keeping joint numbers and labels.

Let U be the support's stored rotation divided by its length, in
WXYZ order. For each of the two target rotations from K04, multiply
the conjugate of U by that unit target. Round the resulting components
once. Apply the inverse rotation to the two K04 world displacements
before dividing by .04 and rounding. Compose parent and child rest
orientations to calculate the new general inverse bind. Keep geometry
and weighted vertices unchanged. No changes to the field, reader,
input or update selection.

Use the original plain and observed final2 placements. Recheck the
two turning arrangements in both modes to measure generalization.
They are now development examples. Record any loss at the fixed
placement. Do not adopt this alternative on a reduction in the
total error alone. Require retention of earlier matching updates
and an improvement in at least one remaining case. A genuinely new
angle and separate combat regressions would still be required for
any new selection.
