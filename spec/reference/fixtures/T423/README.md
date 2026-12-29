# T423 · Six further stock fields

All six [planned games](../../../changes/2026-12-29-stock-seat-coverage.md)
ended naturally with matching reference writer and reader data for
135,384 live states, 2,710 checks and 31 army results. Each recorded
check was present. [Coverage](coverage.tsv) includes seed, roster
size, winner, naval activity and recording identity. Keep the two
reader tail states per game separate.

| Case | Seats | Last reference state | First sim-96 difference | Timed results matched |
| --- | ---: | ---: | ---: | ---: |
| S18 | 3 | 9,319 | None | 3/3 |
| S48 | 6 | 22,939 | 21,265 | 6/6 |
| S42 | 2 | 8,571 | None | 2/2 |
| S02 | 8 | 17,795 | None | 8/8 |
| S47 | 4 | 35,083 | 19,630 | 4/4 |
| S30 | 8 | 41,671 | 20,139 | 2/8 |

The [installed results](sim-96.tsv) preserve the earlier S30 end
at 40,159. The live [windows](sim-96-windows.tsv) separate 10,286
unequal states and 209 unequal checks from 1,510 missing states and
30 missing checks. The other two failures keep all timed results.
The [S47 paired observations](S47-19630.md) explain how a rider link
can change the next rotation. The [S48 observations](../T428/S48-21265.md)
follow a different path.

Use [launch](launch.tsv), [inputs](inputs.tsv), [fields](fields.tsv)
and [providers](providers.tsv) with the T387 protocol. Read the
original recording without changing its end or its stored reports.
Score every live state and scheduled check, then compare ordered
events and the remaining reader stream. Derive missing ranges from
the reference. Retain [script diagnostics](diagnostics.tsv) even for
aligned games. The recordings, reference inputs, engine outputs and
runtime captures stay private. The comparisons use the same pinned
engine. A successful comparison does not certify replay exchange
between ordinary clients.
