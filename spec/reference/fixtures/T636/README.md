# T636 · Three creation and damage points

Generate `creationEffects` with the [paired runner](../../../../tools/differential/README.md).
Follow the [trial contract](../../../changes/2027-01-01-creation-effects.md)
and keep the [identities](reference.tsv) and [loads](loads.tsv) fixed.
The independent T113 flat field uses match seed 9821 and cap 62.
Use the 163 common markers to check observer neutrality.

## Result

On sim-124, 52 of 95 selected requests produce a different position.
The first difference is XSL0402 at tick 5, slot 1 X.
Across all 112 sampled poses the [breakdown](observed.tsv) counts
112 different frame rows and 46 unequal repeat queries. Each repeated
query reports the point again. Do not count it as a second cause.

| Corrected child | Earlier marker differences left |
| --- | ---: |
| None | 158 |
| XSL0402 only | 151 |
| UEB4203 only | 88 |
| XSB1104 only | 77 |
| All three | 0 |

Keep the [two-slot inputs](inputs.tsv) separate from the independent
surfaces. Check the [model identities](pins.tsv), contents of each
[intervention](layers.tsv), [path counts](paths.tsv) and [run results](arms.tsv).
The 16 [device histories](lifecycle.tsv) include 64 applied hits.
Compare all 48 [damage transitions](groups.tsv) and
543 [draws](draws.tsv) in their observed order. The [control reads](controls.tsv)
index the [frames](frames.tsv) by serial. In [observations](observations.tsv),
one-based ordinals identify markers. A field starting with `~` encodes
one binary32 word in hexadecimal. An underscore is an empty field list.

The ordinary and observed versions of every intervention agree on
63 states, 63 views, 3,082 entries, two checks and two stored reports.
The observer adds 1,479 markers. This confirms a pose correction only.
Separate output past the cap and keep other unobserved slots open.
