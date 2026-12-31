# T507–T510 · Aircraft losses and waterline decisions

Use the [paired runner](../../../../tools/differential/README.md)
on Actor Lab beach with the pinned 3840 engine, seed 9821 and
cap 450. Reproduce these families in order.

| Specification | Family | Preceding scouts | Recorded files |
| --- | --- | --- | ---: |
| [T507](../../../changes/2026-12-31-air-losses.md) | airLosses | 0, 1 | 16 |
| [T508](../../../changes/2026-12-31-impact-handler.md) | airGuard | 0, 1 | 4 |
| [T510](../../../changes/2026-12-31-shell-probes.md) | airShells | 2–5 | 8 |
| T510 extension | airShellSearch | 6, 7 | 4 |

The last family declares 11 counts. Only its first two were
recorded. The search stopped at the first confirmed slot 15 read.
Counts 8 through 16 remain untested. The [native comparisons](native.tsv)
and [pair checks](paired.tsv) include the original XEA3204 observer.
That probe installed a listener for an absent handler and failed
at tick 9. Keep all four original XEA3204 files outside the candidate
suite. The [guarded replacement](guard.tsv) preserved both ordinary
scripts and the common results, with no impact or timer read.
The [admitted set](identity.tsv) has 28 files.

## Live changes

On sim-100 and sim-107, 18 of the 28 recordings failed live checks.
The earliest failure was state 19. There were 4,108 unequal states
and 130 unequal computed checks. Each of the [ten changed waterline
decisions](branch-107.tsv) changed a helper call. Nine affected
subsequent state. On DAA0206 with zero scouts the helper changed
without a state difference. The first unequal position or direction
can precede the first [changed call](first-107.tsv).

| Temporary controls over sim-107 | Recorded counts | Live matches | Ordered matches |
| --- | --- | ---: | ---: |
| XEA0002 slot 2 | 0–1 | 4/4 | 2/4 |
| XEA0002 first six slots | 2–5 | 6/8 | 4/8 |
| Add slot 13 to the six | 2–5 | 8/8 | 5/8 |
| XEA0002 twelve slots | 6–7 | 2/4 | 2/4 |
| XEA0002 all thirteen | 0–7 | 16/16 | 16/16 |
| DAA0206 slot 1 | 0–1 | 2/4 | 2/4 |
| DAA0206 complete | 0–1 | 4/4 | 4/4 |
| XSA0402 slot 1 | 0–1 | 2/4 | 2/4 |
| XSA0402 complete | 0–1 | 4/4 | 4/4 |

With the three complete replacements and four unchanged XEA3204
controls, all 12,628 states and views, 280 checks, 96,326 entries
and 902 markers agreed. These are [temporary comparisons](trials.tsv).
No comparison passed every trailing row.

## Reconstruction

Apply [T509](../../../changes/2026-12-31-air-waterline.md) and T510
to the [18 measured locals](corrections.tsv). The scout, tick and
leaf columns describe a witness on the reference side. Validate
the [consumer points](consumer-107.tsv) by composing local XYZ
and WXYZ through the measured chain at the observed body pose
and scale. XYZ and forward were directly measured. World WXYZ
was composed. No aircraft action or death clock contributed
to the sampled points. In the [XEA0002 search](cumulative.tsv)
12 unequal controls were selected directly. Slot 9 contributed
as a parent. Slots 11 and 17 were unobserved.

At four scouts [slot 13](branch-plane.tsv) first changes the
lifetime draw at tick 11. At seven scouts the [last unresolved
slot](branch-shell12.tsv) is 15 at tick 17. It changes the timer
from an immediate wait to lifetime 116 followed by the wait.
Use [file identities](files.tsv) for the partial and full changes.
The layer named `shell13` adds only slot 13 to the first six.
The `observed` layer is the complete set of thirteen.
