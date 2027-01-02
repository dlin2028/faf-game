# T744 · Relocated sim-132 installations on seven Neroxis fields

The [Player and Independent inventories](verification.tsv) match on
all 6,652 shared files. These include 6,461 generated files and
191 external inputs. The Player supplies another 14 files. Both
catalogs contain 68 scenarios, including the same seven named
Neroxis 1.23.0 fields as [T677](../T677/README.md). Only six action
files changed from that Player. [T746](../T746/README.md) exercised
the new Player in four local matches.

## Build and relocation

Use the [sim-132 contract](../../../changes/2027-01-01-seven-fields-132.md)
and [seven-field procedure](../T615/README.md). Substitute
`install-132` and `verify-132` in the Player library and
`install-132` and `check-132` in the Independent program. Start
with the [sim-132](../../../reproduction/sim-132.md) bases.
Pass the seven generated fields in ascending capacity order.
Recheck every file after relocation. Verify the Player plans under
Windows PowerShell and PowerShell 7.

The Independent base here used the verified sim-129 Independent
input. We checked the old tree, re-encoded the six actions from
the sim-130 to sim-132 changes and rebuilt the full base in fresh
space. Its 6,561 entries reproduced the earlier bare Independent
manifest `df02d6c4069d20fdb988c5d6ef318eb0036db874213e30a47462432d1f1bbcf9`.
The first attempt stopped at a free-space check before installing
the fields. The next attempt reverified the complete input before
proceeding. We checked all files again after retiring the temporary
input. Across the earlier Player and two new trees the 19,987 files
including manifests had distinct physical identities. These checks
do not demonstrate isolation from a preexisting installation.

## Read the earlier local matches

Use separate empty output paths. `$Player` and `$Moved` are the
relocated 132 installations. Use each native writer file in turn.

```powershell
node tools/compare-replay.mjs syrtis-peer $PeerTape $Player $Moved $PeerOutput
node tools/compare-replay.mjs syrtis-orders 435 host one-seat $M02 $Player $Moved $First
node tools/compare-replay.mjs syrtis-orders 431 guest one-seat $M05 $Player $Moved $Second
node --test tests/neroxis-132.test.mjs tests/neroxis-132-orders.test.mjs
```

| Recordings | Files | Playbacks | Live states | Scheduled checks |
| --- | ---: | ---: | ---: | ---: |
| [T530 and T533](peers.tsv) | 6 | 12 | 3,232 | 72 |
| [T688 ground orders](moves.tsv) | 4 | 8 | 3,472 | 72 |

All ten recordings reproduced the earlier states, checks, results
and command identities. Each read includes two additional state
rows after end. The older self-destruct-only profile rejected the
first T688 Move at offset 5,446. The [order profile](../../../changes/2027-01-01-syrtis-order-playback.md)
preserves that rejection and checks the declared end independently.
Giving m02 host an end of 434 left all nine checks intact, but both
readers reached 435. The comparison rejected it with exit code 1.
These private playbacks leave ordinary lobby admission, map delivery
and service exchange open.
