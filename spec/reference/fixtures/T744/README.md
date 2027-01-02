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

## AI playback on seven Neroxis fields

The [15 games](trial-readers.tsv) from [T677](../T677/README.md)
and [two settings games](settings-readers.tsv) from
[T742](../T742/README.md) each have a Player and a reference writer.
We played every recording on both relocated installations. No live
state, ordered Sync sequence, check, army result or result time
differed within a case. The two settings games retain one-minute
no-rush and prebuilt no-fog respectively.

| Cases | Reads | Live states | Shutdown states | Computed checks | Stored reports | Timed results | Shared script faults |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Two to sixteen seats | 60 | 880,416 | 120 | 17,636 | 17,628 | 540 | 2,216 |
| No-rush and open | 8 | 99,632 | 16 | 1,996 | 1,996 | 16 | 12 |
| All 17 inputs | 68 | 980,048 | 136 | 19,632 | 19,624 | 556 | 2,228 |

The eight additional computations were at 7,000 for Rematch and
16,900 for Eight, one beat after each end on four reads. The
[135 army results](outcomes.tsv) each repeated four times.
[Settings results](settings-outcomes.tsv) list every read. The
settings readers logged 152 warnings including the twelve faults.
None of the 68 reads loaded any of the [six action files](paths.tsv)
changed since sim-129. Retain [per-recording access counts](reads.tsv).
These results cover replay stability on the installed providers.
The action changes need their own focused [simulation tests](../T706/README.md).

### Exclusions and repeat procedure

The installation watcher interrupted seven attempts. Retain the
Independent small-seat attempt, both lower-seat groups, both
thirteen-seat groups and both sixteen-seat groups outside the
accepted files. Notifications included an environment directory,
a sphere model and a projectile model. Additional inventories showed
stable file contents, sizes and write stamps. Some access times
changed. These observations cannot assign a cause to every notification.
Fresh groups passed the same watcher and closed-output review. No
partial group contributes to the table.

Use the [T744 contract](../../../changes/2027-01-01-seven-fields-132.md)
and [grouped procedure](../../../changes/2027-01-01-grouped-neroxis-reads.md)
for each installation with initially empty directories. Keep the
complete original recordings in separate groups by game. For example,
supply both Sixteen writers on each installation and reverse their
order on review.

```powershell
node tools/neroxis-recheck.mjs --grouped $Kit $Output $SixteenPlayer $SixteenReference
node tools/neroxis-recheck.mjs --grouped $Kit $Output $SixteenReference $SixteenPlayer --review
node --test tests/neroxis-132-playback.test.mjs
```

The four [earlier incomplete Teams and Six files](../T634/README.md)
are excluded. The [complete Player repeats](../T756/README.md)
and [new live writers](../T782/README.md) have separate counts.
