# K04 · Residual correction in the carrier frame

The K01 and K03 weapon positions match the tick 8 reading but lie
one binary32 step low at ticks 43 and 50. At 8, the height difference
between the gameplay objects is 1.224100112915039 with a half-step
of about 0.000000954 at that altitude. At 43 and 50 the difference is
1.2241020202636719 with a half-step of about 0.000001907. Put the new
emitter height at 1.2241006, near the center of the overlap. Retain the
K02 aft displacement. Keep the two changes together.

Use the frame with the carrier stationary in orientation. Its measured
quaternion is the identity. K03's two results have the expected nominal
downward and backward axes. Both miss the small residual rotation in
the [world measurements](../T78/README.md). Treat the observed
orientations as functional constraints on the two independent mounts.
Choose the following constant rotations using the public responses
at 43 and 50, in WXYZ order. Normalize each to unit length before
binary32 rounding. Use the [general bind rule](README.md).

| Target | W | X | Y | Z |
| --- | ---: | ---: | ---: | ---: |
| Downward | 0.707107008 | 0.707106590 | 0.000000115202269 | −0.000000115202347 |
| Aft | 0.000000238418551 | 0.000000194707269 | 1 | 0.000000279000943 |

Keep K03's first observed pass as an incomplete view stream. It
stopped after view 72 where the plain pass also had 73. Repeat the
observer before accepting an isolated comparison. Test K04 against
the unchanged input in both modes. Compare the affected positions
and orientations first. Count any remaining changes at earlier or
later beats and recheck the earlier attack cases before adoption.
