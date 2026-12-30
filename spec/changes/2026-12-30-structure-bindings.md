# T457 · Static structure attachment bindings

Use the [creation tests](2026-12-30-structure-consumers.md). The
installed sim-100 observer first differs during dispatch 7, tick 5,
on URB1301 slot 6, component X. Across the same five bodies, 471 of
520 numeric readings and 118 of 119 named readings differ.
The seven unchanged requests are the six root calls and URB1301
slot 1. Both live runs already match. These measurements support
a correction to the sampled transforms. They do not establish a
state divergence or an animation requirement.

## Required model change

Join the [screened controls](../reference/fixtures/T457/controls.tsv)
to the [rest table](../v2/attachments/controls.tsv) by model ID
and numeric index. Use the primary model for each ID only.
Apply the unscaled binary32 XYZ and signed WXYZ in table order
for the following ranges. Leave the model scale in the existing
provider. Compute scaled local XYZ once at the reader. Use
the measured root as the parent of each selected non-root slot.
Keep root parents at -1. Require the fixed model count, ordered
indices, exact selector names, scale and valid finite local poses.
Preserve both rotation signs and signed zero components.

| Model | Count | Corrected slots | Unchanged slots |
| --- | ---: | --- | --- |
| URB1301 | 41 | 2–36 | 0, 1, 37–40 |
| UAC1101 | 15 | 0–14 | none |
| UEC1501 | 12 | 0–11 | none |
| URC1501 | 13 | 0–12 | none |
| XSC1101 | 15 | 0–14 | none |

Compose each corrected joint's rest frame under the earlier
parent and regenerate its inverse bind with the existing encoder.
Retain the original independent surface inputs and geometry.
Preserve non-targeted slots, action bindings, scripts and all
other models. Reject reordered slots, missing controls, changed
parentage or scale, malformed rotations and an unexpected earlier
layout. A shared selector does not imply the same body scale.

## Verification

Apply only these five models over installed sim-100 first.
Require both recorded scripts and the same 101 dispatches, 125
endpoints, 520 numeric samples and 119 named readings. Require
exact observed XYZ and forward at dispatch and at the three
settled samples. Keep the independently composed WXYZ distinct
from directly read body WXYZ. Recheck both live runs and ordered
entries through beat 100. Change one rotation and one parent
independently to test sensitivity. Rerun the ordinary recordings
and the combined edition before claiming a broader recovery.
