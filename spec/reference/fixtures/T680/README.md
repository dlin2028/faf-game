# T680 · UEF support commander fold controls

Use the [test procedure](../../../changes/2027-01-01-support-fold.md)
and both [T679 recordings](../T679/README.md). Check the two
[source identities](source.tsv), the [seven local channels](inputs.tsv)
and [51 samples per channel](values.tsv). Keep all other gameplay
tracks unchanged. The [diagnostic files](layers.tsv) replace one
action in a private test installation. Neither is an installed edition.

| Configuration | Unequal poses | Unequal XYZ | Unequal directions |
| --- | ---: | ---: | ---: |
| Sim-129 | 2,268 | 1,947 | 2,268 |
| Add head 9 | 1,944 | 1,944 | 1,944 |
| Also correct six lower joints | 0 | 0 | 0 |

The [first differences](first.tsv) are at 40. For the head,
direction differs at all 324 polls. XYZ differs at ticks 55, 70
and 235. The head is already at rest during the two assignments.
Each lower joint differs on all 324 polls.

All three [comparisons](arms.tsv) agree across 762 live states,
16 checks and 27,640 entries each. Only the complete intervention
matches all 8,047 ordered markers. Its probe also agrees strictly.
Other runs have [later differences](tails.tsv). No observed projectile
goal, hit, damage or match state changes in this experiment.
