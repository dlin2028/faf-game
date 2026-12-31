# T618 · Damage emitter selection on structures

Use the [paired schedule](../reference/fixtures/T618/README.md)
with the T113 flat scenario, seed 9821 and a limit of 110. Stagger
four ordinary hits per structure to cross the health thresholds
during opening, reversal or hold. Verify each actual health
change independently of the band callback. Compare an ordinary
run with an observed run. Preserve both draw order and selection.
Observe each requested slot and its ancestors at emitter creation.
Keep slot choice, effect type, actor and event ordinal. The marker
for a request precedes the corresponding point measurements.

UAB1104 and UAB2204 select numeric damage points. UAB2305,
UAB4302 and XSB2305 also consume a numeric draw, then use
a fixed offset list at root 0. Preserve the actual list choice
and the additional draw. A discarded selector cannot establish
a read at that slot. Record an unavailable clock as unknown, even
if a constant root contribution explains the observation.

## Intervention

Start at sim-120 and verify the [pinned models and actions](../reference/fixtures/T618/pins.tsv).
Select the [19 measured frames](../reference/fixtures/T618/inputs.tsv)
by ID and slot. Use unscaled local XYZ and WXYZ in that order.
Expand each [channel](../reference/fixtures/T618/channels.tsv)
from seven columns, each a constant or one signed binary32 word
per frame. Verify the frame-major little-endian digest and the
duration bits. Replace the selected locals in ascending slot order,
recompose from the parent without changing artwork and append only
the measured tracks. Preserve existing tracks and model scale.
Reject any unaccounted child, substituted selector or channel
that would bind to an unintended model.

| Group | Unit | Changed slots | New tracks |
| --- | --- | --- | --- |
| 51 | UAB1104 | 2–7, 9–14 | All twelve |
| 58 | UAB2204 | 3, 4, 5, 6, 8, 12, 13 | All except 6 |

Floatation at slot 6 changes only at rest. Keep UAB2204 slot 9
unchanged. It was never selected, and the [shared action](../reference/fixtures/T618/shared.tsv)
would resolve Lug9 on UAA0310. Verify this before extending group 58.

Compare rest alone, each unit with its action separately and both
together. Require exact effects, intermediate paths and body poses.
Preserve the 479 draws, 172 hits and 171 observed health callbacks.
No change to a draw, input, unmeasured point, ordered action, state,
view, check or terminal result is justified by a placement discrepancy.
