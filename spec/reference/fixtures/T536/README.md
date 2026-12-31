# T536 · Neroxis 112

The [sim-112 installation](../../../changes/2026-12-31-neroxis-112.md)
retained the 61 local fields and [Syrtis Plateau](../T525/README.md)
as field 62. The local installation verified at 6,624 entries and
3,530,199,693 bytes excluding the manifest. Its manifest SHA-256 is
`bc4e8fc9fb2480a20e3c0bb8f2b718324efa7574b2ae5983db5a0d95862168af`.
Launcher checks passed in Windows PowerShell and PowerShell 7.

The independent [projection](projection.tsv) starts at
[T535](../T535/README.md). Each prior edition identifies the last
record of that path through sim-108 in the [reproduction ledgers](../../../reproduction/).
Use sim-24.tsv for edition 24 and the corresponding changes TSV
otherwise. Replace length and SHA-256 for the twelve distinct paths
in editions 109 through 112. The size increases by 151,652 bytes.

## Candidate runs on 31 December 2026

Both [runs](cases.json) used the [T531](../T531/README.md) match inputs
and [T289 tools](../T289/providers.tsv). Each writer and its own
headless reader used the [Player mount order](../T531/mounts.tsv)
with the T536 manifest at position 10. Both processes in each case
logged one preferences warning and seven other warnings.

| NoRushOption | End | Live states | Checks | Replay states | Advances after end |
| --- | ---: | ---: | ---: | ---: | ---: |
| Off | 6255 | 6256 | 126 | 6258 | 13 |
| 1 | 6631 | 6632 | 133 | 6634 | 12 |

Every live state and check matched the saved T531 writer sequences.
The full reader state, check, Sync, lanes and registration hashes
matched all four T531 readers per case. Army 2 lost and army 1 won
at the recorded beats in both cases. Each recording had the same
header as T531 and a different full file hash. No new reference
process, reciprocal desktop playback or service match ran here.

## Reproduce

Supply the [historical sim-112 package](../../../reproduction/sim-112.md)
and a separate T525 generation root. Use fresh output directories.
The Node test checks the screened receipts and launcher logic offline.

```powershell
node --test tests/neroxis-install-536.test.mjs
$kit = '.\out\Neroxis 112'
node tools/neroxis-player.mjs install-112 $kit '.\out\sim-112' $Fields
node tools/neroxis-player.mjs verify-112 $kit
& .\tests\neroxis-player.ps1 -Root $kit
node tools/neroxis-rosters.mjs $kit '.\out\T536-default' default
node tools/neroxis-rosters.mjs $kit '.\out\T536-norush' norush
```
