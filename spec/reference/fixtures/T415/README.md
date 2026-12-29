# T415 · Isolated changes to the first unequal operation

Follow the [diagnostic specification](../../../changes/2026-12-29-stock-windows.md).
Files beginning with a case and beat identify the private observation
window. The remaining tables describe controls and signed local inputs
for the independent model writer. A saved parent or local value is
scoped to the action, tick and processing order in its observation.

[Trials](trials.tsv) keeps 19 diagnostic playbacks separate from the
installed [T411](../T411/sim-96.tsv) and [T414](../T414/sim-96.tsv)
scores. Join by study and arm to [provider reads](provider-reads.tsv).
Each arm starts on sim-96 with the listed changes. A positive read establishes
a load. For causation use the measured controls, event order and paired
runs on the same recording.

| Game | Sequence of first unequal beats | Best measured result in these trials |
| --- | --- | --- |
| T411 S05 | 19368, 19378, 20447, 22535 | `full05` matches 24,220 states, 485 checks and seven outcomes |
| T411 S29 | 7040, 17042, 18742, 19449 | `combo29` matches 23,892 states, 478 checks and eight outcomes |
| T414 S39 | 31701, 31716 | `feet94` matches 31,804 states, 637 checks and four outcomes. One recorded packet is missing |
| T414 S51 | 14727, 14728, 14749, 25789, 25795 | `impact51` agrees through 25,794. The reader has no observed terminal result |

The S29 launch and water windows use additional focused controls. The
table gives the order in which a discrepancy can surface. An individual
change may leave an earlier discrepancy intact. Use the first unequal
beat in the trial row for the actual result of a particular combination.

## S51 carrier loss

Two URL0306 riders used medium seats 27 and 28 on URA0107.
The [seat calculations](S51-25789-origin.tsv) cover 46 samples through
25,746. The [current carrier seat and preceding rider socket 10](S51-25789-contact.tsv) agree
in signed XYZ and WXYZ. At 25,747 the rider rotations still followed
the carrier. At 25,748 they no longer did. The [fall](S51-25789-fall.tsv)
ended at surface 15 for the riders at 25,765 and for the carrier one
beat later. The attack source was unobserved.

At 25,788 the previous rider pose placed slot 8 below the surface in
the reference and above it in the candidate. After the common selector
and scale, the shallow branch consumed the lifetime draw before the
wait. The above-water branch used two draws before the wait. The
[draw sequence](S51-25789-draws.tsv) was reconstructed from the
cursor and measured outputs. The first unequal state followed at
25,789. Compare [all thirteen inputs](S51-25789-receipts.tsv).

On the extended recording `cargo51` still differs at 25,789.
Changing slot 8 as well moves the first difference to 25,795.
The earlier arm matched four of eight timed outcomes. This one matched none.
The [single-rider trials](../T424/README.md) check other timer points
independently. Count only ordinary installed playbacks for release claims.
