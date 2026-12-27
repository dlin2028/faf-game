# T104 · Seven names resolved only on the reference

All seven [creation lookups](results.tsv) gave a bounded hit on the
FAF 3840 reference and a miss on sim-32. The first three outcomes
released the four held XEA0306 queries. Both fields matched the
[fixed predictions](plan.tsv).

| Unit | Exact selector | Slot on the reference |
| --- | --- | ---: |
| URA0104 | `Front_Right_Leg03_B02` | 26 |
| URS0201 | `CannonBarrel_L` | 32 |
| URS0201 | `AA_Barrel_L02` | 38 |
| XEA0306 | `AA_Turret03_Muzzle01` | 111 |
| XEA0306 | `AA_Turret04_Muzzle01` | 112 |
| XEA0306 | `AA_Turret01_Muzzle01` | 104 |
| XEA0306 | `AA_Turret02_Muzzle01` | 94 |

Follow the [method](method.md) and [pass order](passes.tsv).
The [eight readers](readers.tsv) matched the earlier registration,
state, check and warning sequences for each provider. Each
[model read](reads.tsv) came from its planned provider. Both
`Floatation` controls resolved through the common FAF units package.
The [ten control rows](observed-controls.tsv) cover twelve calls,
including six known misses. No read alone supplied a result.

Different reviewers reconstructed the two fields from blinded
native calls and matching script events. Before either provider
mapping was opened, the respective reviewer rejected a swapped
model, a missing negative and an index equal to the bound.
Both mapping and review receipts were verified after disclosure.

Final3 stored only the report for zero. Both providers exited zero
despite a difference in computed check 50. Final1 stored both
reports and sim-32 correctly reported its mismatch at 50. These
[existing differences](../T85/ordinary-findings.md) survive the
measurement. No runtime correction was applied here.

Use only the [screened validity calls](a29-model-queries.tsv)
for a new design. The slots are functional identifiers. They give
no position, pose, parent or appearance. A new design must test
the [actual T100 callers](../T100/requests.tsv) separately. No
lobby or match agreement follows from the [public checks](creation.test.mjs).
