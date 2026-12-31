# T500 and T501 · Cybran cargo losses over water

Use [T500](../../../changes/2026-12-31-cybran-cargo.md), the T305
flat field, match seed 9821 and the existing T422 drop procedure.
Run families `cargoCybran` and `cargoCybranThree` with the
[paired runner](../../../../tools/differential/README.md).
Compare each [sealed script and recording](identity.tsv) with its
own reference. The reviewer screened the loaded FAF 3840 controls,
[actual reads](reads.tsv), numeric transforms and helper calls.
The vehicle carries URL0303 in seat Attachpoint_Lrg_01 from tick 41
through its loss at 250. Vary the earlier scout count only.

All three [reference pairs](through-cap.tsv) agree through beat 500.
The first sim-106 state differences occur in both ordinary and observed
runs. Counts below are per recording. Armies have no final outcome.

| Scouts | Death group | First unequal beat | Unequal states | First unequal check | Unequal checks |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 257 | None | 0 | None | 0 |
| 1 | 257 | 273 | 226 | 300 | 4 |
| 3 | 256 | 274 | 227 | 300 | 5 |

The [three-arm comparison](trials.tsv) contains 906 unequal live
states and 18 unequal computed checks. Seventeen stored reports
disagree. The [native recordings](native.tsv) lack the beat 500
report for the ordinary zero-scout case and the observed three-scout
case. Record those gaps even when all computed checks match.

## First causes

With one scout, slot 13 on path 0/3/8/13 has Y 12.138906478881836
on the reference and 11.842609405517578 on sim-106 at script tick
270. The surface is 12. The [depth decision](water.tsv) precedes
any application of the sampled offset. Draws 1 through 20 agree.
The [21st helper call](first-helper.tsv) waits on the reference.
Sim-106 instead draws a submerged lifetime of 90. The root still
matches at 272. The [acceleration draw](reattach.tsv) differs,
followed by unequal state at 273. Wreck creation occurs at 455
instead of 497. The zero-scout control retains all 49 helper calls
and creates wreckage at 443.

With three scouts, the [sinking projectile](sinkers.tsv) starts
from an unequal slot 0 frame at 267. The next root read at 274
differs while body pose and acceleration still agree. The
[first helper change](helper-draws.tsv) comes later at 298 on
call 49. The counts cover the observed utility helpers only.

Use the [ordered transforms](consumer-stages.tsv) and
[T501 procedure](../../../changes/2026-12-31-cargo-controls.md).
The reference and sim-106 reconstructions recover 49 and 48 chain
points respectively, including all six measured births. Decode
the measured world XYZ and forward separately from calculated
world WXYZ. The signed local controls use [numeric bindings](inputs.tsv)
and [component sequences](values.tsv). Apply fold 258 first, held
at zero, then the selected death action. Treat a missing binding
as a pass through of the current local pose.

## Controlled changes

[Isolated changes](files.tsv) distinguish the causes. Group 257
on 3, 8 and 13 restores the one-scout live streams. Fold 258 on
the same path leaves the failure in place. Group 256 on slot 0
alone restores the three-scout live streams. All 38 motion bindings
together restore every live comparison but leave 1,428 unequal
markers at slot 21. Correcting that slot's parent and rest restores
all six ordered comparisons. No reader pair passes the full
post-cap check. Keep the [first unequal markers](first.tsv)
separate from the first live failure.
