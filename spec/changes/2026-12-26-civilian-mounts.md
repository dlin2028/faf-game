# Civilian attachments

The [controlled substitutions](../reference/fixtures/T20/substitutions.md)
identified four one-slot parent models. Their attached entities changed the
scheduled simulation result in 13 cases with the map held fixed.
[T21](../reference/fixtures/T21/README.md) supplies measured behavior of
the children in a separate scene, without reading any provider pose.

## Independent design

Keep the existing geometry and the names and callable indices of each
building. Add a fixed coupling on the model's sole control. A quarter-turn
bracket on UAC1901 faces the attachment downward, with scalar-first
quaternion (c, −c, 0, 0) where c is the nearest binary32 to √½.
For UAC1401, UEC1401 and URC1401 use a nearly level coupling. Encode
(1 − d, √2 × d, 0, 0) where d = 2⁻²⁴. Round each component once to
binary32. The tilt follows from the child's public X rotation at rest.
Testing nearby representable coefficients against all six input headings
distinguishes the scalar 1 − d from 1. Leave the final normalization to
the engine. A unit scalar in this assembly changes the result at 45°.

All three axes of the coupling are centered on the building except
URC1401. Place its coupling 0.3172 world units forward, or 3.172 in
its model space at [the measured scale](../reference/fixtures/T21/scale.tsv).
The two URC1401 detail levels use identical couplings.

Write the corresponding inverse bind transform so the original independent
building stays upright. Compute pitch as 2 atan2(X, W) before rotation.
Translate by the negative model offset in the inverse frame. This change
must preserve all vertex, index and clip bytes. Leave companion effect
models alone. Do not branch on a scenario, command, player, heading or
position at run time.

## Verification

Recompose the generated couplings using the engine's single-precision
evaluation order. Validate each published child in
[the calibration table](../reference/fixtures/T21/children.tsv). Check the
quaternion directly including signs and the position at each heading.
Replay the calibration after isolated substitutions and take new samples
on previously reserved inputs. Recheck every T02 start in a separate
batch and review the two long cases independently. Avoid attributing the
effects of other model changes to these four inputs.
