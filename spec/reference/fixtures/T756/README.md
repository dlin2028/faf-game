# T756 · Complete Teams and Six replays on sim-132

Both [T744 installations](../T744/README.md) reproduced the two
[T634 Player recordings](../T634/README.md). The [four reads](readers.tsv)
matched every live state, shutdown state, stored report, computed check,
ordered Sync stream and [army result](outcomes.tsv), including result
beats. There was no first unequal operation in these comparisons.

| Seed 4165 | Live states per read | End beat | Checks per read | Script faults per read |
| --- | ---: | ---: | ---: | ---: |
| Teams | 8,808 | 8,807 | 177 | 1 |
| Six | 11,256 | 11,255 | 226 | 31 |

Together the four reads cover 40,128 live states, eight shutdown states,
806 checks and 20 results. The faults also appeared on the earlier
reference reads. None of the six action paths changed since sim-129
was loaded. These reads add coverage of complete recordings on current
installations. They provide no direct exercise of those six changes.

The [server receipts](servers.tsv) identify the repeat writers. The
old Teams and Six recordings from both writers still lack one final
report apiece. Those four files remain excluded. The repeats share
their respective header with the earlier pair and have their own
command streams. Both repeats came from Player.

## Reproduction

Use the [admission and comparison procedure](../../../changes/2027-01-02-complete-ai-repeats.md)
and the untouched T634 tapes. Use a new output path for each installation.

```powershell
node tools/neroxis-recheck.mjs --grouped $Kit $Output $Teams $Six
node tools/neroxis-recheck.mjs --grouped $Kit $Output $Six $Teams --review
```

The first Independent attempt stopped at a directory change notification
for `content/env/aeon`. Its output is excluded. Three subsequent full
scans agreed on file identities, sizes and write metadata for all 6,653
files including the manifest. This does not establish the cause of the
notification. A fresh run and reverse review passed the original guard.
This is a local playback result. It leaves ordinary FAF lobby exchange
and the shared faults open.
