# Sim-97 · Transport, construction and water contact

Build from sim-96. Use scfa-re without changing simulation,
networking, command timing, input order or the random generator.
Only the five model records and 16 existing actions below may
differ. Keep the release opt-in. Preserve all earlier editions
and their binding rules.

| Observation | Model inputs | Action groups |
| --- | --- | --- |
| [Return to carrier](2026-12-29-air-return.md) | URA0302 root rotation | None |
| [Boarding, release, impact and wrecks](2026-12-29-stock-windows.md) | URA0401, XSA0304 | 94, 162, 163, 164, 200, 249, 265 |
| [Construction](2026-12-29-engineer-service.md) | XEL0209 | 168 |
| [Indirect fire](2026-12-29-indirect-fire.md) | None | 141 |
| [Repeated impact](2026-12-29-aircraft-impact-coverage.md) | Complete the observed URA0401 and XSA0304 paths | None |
| [Carrier loss](2026-12-29-cargo-water.md) | None | Supplement 162–164, include 87, 88, 191, 192, 408, 413, 414 |
| [Static passenger](2026-12-29-static-carriage.md) | URL0306 | None |

For each validated model, preserve numeric order and independent
surface geometry. Resolve the [V2 controls](../v2/attachments/controls.tsv)
against the actual provider. Apply each unscaled XYZ and signed
WXYZ to its specified parent, scaling translation just once
during playback. The URA0302 root rotation replaces four words
at the root. Retain the existing independent bind matrix. Accept
only a complete expected hierarchy, with the prior version still
valid for older editions. Reject other partial parent changes.

Use the [V2 action inventory](../v2/attachments/actions.tsv) and
the cited measurements, joining exactly one sequence to each
control by channel digest, clip and numeric slot. Verify label,
frame count, rate inputs, scale, parent and unscaled rest before
conversion. Use the signed local representation and conversion
from sim-96. Replace existing tracks in place and append previously
absent tracks in ascending numeric order after all existing ones.
Never infer a missing action from a model label. Preserve each
untouched channel, header and duration. Keep rotation signs,
signed zeros, fractional phases and held contributions. Reject
unknown groups or missing, duplicated or excess bindings.

Regenerate the complete model and action set. Require both encoders
to agree byte for byte. Check that only the 21 intended files
changed. Reproduce every signed sample and all specified attachment
consumers independently. The installed candidate must then be
checked on ordinary recordings using the pinned runtime, preserving
even failed or incomplete results. Keep all diagnostic layers
separate from installed success and full service evidence.

## Two signed piston channels

The existing generated-file validator rejects the first negative
quaternion dot product in UEL0303 group 162. The signed controls
require that transition. Numbering frames from zero, group 162
[slot 5](../reference/fixtures/T422/uel0303-162-timer-inputs.tsv)
uses PisR_01 with negative adjacent dots at frames 6 and 18.
Group 163 [slot 17](../reference/fixtures/T422/uel0303-163-timer-inputs.tsv)
uses PisL_02 with negative dots at 5, 10, 15 and 16. Retain the
measured sign. Accept these two named channels only from sim-97
onward after verifying each entire ordered sequence against its
specified SHA-256. Hash unscaled XYZ followed by WXYZ as seven
binary32 little-endian words per frame, without frame prefixes.
A one-bit mutation must fail. Preserve the sign checks on other
channels and previous editions.
