# T511 · Aircraft and ship water effects in sim-108

Build on [sim-107](../reproduction/sim-107.md) with the same
engine, source requirements, independent reconstruction and
registration tests. Preserve previous recipes, fields, launcher
options and default edition.

## Three generated aircraft

Apply the signed [aircraft measurements](../reference/fixtures/T507/corrections.tsv)
and [T509](2026-12-31-air-waterline.md) procedure, including the
[T510 extension](2026-12-31-shell-probes.md). The twelve-slot
XEA0002 intervention still fails both seven-scout cases at state
19. Adding slot 15 restores all 16 recordings. Use every observed
local correction in increasing numeric order. The final hierarchy
must be exactly the table in [T507](2026-12-31-air-losses.md)
for DAA0206, XEA0002 and XSA0402. Preserve the XEA3204 controls.
Its guarded trials did not select any differing slots.

Bind exactly three, thirteen and two slots respectively. Require
the prior parent, label and signed local components, the new
V2 scale and measurements and a parent preceding the child.
Generate the inverse bind of each affected joint through the
corrected chain. Preserve unmodified geometry and joint order.
Keep historical layouts available to the independent encoder.
Reject partial parent changes to a multi-slot layout. Require
byte agreement with the successful small, observed and wing
interventions.

## Six ship actions

Append the [32 identified channels](../reference/fixtures/T503/union-chosen.tsv)
under the [T504 requirements](2026-12-31-naval-poses.md). Use
the signed [inputs](../reference/fixtures/T503/union-inputs.tsv)
and [time series](../reference/fixtures/T503/union-values.tsv).
Keep all measured contributors to unequal paths, including six
that the shorter test could omit without changing the observed
world samples. This preserves their measured local transforms
at other phases. Exclude the 143 channels outside queried chains
and the 16 seen only on paths that agreed.

Append after existing tracks in increasing slot order within
groups 180, 181, 272, 282, 283 and 448. Validate model and
action resolution, controlling names, parent, scale, rest pose,
source frames, duration and signed sample hashes. No other
action, action length or retained provider changes. Reject a
duplicate, overwrite or unrelated binding. The output must agree
with the full six-file intervention.

## Installed test

Test 1,672 prior recordings, 32 ship cases and 28 admitted
aircraft recordings on the installed build. Confirm recovery
of 18 live failures at states 19, 31 and 39, all 130 unequal
aircraft checks and the four unequal ship position reads.
Keep point, outcome, helper, stored report and tail comparisons
separate. Preserve the excluded observer fault. Run the earlier
short, longer, combat, transport and AI comparisons and identify
the affected loads. Report differences even outside live intervals.
