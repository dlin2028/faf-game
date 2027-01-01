# T635 · Seven Neroxis 1.23.0 fields on sim-124

Both [installations](verification.tsv) reproduced the baseline on all
[60 AI replay reads](trial-readers.tsv). There are **15 games**, one per
occupied count from 2 through 16. Each has two writers. Player and
relocated Independent each read both recordings. See [T619](../T619/README.md)
for the first seven and [T615](../T615/README.md) for the remaining eight.

| Measurement | Across all four combinations |
| --- | ---: |
| States through game end | 880,416 |
| Additional shutdown states | 120 |
| Computed checks | 17,636 |
| Recorded reports compared | 17,628 |
| Timed army results | 540 |
| Desyncs | 0 |
| Previously observed script faults | 2,216 |

The [135 distinct army results](outcomes.tsv) repeated four times.
Rematch and Eight each had one scheduled check after game end per read.
Neither requires a live report there. The two incomplete games in
[T634](../T634/README.md) are separate. No missing reports were inserted.
The earlier script faults recurred with the same counts.

## Reproduction

Follow the [sim-124 contract](../../../changes/2027-01-01-seven-fields-124.md).
Use the [T615 steps](../T615/README.md) with fresh sim-124 bases, fresh
output paths, and the commands `install-124`, `verify-124` and
`check-124` in place of their sim-120 equivalents. Reuse all seven exact
generated fields in the same order. Player and relocated Independent
agree on 6,652 common files. Player adds 14. Of the 29 [changed
files](paths.tsv) since sim-120, the AI readers [read](reads.tsv) 15
at least once, with 540 total read requests. The two readers agreed on
the count for every recording and path. This does not establish that
a particular control ran or that the other 14 paths are irrelevant.

Use a fresh output path for each pair of kit and private native tape.
Use the first command for the 30 AI recordings, the second for the six
local host and guest recordings. The last command checks the public
measurements and earlier independent records without the tapes.

```powershell
node tools/neroxis-recheck.mjs $Kit $Tape $Output
node tools/compare-replay.mjs syrtis-peer $PeerTape $Player $Moved $PeerOutput
node --test tests/neroxis-124.test.mjs tests/neroxis-124-playback.test.mjs tests/neroxis-timing.test.mjs
```

The [local recordings](peers.tsv) cover both writers of T530 m01,
T530 m02 and T533 m02. The two readers agreed on 3,232 live states
and 72 checks across 12 reads. These tests do not exercise FAF service
admission or prove isolation from a retail installation.

## Rejected attempt

Disk space ran out during one Independent read of the reference
nine-player game. The [incomplete output](interrupted.tsv) agreed on
four streams but lacked 33,695 bytes of the synchronization stream.
Exclude it. The fresh run matched all 14,407,943 bytes, 17,706 states
and 355 checks. Preserve both attempts separately.
