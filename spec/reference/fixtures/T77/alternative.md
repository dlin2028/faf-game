# Supported right rail

A three-support design was drafted alongside [P3](supports.md)
on the two development fields. After the first reserve tests, only
the right side showed a difference on the oblique field. Test this
alternative P4 after that observation. Keep this comparison separate
from blind validation.

Keep the left support assignments and local offsets of P3. Reuse
unweighted control 4 for a new support on the right. Its parent is
0 and its local offset in world units is (0.875, 1.5, 0). Change
the parent of controls 25, 27 and 29 to 4. Set their local Y to
0.186644. Set X to 0.187671, 0.187672 and 0.187671 respectively.
Leave each Z unchanged. Preserve every other control, especially
Lug1 which carries visible parts. Keep the conversion, inverse bind,
art, motion and trial controls from P3.

Compare all four scenes at their original placements with and without
the observer. Preserve the result even if a comparison that passed
under P3 now fails. If both designs agree on the original scene and
one loses no previously matching updates, prefer the one with fewer
differing updates. If coverage ties, keep the simpler P3.
