# Recompute the shared support with the engine's rounding order

K05 gives the expected inactive weapon orientation at both moving
sites but is one binary32 step low in Z at the fixed heading.
The associated aircraft also misses the measured orientation and
one eastward X value. Keep the support and both parent assignments
from [K05](support.md). Treat all three locations as calibration
examples. Use the **public world observations only** to constrain
a correction. Neither opaque simulation values nor their mismatch
counts may select parameters.

Predict all the observed poses of K04 and K05 using the public
scfa-re arithmetic in the project's [carrier test](../../../../tests/models.test.mjs).
Use the sampled carrier pose at the same tick. For each link
multiply each local component by the binary32 scale, rotate by
the accumulated orientation and add to position. Accumulate
quaternion products in the same order as `orient`. Normalize
only the final result. Round every elementary arithmetic operation
to binary32. Check ticks 8, 43 and 50 for the disabled weapon
and 43 and 50 for the aircraft. Keep the tick 5 origin transient
out of the inverse calculation but verify it separately. Stop if
the forward calculation fails for either authored layout.

For K06 correct each local rotation by subtracting the binary32
error observed at the fixed heading. Test the result on the
measured moving poses. Where required, evaluate the immediately
adjacent representable values around the correction in the
forward equation. Use the smallest change that yields equality
on every visible orientation. Leave the emitter displacement
alone. For the aircraft keep the lateral and vertical components
and shorten the aft offset by the smallest whole number of
binary32 steps that produces the observed X and Z at all six
samples. Stay within the rounding interval of the fixed
measurement. No match within that interval leaves this proposal
unresolved. Preserve the existing inverse bind convention.

Before any native result, freeze any new layout and the arithmetic
test. Repeat all three local cases in both modes. Compare the same
complete streams, preserving differences and short attempts. Test
a new heading before accepting any wider claim. Acceptance still
requires the [startup](start.md) and [combat](attack.md) checks.

## Frozen selection

The direct correction worked without an adjacent rotation. Use the
K05 local values, already rounded to binary32. In slot 13 add
2⁻⁴⁷ to quaternion Z. In slot 15 subtract 2⁻⁴⁶ from quaternion
W and 2⁻⁴⁶ from X. Add 2⁻¹⁶ to that slot's local Z in model
units. Rebuild the inverse matrices. Do not renormalize the
stored components. Require the resulting SHA-256 to be
`8ca54abe720618862fc7e840ce960deb4ae803dcc6fadb941afd50c90363480b`.

Keep a fourth placement out of the calibration. Use the same
[placement procedure](reserve.md) at (38,16,119) with +142°
around Y. Run R, S31 and K06 separately in both modes. Verify
the same parent, object and launcher assertions, actual starting
pose, rows through 60, shutdown rows and complete observer
agreement. Preserve any failure. Compare each calculated check
with the fresh R measurement. Separately report every disagreement
with the original fixed-field recording.

If K06 matches all calibration sites, repeat both the startup and
combat plans with K06 replacing K04. Report the differences from
K04 as well as the earlier reference and control 4. Preserve all
existing evidence.
