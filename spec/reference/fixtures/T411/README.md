# T411 · Five stock-field tests

These cases use the [specified setups](../../../changes/2026-12-29-stock-range.md)
with private stock fields and unmodified recordings. The writer and
original-input reader agreed through [all 117,662 live states](totals.tsv).
They covered three natural endings and two runs that stopped at the
configured horizon. They computed 2,356 checks. S22 includes one extra
packet at beat 13550. S39 and S51 omit the packet at 28000.

## Installed sim-96

The [installed comparison](sim-96.tsv) uses the same recording,
pinned engine and [ordered inputs](sim-96-provider-reads.tsv) in each
pair. Keep missing rows separate from unequal rows. A terminal result
requires a natural ending and agreement on its beat. A defeat event
can arrive without a terminal result.

| Case | First unequal state | Unequal states | Missing states | First unequal check | Unequal checks | Missing checks | Reader end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| S29 | 7040 | 5167 | 0 | 17050 | 104 | 0 | No result |
| S05 | 19368 | 3982 | 870 | 19400 | 79 | 18 | 23347, early |
| S22 | — | 0 | 0 | — | 0 | 0 | Agreed |
| S39 | — | 0 | 0 | — | 0 | 0 | Capped at 28000 |
| S51 | 14727 | 10267 | 3007 | 14750 | 205 | 61 | 24991, before the reference cap |

S22 agreed on all 13,548 states, 271 computed checks and four
timed results. The matching S39 prefix covers 28,001 states and 561
checks. The [extended test](../../../changes/2026-12-29-extended-stock.md)
keeps its own recording and qualification. Never extrapolate a
capped prefix to the unobserved end.

[State intervals](sim-96-windows.tsv), [events](sim-96-timed.tsv),
[army counters](sim-96-counters.tsv) and [warning counts](sim-96-warnings.tsv)
retain the different failure modes. The first S29 mismatch disappears
after two beats, long before the first differing scheduled check.
[T415](../../../changes/2026-12-29-stock-windows.md) isolates the causes.
A temporary correction cannot improve this installed score.

The [runtime pins](pins.tsv), [ordered providers](providers.tsv),
[map identities](fields.tsv), [launch parameters](launch.tsv),
[game settings](inputs.tsv) and [receipts](receipts.tsv) describe
the measurements. Receipts identify private records and screened
tables. The package excludes original fields and recordings.
