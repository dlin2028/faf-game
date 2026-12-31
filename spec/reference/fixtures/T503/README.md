# T503 and T504 · Random ship effect points

Generate `navalLosses` and `navalLossesMore` under the
[T503 plan](../../../changes/2026-12-31-naval-effects.md).
Use the [paired runner](../../../../tools/differential/README.md)
with each [script and recording](identity.tsv) and the
[T504 interventions](../../../changes/2026-12-31-naval-poses.md).
Use the sim-106 Historical installation for the temporary layers.
Repeat the baseline on sim-107 without replacements.

## What changed

All [16 pairs](paired.tsv) agreed through beat 450. The
[32 comparisons](trials.tsv) per installation covered 14,432 states
and views, 320 computed checks, 124,042 ordered entries and 8,461
markers. Both releases matched every live interval. Nine observers
differed on 38 markers. The stored report at beat 450 was absent
from the seven-scout URS0201 observer. Its computed check agreed.

The observers recorded 2,308 position calls. In the [64 waterline
decisions](union-reads.tsv), four returned positions differed.
All 49 above-water, 13 shallow and two deep branches remained
the same. The [34 unequal diagnostic points](union-changes.tsv)
differed on direction. Ten also differed on position. An unequal
diagnostic point alone says nothing about subsequent random draws.

| Temporary change | Recordings | Unequal query returns | Unequal points |
| --- | ---: | ---: | ---: |
| URS0303 slot 2 | 2 | 0 | 4 |
| Four position controls | 8 | 0 | 15 |
| Short set of 26 | 32 | 0 | 0 |
| All 32 measured contributors | 32 | 0 | 0 |

The [file digests](files.tsv) refer only to generated actions.
Both full batches matched every live interval and marker. No run
in these batches passed all trailing rows. Keep these results
separate from the two strict passes on the sim-106 baseline.

## Reconstruction

Join [sources](union-sources.tsv), [bindings](union-bindings.tsv)
and [chosen paths](union-chosen.tsv) by group and numeric slot.
Of 191 differences, 143 were outside measured query chains and
16 occurred only on matching paths. Nine were on paths with
unequal query returns and 23 more contributed to unequal diagnostic
observations. The [shorter set](tested-bindings.tsv) accounts
only for the final samples in this run. The [subset analysis](tested-subsets.tsv)
does not establish equality of all intermediate locals.

The [signed controls](union-inputs.tsv) key the [values](union-values.tsv)
by the hash of each binary32 XYZ and WXYZ stream, in frame order.
A single word repeats for that component. Use the [observed clocks](clock-checks.tsv)
and preserve fractional sampling. The [controller stages](assessed-stages.tsv)
are reconstructions checked against measured world XYZ and forward.
The group 180 slot 7 spin precedes the loss rotation in the fitted
order. The fits do not uniquely determine hidden orientation
or unobserved controller behavior. Consult [draws](draws.tsv)
and [water effects](water.tsv) for the actual order.
