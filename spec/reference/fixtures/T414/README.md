# T414 · Two AI games past the earlier stop

The [extension](../../../changes/2026-12-29-extended-stock.md) raises
the stop from 28,000 to 112,000. Both reference games reached natural
endings. The [eligibility records](eligibility.tsv) tie each new launch
to the capped T411 case. The [S39](S39-prefix.tsv) and [S51](S51-prefix.tsv)
observations preserve the comparison through the old limit.

| Case | Field | Seats | Reference end | First sim-96 difference | Timed outcomes matched |
| --- | --- | ---: | ---: | ---: | ---: |
| S39 | SCMP_039 | 4 | 31,803 | 31,701 | 4/4 |
| S51 | X1MP_011 | 8 | 44,211 | 14,727 | 1/8 |

The reference writer and reference reader agreed on 76,016 live states,
1,522 computed checks and twelve outcomes. S39 lacks a recorded check
packet at 31,800. Keep the 636 packets separate from the 637 computed
checks in that case. The [diagnostics](diagnostics.tsv) cover faults
on the original-input runs as well.

[Installed sim-96](sim-96.tsv) differs on twelve S39 states. All
computed checks and outcomes agree. The S51 reader stopped at 24,991.
The direct stream comparison found 10,267 changed state rows and 19,218
missing rows. The short reader generated two rows beyond its end. The
missing row count therefore differs from the gap between end beats.
Compare [state intervals](sim-96-windows.tsv), [timed results](sim-96-timed.tsv)
and [counters](sim-96-counters.tsv) independently.

[T415](../T415/README.md) reports changes in isolated trials. Keep
the stock fields, recordings and raw observations private.
