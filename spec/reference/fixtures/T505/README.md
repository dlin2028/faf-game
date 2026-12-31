# T505 and T506 · Local player build and recording checks

Use [Install-Play.ps1](../../../../Install-Play.ps1) to build sim-107.
The [play requirements](../../../changes/2026-12-31-player-build.md)
keep sim-32 as the separate historical default for `build.ps1`.
Recreate the independent installation with the [sim-107 recipe](../../../reproduction/sim-107.md).
Move both complete folders to new paths before testing.

```powershell
node tools/independent-exchange.mjs --edition sim-107 'A16 P' 'A16 I' paired01
node --test tests/play-exchange.test.mjs tests/relocated-orders.test.mjs
```

| Role | Manifest SHA-256 |
| --- | --- |
| P · Local play | `07599d82a5fa55c8ade645b2243be32c5e14758b6d8e0014b772606b567469fa` |
| I · Independent | `2018112035d69d56f5f5df6f1f66972e2ebc643e2e49369cf6d38fcd0cfff9b7` |

## Arsenic Ford

The relocated installations agreed on 6,370 generated files,
191 runtime dependencies and 61 scenario registrations. The Local
build had 14 additional files. Windows PowerShell and PowerShell 7
verified the moved player folder and prepared launch plans for
Relay Plain and Arsenic Ford.

Both [AI games](games.tsv) ended at beat 3,663. Army 2 lost at
3,581 and army 1 won at 3,633. The different native files each
contain 3,674 advances and zero player orders. The [four playbacks](playback.tsv)
matched 3,664 live states, all 74 scheduled checks and the two
further reader states. The recording hashes held through playback.

## Issued orders on Silence Ridge

The [six recorded pairs](../L39/pairs.tsv) came from local peer
games. Follow the [two-reader procedure](../../../changes/2026-12-31-relocated-orders.md).
For [each of the 12 files](orders.tsv) both readers matched the
entire state, check, Sync and lane streams, including two states
beyond the end. The game results and times agreed between writers.
Each reader processed 3,600 live states, 80 computed checks and
160 stored reports across those files. Both sources retained
authority. The late reports in a011 and a012 matched the original
positions in both writers. Each recording contained a move and a
separate delayed self-destruct callback.

## Relay Plain

Keep the build that wrote a recording. The idle [L41 recording](../L41/findings.md)
still finishes on sim-32 and sim-34, with 48 matching checks.
[Four later readers](relay.tsv) agree with one another on all
2,390 states. They disagree with L41 from state 62, fail checks
100 through 2,350 and cannot verify either result.

A diagnostic run on the Local content restored just the sim-32
URL0001 model and walk together. This moved the first unequal
state to 619. Each input alone left it at 62. The combined change
still failed 13 checks and ended at 2,367 instead of 2,383.
The shipped content retains the FAF 3840 corrections.

## Other gates

The [installed regression](../T502/README.md) recovered all four
earlier cargo failures. S28 and S52 matched 31,284 and 34,460
states respectively. In separate aircraft trials, sim-100 and
sim-107 both failed 18 of 28 recordings with 130 unequal native
reports. No case in that group changed its first unequal state
or check between the two releases.

The local tests use the same pinned scfa-re build. They leave
the existing FAF service path, ordinary peer exchange, original
stock fields and universal replay compatibility open.
